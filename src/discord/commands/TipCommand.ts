import { ChatInputCommandInteraction, EmbedBuilder, User as DiscordUser } from 'discord.js';
import { Database } from '../../database/Database';
import { Logger } from '../../utils/Logger';

export class TipCommand {
  private logger: Logger;

  constructor() {
    this.logger = new Logger();
  }

  async execute(interaction: ChatInputCommandInteraction, database: Database): Promise<void> {
    try {
      await interaction.deferReply({ ephemeral: true });

      const senderId = interaction.user.id;
      const senderUsername = interaction.user.username;
      const recipientUser = interaction.options.getUser('user') as DiscordUser;
      const amount = interaction.options.getNumber('amount') as number;

      // Validate recipient
      if (recipientUser.id === senderId) {
        const errorEmbed = new EmbedBuilder()
          .setColor('#ff0000')
          .setTitle('❌ **Error**')
          .setDescription('You cannot tip yourself!')
          .setTimestamp();

        await interaction.editReply({ embeds: [errorEmbed] });
        return;
      }

      // Validate amount
      if (amount < 0.01) {
        const errorEmbed = new EmbedBuilder()
          .setColor('#ff0000')
          .setTitle('❌ **Error**')
          .setDescription('Minimum tip amount is $0.01')
          .setTimestamp();

        await interaction.editReply({ embeds: [errorEmbed] });
        return;
      }

      // Get or create sender
      const sender = await database.getOrCreateUser(senderId, senderUsername);

      // Check sender balance
      if (sender.balance < amount) {
        const errorEmbed = new EmbedBuilder()
          .setColor('#ff0000')
          .setTitle('❌ **Insufficient Balance**')
          .setDescription(`You only have $${sender.balance.toFixed(2)} in your wallet.`)
          .setTimestamp();

        await interaction.editReply({ embeds: [errorEmbed] });
        return;
      }

      // Get or create recipient
      const recipient = await database.getOrCreateUser(recipientUser.id, recipientUser.username);

      // Perform tip transaction
      const result = await database.performTipTransaction(sender.id, recipient.id, amount);

      // Create success embed
      const successEmbed = new EmbedBuilder()
        .setColor('#00ff00')
        .setTitle('✅ **Tip Sent Successfully!**')
        .setDescription(`You tipped **$${amount.toFixed(2)}** to **${recipientUser.username}**`)
        .addFields(
          { name: 'Your New Balance', value: `$${result.sender.balance.toFixed(2)}`, inline: true },
          { name: 'Recipient Balance', value: `$${result.recipient.balance.toFixed(2)}`, inline: true }
        )
        .setTimestamp()
        .setFooter({ text: `Tip sent by ${senderUsername}` });

      await interaction.editReply({ embeds: [successEmbed] });

      // Try to notify recipient via DM
      try {
        const recipientEmbed = new EmbedBuilder()
          .setColor('#00ff00')
          .setTitle('🎉 **You Received a Tip!**')
          .setDescription(`**${senderUsername}** sent you **$${amount.toFixed(2)}**`)
          .addFields(
            { name: 'Your New Balance', value: `$${result.recipient.balance.toFixed(2)}`, inline: true }
          )
          .setTimestamp();

        await recipientUser.send({ embeds: [recipientEmbed] });
      } catch (dmError) {
        this.logger.warn(`Could not send DM to recipient ${recipientUser.username}:`, dmError);
      }

      this.logger.discord(`Tip sent: ${senderUsername} -> ${recipientUser.username}: $${amount.toFixed(2)}`);
    } catch (error) {
      this.logger.error('Error executing tip command:', error);
      
      const errorEmbed = new EmbedBuilder()
        .setColor('#ff0000')
        .setTitle('❌ **Error**')
        .setDescription('Failed to process your tip. Please try again later.')
        .setTimestamp();

      await interaction.editReply({ embeds: [errorEmbed] });
    }
  }
}
