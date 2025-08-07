import {
  Client,
  GatewayIntentBits,
  Collection,
  REST,
  Routes,
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  GuildMember,
  User,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} from 'discord.js';
import { Database } from '../database/Database';
import { Logger } from '../utils/Logger';
import { BalanceCommand } from './commands/BalanceCommand';
import { TransactionsCommand } from './commands/TransactionsCommand';
import { TipCommand } from './commands/TipCommand';

export class DiscordBot {
  private client: Client;
  private database: Database;
  private logger: Logger;
  private commands: Collection<string, any>;

  constructor(database: Database) {
    this.database = database;
    this.logger = new Logger();
    this.commands = new Collection();

    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.DirectMessages
      ]
    });

    this.setupEventHandlers();
    this.registerCommands();
  }

  private setupEventHandlers(): void {
    this.client.once('ready', () => {
      this.logger.discord(`Logged in as ${this.client.user?.tag}`);
    });

    this.client.on('interactionCreate', async (interaction) => {
      if (!interaction.isChatInputCommand()) return;

      try {
        const command = this.commands.get(interaction.commandName);
        if (!command) {
          this.logger.warn(`Unknown command: ${interaction.commandName}`);
          return;
        }

        await command.execute(interaction, this.database);
      } catch (error) {
        this.logger.error(`Error executing command ${interaction.commandName}:`, error);
        
        const errorMessage = '❌ An error occurred while executing this command.';
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp({ content: errorMessage, ephemeral: true });
        } else {
          await interaction.reply({ content: errorMessage, ephemeral: true });
        }
      }
    });

    this.client.on('error', (error) => {
      this.logger.error('Discord client error:', error);
    });
  }

  private registerCommands(): void {
    // Register command handlers
    this.commands.set('balance', new BalanceCommand());
    this.commands.set('transactions', new TransactionsCommand());
    this.commands.set('tip', new TipCommand());
  }

  async initialize(): Promise<void> {
    try {
      await this.client.login(process.env.DISCORD_TOKEN);
      await this.registerSlashCommands();
      this.logger.discord('Discord bot initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize Discord bot:', error);
      throw error;
    }
  }

  private async registerSlashCommands(): Promise<void> {
    const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN!);

    const commands = [
      new SlashCommandBuilder()
        .setName('balance')
        .setDescription('Check your current wallet balance'),
      
      new SlashCommandBuilder()
        .setName('transactions')
        .setDescription('View your recent transaction history'),
      
      new SlashCommandBuilder()
        .setName('tip')
        .setDescription('Send a tip to another user')
        .addUserOption(option =>
          option
            .setName('user')
            .setDescription('The user to tip')
            .setRequired(true)
        )
        .addNumberOption(option =>
          option
            .setName('amount')
            .setDescription('Amount to tip (minimum $0.01)')
            .setRequired(true)
            .setMinValue(0.01)
        )
    ];

    try {
      this.logger.discord('Started refreshing application (/) commands.');

      if (process.env.DISCORD_GUILD_ID) {
        // Register commands for specific guild (faster for development)
        await rest.put(
          Routes.applicationGuildCommands(process.env.DISCORD_CLIENT_ID!, process.env.DISCORD_GUILD_ID),
          { body: commands }
        );
        this.logger.discord('Successfully reloaded guild (/) commands.');
      } else {
        // Register commands globally
        await rest.put(
          Routes.applicationCommands(process.env.DISCORD_CLIENT_ID!),
          { body: commands }
        );
        this.logger.discord('Successfully reloaded global (/) commands.');
      }
    } catch (error) {
      this.logger.error('Error registering slash commands:', error);
      throw error;
    }
  }

  async destroy(): Promise<void> {
    try {
      await this.client.destroy();
      this.logger.discord('Discord bot destroyed successfully');
    } catch (error) {
      this.logger.error('Error destroying Discord bot:', error);
      throw error;
    }
  }

  // Method to send DM to user (used by webhook handler)
  async sendDirectMessage(userId: string, message: string): Promise<void> {
    try {
      const user = await this.client.users.fetch(userId);
      await user.send(message);
      this.logger.discord(`Sent DM to user ${userId}`);
    } catch (error) {
      this.logger.error(`Failed to send DM to user ${userId}:`, error);
      // Don't throw error as DMs might be disabled
    }
  }

  // Method to get user by username (used by webhook handler)
  async findUserByUsername(username: string): Promise<User | null> {
    try {
      const guild = await this.client.guilds.fetch(process.env.DISCORD_GUILD_ID!);
      const members = await guild.members.search({ query: username, limit: 1 });
      
      if (members.size > 0) {
        return members.first()!.user;
      }
      
      return null;
    } catch (error) {
      this.logger.error(`Error finding user by username ${username}:`, error);
      return null;
    }
  }

  // Get bot status for health check
  isConnected(): boolean {
    return this.client.isReady();
  }
}
