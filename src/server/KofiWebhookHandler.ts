import { Request } from 'express';
import crypto from 'crypto';
import { DiscordBot } from '../discord/DiscordBot';
import { Database } from '../database/Database';
import { Logger } from '../utils/Logger';
import { KofiWebhookPayload, WebhookResponse } from '../types';

export class KofiWebhookHandler {
  private discordBot: DiscordBot;
  private database: Database;
  private logger: Logger;

  constructor(discordBot: DiscordBot, database: Database) {
    this.discordBot = discordBot;
    this.database = database;
    this.logger = new Logger();
  }

  async handleWebhook(req: Request): Promise<WebhookResponse> {
    try {
      // Step 1: Verify webhook signature
      this.verifyWebhookSignature(req);

      // Step 2: Extract and validate payload
      const payload = this.extractPayload(req.body);

      // Step 3: Check if transaction already processed
      const existingTransaction = await this.database.getTransactionByKofiId(payload.kofi_transaction_id);
      if (existingTransaction) {
        this.logger.webhook(`Transaction ${payload.kofi_transaction_id} already processed`);
        return {
          status: 'success',
          message: 'Transaction already processed'
        };
      }

      // Step 4: Parse Discord username from message
      const discordUsername = this.parseDiscordUsername(payload.message);
      if (!discordUsername) {
        this.logger.webhook(`No Discord username found in message: ${payload.message}`);
        return {
          status: 'error',
          message: 'No Discord username found in donation message'
        };
      }

      // Step 5: Find Discord user
      const discordUser = await this.discordBot.findUserByUsername(discordUsername);
      if (!discordUser) {
        this.logger.webhook(`Discord user not found: ${discordUsername}`);
        return {
          status: 'error',
          message: `Discord user not found: ${discordUsername}`
        };
      }

      // Step 6: Process the donation
      const amount = parseFloat(payload.amount);
      const user = await this.database.getOrCreateUser(discordUser.id, discordUser.username);

      // Update user balance
      const updatedUser = await this.database.updateUserBalance(user.id, amount);

      // Create transaction record
      await this.database.createTransaction(
        user.id,
        amount,
        'credit',
        `Ko-fi donation from ${payload.from_name}: ${payload.message}`,
        payload.kofi_transaction_id
      );

      // Step 7: Send notification to user
      const notificationMessage = this.createNotificationMessage(payload, amount, updatedUser.balance);
      await this.discordBot.sendDirectMessage(discordUser.id, notificationMessage);

      this.logger.webhook(`Successfully processed Ko-fi donation: $${amount} to ${discordUser.username}`);

      return {
        status: 'success',
        credited_amount: amount,
        user: discordUser.username
      };

    } catch (error) {
      this.logger.error('Error processing Ko-fi webhook:', error);
      throw error;
    }
  }

  private verifyWebhookSignature(req: Request): void {
    const signature = req.headers['x-kofi-signature'] as string;
    const webhookSecret = process.env.KOFI_WEBHOOK_SECRET;

    if (!signature || !webhookSecret) {
      throw new Error('Unauthorized: Missing signature or webhook secret');
    }

    // Create expected signature
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (signature !== expectedSignature) {
      this.logger.webhook(`Invalid webhook signature. Expected: ${expectedSignature}, Received: ${signature}`);
      throw new Error('Unauthorized: Invalid webhook signature');
    }
  }

  private extractPayload(body: any): KofiWebhookPayload {
    // Handle both direct payload and nested data structure
    const payload = body.data || body;

    if (!payload || !payload.kofi_transaction_id || !payload.amount) {
      throw new Error('Invalid webhook payload structure');
    }

    return payload as KofiWebhookPayload;
  }

  private parseDiscordUsername(message: string): string | null {
    // Look for Discord username patterns in the message
    // Expected format: "Discord: username#1234" or just "username#1234"
    const discordPatterns = [
      /discord:\s*([a-zA-Z0-9_]+#?\d*)/i,
      /@([a-zA-Z0-9_]+#?\d*)/,
      /([a-zA-Z0-9_]+#\d{4})/,
      /([a-zA-Z0-9_]+)/ // Fallback for usernames without discriminator
    ];

    for (const pattern of discordPatterns) {
      const match = message.match(pattern);
      if (match) {
        return match[1];
      }
    }

    return null;
  }

  private createNotificationMessage(payload: KofiWebhookPayload, amount: number, newBalance: number): string {
    return `🎉 **Thank you for your Ko-fi donation!**

**From:** ${payload.from_name}
**Amount:** $${amount.toFixed(2)}
**Message:** ${payload.message || 'No message provided'}

💰 **Your new balance:** $${newBalance.toFixed(2)}

You can use your wallet credits with Discord commands:
• \`/balance\` - Check your balance
• \`/transactions\` - View transaction history
• \`/tip @user amount\` - Send tips to other users

Thank you for your support! ❤️`;
  }
}
