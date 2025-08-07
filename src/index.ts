import dotenv from 'dotenv';
import { DiscordBot } from './discord/DiscordBot';
import { ExpressServer } from './server/ExpressServer';
import { Database } from './database/Database';
import { Logger } from './utils/Logger';

// Load environment variables
dotenv.config();

class Application {
  private discordBot: DiscordBot;
  private expressServer: ExpressServer;
  private database: Database;
  private logger: Logger;

  constructor() {
    this.logger = new Logger();
    this.database = new Database();
    this.discordBot = new DiscordBot(this.database);
    this.expressServer = new ExpressServer(this.discordBot, this.database);
  }

  async start(): Promise<void> {
    try {
      this.logger.info('🚀 Starting Discord Crypto Wallet Bot...');

      // Initialize database
      await this.database.connect();
      this.logger.info('✅ Database connected successfully');

      // Initialize Discord bot
      await this.discordBot.initialize();
      this.logger.info('✅ Discord bot initialized successfully');

      // Start Express server
      await this.expressServer.start();
      this.logger.info('✅ Express server started successfully');

      this.logger.info('🎉 Application started successfully!');

      // Handle graceful shutdown
      this.setupGracefulShutdown();
    } catch (error) {
      this.logger.error('❌ Failed to start application:', error);
      process.exit(1);
    }
  }

  private setupGracefulShutdown(): void {
    const shutdown = async (signal: string): Promise<void> => {
      this.logger.info(`📴 Received ${signal}. Starting graceful shutdown...`);
      
      try {
        await this.expressServer.stop();
        await this.discordBot.destroy();
        await this.database.disconnect();
        this.logger.info('✅ Graceful shutdown completed');
        process.exit(0);
      } catch (error) {
        this.logger.error('❌ Error during shutdown:', error);
        process.exit(1);
      }
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  }
}

// Start the application
const app = new Application();
app.start().catch((error) => {
  console.error('❌ Fatal error during startup:', error);
  process.exit(1);
});
