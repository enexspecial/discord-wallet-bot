import { ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Database } from '../../database/Database';
import { Logger } from '../../utils/Logger';

export class BalanceCommand {
  private logger: Logger;

  constructor() {
    this.logger = new Logger();
  }

  async execute(interaction: ChatInputCommandInteraction, database: Database): Promise<void> {
    try {
      await interaction.deferReply({ ephemeral: true });

      const userId = interaction.user.id;
      const username = interaction.user.username;

      // Get or create user
      const user = await database.getOrCreateUser(userId, username);

      // Create embed for balance display
      const embed = new EmbedBuilder()
        .setColor('#00ff00')
        .setTitle('💰 **Your Wallet Balance**')
        .setDescription(`**$${user.balance.toFixed(2)}**`)
        .setTimestamp()
        .setFooter({ text: `Requested by ${username}` });

      await interaction.editReply({ embeds: [embed] });
      
      this.logger.discord(`Balance checked for user ${username} (${userId}): $${user.balance.toFixed(2)}`);
    } catch (error) {
      this.logger.error('Error executing balance command:', error);
      
      const errorEmbed = new EmbedBuilder()
        .setColor('#ff0000')
        .setTitle('❌ **Error**')
        .setDescription('Failed to retrieve your balance. Please try again later.')
        .setTimestamp();

      await interaction.editReply({ embeds: [errorEmbed] });
    }
  }
}
