import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { DiscordBot } from '../discord/DiscordBot';
import { Database } from '../database/Database';
import { Logger } from '../utils/Logger';
import { KofiWebhookHandler } from './KofiWebhookHandler';
import { HealthCheckHandler } from './HealthCheckHandler';

export class ExpressServer {
  private app: express.Application;
  private server: any;
  private discordBot: DiscordBot;
  private database: Database;
  private logger: Logger;
  private kofiWebhookHandler: KofiWebhookHandler;
  private healthCheckHandler: HealthCheckHandler;

  constructor(discordBot: DiscordBot, database: Database) {
    this.discordBot = discordBot;
    this.database = database;
    this.logger = new Logger();
    this.app = express();
    
    this.kofiWebhookHandler = new KofiWebhookHandler(discordBot, database);
    this.healthCheckHandler = new HealthCheckHandler(discordBot, database);

    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  private setupMiddleware(): void {
    // Security middleware
    this.app.use(helmet());
    
    // CORS configuration
    this.app.use(cors({
      origin: process.env.NODE_ENV === 'production' ? false : true,
      credentials: true
    }));

    // Rate limiting
    const limiter = rateLimit({
      windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
      max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'), // limit each IP to 100 requests per windowMs
      message: {
        status: 'error',
        message: 'Too many requests from this IP, please try again later.'
      },
      standardHeaders: true,
      legacyHeaders: false,
    });
    this.app.use(limiter);

    // Body parsing middleware
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Request logging
    this.app.use((req: Request, res: Response, next: NextFunction) => {
      this.logger.server(`${req.method} ${req.path} - ${req.ip}`);
      next();
    });
  }

  private setupRoutes(): void {
    // Health check endpoint
    this.app.get('/health', async (req: Request, res: Response) => {
      try {
        const healthData = await this.healthCheckHandler.getHealthStatus();
        res.status(200).json(healthData);
      } catch (error) {
        this.logger.error('Health check failed:', error);
        res.status(500).json({
          status: 'unhealthy',
          timestamp: new Date().toISOString(),
          error: 'Health check failed'
        });
      }
    });

    // Ko-fi webhook endpoint
    this.app.post('/webhook/kofi', async (req: Request, res: Response) => {
      try {
        const result = await this.kofiWebhookHandler.handleWebhook(req);
        res.status(200).json(result);
      } catch (error) {
        this.logger.error('Webhook processing failed:', error);
        
        if (error instanceof Error && error.message.includes('Unauthorized')) {
          res.status(401).json({
            status: 'error',
            message: 'Unauthorized webhook request'
          });
        } else {
          res.status(500).json({
            status: 'error',
            message: 'Internal server error processing webhook'
          });
        }
      }
    });

    // Root endpoint
    this.app.get('/', (req: Request, res: Response) => {
      res.json({
        status: 'success',
        message: 'Discord Crypto Wallet Bot API',
        version: '1.0.0',
        endpoints: {
          health: '/health',
          webhook: '/webhook/kofi'
        }
      });
    });

    // 404 handler
    this.app.use('*', (req: Request, res: Response) => {
      res.status(404).json({
        status: 'error',
        message: 'Endpoint not found'
      });
    });
  }

  private setupErrorHandling(): void {
    // Global error handler
    this.app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
      this.logger.error('Unhandled error:', error);
      
      res.status(500).json({
        status: 'error',
        message: 'Internal server error',
        ...(process.env.NODE_ENV === 'development' && { error: error.message })
      });
    });
  }

  async start(): Promise<void> {
    const port = process.env.PORT || 3000;
    
    return new Promise((resolve, reject) => {
      this.server = this.app.listen(port, () => {
        this.logger.server(`Server started on port ${port}`);
        resolve();
      });

      this.server.on('error', (error: Error) => {
        this.logger.error('Server error:', error);
        reject(error);
      });
    });
  }

  async stop(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.server) {
        this.server.close((error: Error) => {
          if (error) {
            this.logger.error('Error stopping server:', error);
            reject(error);
          } else {
            this.logger.server('Server stopped successfully');
            resolve();
          }
        });
      } else {
        resolve();
      }
    });
  }
}
