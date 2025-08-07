import { Pool, PoolClient, QueryResult } from 'pg';
import { User, Transaction } from '../types';
import { Logger } from '../utils/Logger';

export class Database {
  private pool: Pool;
  private logger: Logger;

  constructor() {
    this.logger = new Logger();
    
    this.pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'discord_wallet_bot',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      max: 20, // Maximum number of clients in the pool
      idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
      connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection could not be established
    });

    // Handle pool errors
    this.pool.on('error', (err) => {
      this.logger.error('Unexpected error on idle client', err);
    });
  }

  async connect(): Promise<void> {
    try {
      const client = await this.pool.connect();
      this.logger.database('Connected to PostgreSQL database');
      client.release();
    } catch (error) {
      this.logger.error('Failed to connect to database', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    try {
      await this.pool.end();
      this.logger.database('Disconnected from PostgreSQL database');
    } catch (error) {
      this.logger.error('Error disconnecting from database', error);
      throw error;
    }
  }

  // User operations
  async getUserByDiscordId(discordId: string): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE discord_id = $1';
    const result = await this.pool.query(query, [discordId]);
    return result.rows[0] || null;
  }

  async createUser(discordId: string, username: string): Promise<User> {
    const query = `
      INSERT INTO users (discord_id, username, balance)
      VALUES ($1, $2, 0.00)
      RETURNING *
    `;
    const result = await this.pool.query(query, [discordId, username]);
    return result.rows[0];
  }

  async getOrCreateUser(discordId: string, username: string): Promise<User> {
    let user = await this.getUserByDiscordId(discordId);
    if (!user) {
      user = await this.createUser(discordId, username);
      this.logger.database(`Created new user: ${username} (${discordId})`);
    }
    return user;
  }

  async updateUserBalance(userId: number, amount: number): Promise<User> {
    const query = `
      UPDATE users 
      SET balance = balance + $2 
      WHERE id = $1 
      RETURNING *
    `;
    const result = await this.pool.query(query, [userId, amount]);
    return result.rows[0];
  }

  async getUserBalance(userId: number): Promise<number> {
    const query = 'SELECT balance FROM users WHERE id = $1';
    const result = await this.pool.query(query, [userId]);
    return result.rows[0]?.balance || 0;
  }

  // Transaction operations
  async createTransaction(
    userId: number,
    amount: number,
    type: 'credit' | 'debit',
    description: string,
    kofiTransactionId?: string
  ): Promise<Transaction> {
    const query = `
      INSERT INTO transactions (user_id, amount, type, description, kofi_transaction_id)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const result = await this.pool.query(query, [
      userId,
      amount,
      type,
      description,
      kofiTransactionId
    ]);
    return result.rows[0];
  }

  async getTransactionsByUserId(userId: number, limit: number = 10): Promise<Transaction[]> {
    const query = `
      SELECT * FROM transactions 
      WHERE user_id = $1 
      ORDER BY created_at DESC 
      LIMIT $2
    `;
    const result = await this.pool.query(query, [userId, limit]);
    return result.rows;
  }

  async getTransactionByKofiId(kofiTransactionId: string): Promise<Transaction | null> {
    const query = 'SELECT * FROM transactions WHERE kofi_transaction_id = $1';
    const result = await this.pool.query(query, [kofiTransactionId]);
    return result.rows[0] || null;
  }

  // Atomic operations
  async performTipTransaction(
    senderId: number,
    recipientId: number,
    amount: number
  ): Promise<{ sender: User; recipient: User }> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');

      // Check sender balance
      const senderBalance = await this.getUserBalance(senderId);
      if (senderBalance < amount) {
        throw new Error('Insufficient balance');
      }

      // Update sender balance
      const senderQuery = 'UPDATE users SET balance = balance - $2 WHERE id = $1 RETURNING *';
      const senderResult = await client.query(senderQuery, [senderId, amount]);
      const sender = senderResult.rows[0];

      // Update recipient balance
      const recipientQuery = 'UPDATE users SET balance = balance + $2 WHERE id = $1 RETURNING *';
      const recipientResult = await client.query(recipientQuery, [recipientId, amount]);
      const recipient = recipientResult.rows[0];

      // Create transactions
      const senderTransactionQuery = `
        INSERT INTO transactions (user_id, amount, type, description)
        VALUES ($1, $2, 'debit', $3)
      `;
      await client.query(senderTransactionQuery, [
        senderId,
        amount,
        `Tip sent to user ${recipientId}`
      ]);

      const recipientTransactionQuery = `
        INSERT INTO transactions (user_id, amount, type, description)
        VALUES ($1, $2, 'credit', $3)
      `;
      await client.query(recipientTransactionQuery, [
        recipientId,
        amount,
        `Tip received from user ${senderId}`
      ]);

      await client.query('COMMIT');
      
      return { sender, recipient };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Health check
  async healthCheck(): Promise<boolean> {
    try {
      const client = await this.pool.connect();
      await client.query('SELECT 1');
      client.release();
      return true;
    } catch (error) {
      this.logger.error('Database health check failed', error);
      return false;
    }
  }
}
