// Database Types
export interface User {
  id: number;
  discord_id: string;
  username: string;
  balance: number;
  created_at: Date;
  updated_at: Date;
}

export interface Transaction {
  id: number;
  user_id: number;
  amount: number;
  type: 'credit' | 'debit';
  description: string;
  kofi_transaction_id?: string;
  created_at: Date;
}

// Ko-fi Webhook Types
export interface KofiWebhookPayload {
  message_id: string;
  timestamp: string;
  type: string;
  from_name: string;
  message: string;
  amount: string;
  currency: string;
  kofi_transaction_id: string;
  data?: {
    message_id: string;
    timestamp: string;
    type: string;
    from_name: string;
    message: string;
    amount: string;
    currency: string;
    kofi_transaction_id: string;
  };
}

// Discord Types
export interface DiscordUser {
  id: string;
  username: string;
  discriminator?: string;
}

// API Response Types
export interface ApiResponse<T = any> {
  status: 'success' | 'error';
  data?: T;
  message?: string;
  error?: string;
}

export interface HealthCheckResponse {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  bot_status: 'connected' | 'disconnected';
  database_status: 'connected' | 'disconnected';
}

export interface WebhookResponse {
  status: 'success' | 'error';
  credited_amount?: number;
  user?: string;
  message?: string;
}

// Command Types
export interface CommandOptions {
  name: string;
  description: string;
  options?: any[];
}

// Environment Variables
export interface EnvironmentVariables {
  DISCORD_TOKEN: string;
  DISCORD_CLIENT_ID: string;
  DISCORD_GUILD_ID: string;
  KOFI_WEBHOOK_SECRET: string;
  DB_HOST: string;
  DB_PORT: string;
  DB_NAME: string;
  DB_USER: string;
  DB_PASSWORD: string;
  DB_SSL: string;
  PORT: string;
  NODE_ENV: string;
  RATE_LIMIT_WINDOW_MS: string;
  RATE_LIMIT_MAX_REQUESTS: string;
}
