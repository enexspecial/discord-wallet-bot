import { DiscordBot } from '../discord/DiscordBot';
import { Database } from '../database/Database';
import { Logger } from '../utils/Logger';
import { HealthCheckResponse } from '../types';

export class HealthCheckHandler {
  private discordBot: DiscordBot;
  private database: Database;
  private logger: Logger;

  constructor(discordBot: DiscordBot, database: Database) {
    this.discordBot = discordBot;
    this.database = database;
    this.logger = new Logger();
  }

  async getHealthStatus(): Promise<HealthCheckResponse> {
    try {
      // Check Discord bot status
      const botStatus = this.discordBot.isConnected() ? 'connected' : 'disconnected';

      // Check database status
      const databaseHealthy = await this.database.healthCheck();
      const databaseStatus = databaseHealthy ? 'connected' : 'disconnected';

      // Determine overall health
      const overallStatus = (botStatus === 'connected' && databaseStatus === 'connected') 
        ? 'healthy' 
        : 'unhealthy';

      const healthData: HealthCheckResponse = {
        status: overallStatus,
        timestamp: new Date().toISOString(),
        bot_status: botStatus,
        database_status: databaseStatus
      };

      // Log health check results
      if (overallStatus === 'healthy') {
        this.logger.info('Health check passed', healthData);
      } else {
        this.logger.warn('Health check failed', healthData);
      }

      return healthData;
    } catch (error) {
      this.logger.error('Health check error:', error);
      
      return {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        bot_status: 'disconnected',
        database_status: 'disconnected'
      };
    }
  }
}
