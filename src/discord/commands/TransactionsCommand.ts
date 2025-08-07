import { ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Database } from '../../database/Database';
import { Logger } from '../../utils/Logger';
import { Transaction } from '../../types';

export class TransactionsCommand {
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

      // Get recent transactions
      const transactions = await database.getTransactionsByUserId(user.id, 10);

      // Create embed for transactions display
      const embed = new EmbedBuilder()
        .setColor('#0099ff')
        .setTitle('📋 **Recent Transactions**')
        .setTimestamp()
        .setFooter({ text: `Requested by ${username}` });

      if (transactions.length === 0) {
        embed.setDescription('No transactions found. Your transaction history will appear here once you make or receive payments.');
      } else {
        const transactionFields = transactions.map((transaction: Transaction) => {
          const emoji = transaction.type === 'credit' ? '💚' : '💸';
          const typeText = transaction.type.toUpperCase();
          const amount = transaction.type === 'credit' ? `+$${transaction.amount.toFixed(2)}` : `-$${transaction.amount.toFixed(2)}`;
          const date = new Date(transaction.created_at).toLocaleDateString();
          
          return {
            name: `${emoji} ${typeText} - ${date}`,
            value: `${amount}\n${transaction.description}`,
            inline: false
          };
        });

        embed.addFields(transactionFields);
      }

      await interaction.editReply({ embeds: [embed] });
      
      this.logger.discord(`Transactions viewed for user ${username} (${userId}): ${transactions.length} transactions`);
    } catch (error) {
      this.logger.error('Error executing transactions command:', error);
      
      const errorEmbed = new EmbedBuilder()
        .setColor('#ff0000')
        .setTitle('❌ **Error**')
        .setDescription('Failed to retrieve your transaction history. Please try again later.')
        .setTimestamp();

      await interaction.editReply({ embeds: [errorEmbed] });
    }
  }
}
