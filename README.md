# Discord Crypto Wallet Bot

A full-stack Discord bot that integrates with Ko-fi donations to create an automated digital currency distribution system. Users receive crypto wallet credits when donations are made through Ko-fi, with full wallet management through Discord slash commands.

## 🚀 Features

- **Discord Integration**: Slash commands for wallet management
- **Ko-fi Webhook Processing**: Automatic credit distribution from donations
- **User Management**: Automatic user account creation and balance tracking
- **Transaction History**: Complete audit trail of all transactions
- **Tip System**: Users can send tips to other Discord users
- **Security**: Webhook signature verification and rate limiting
- **Docker Support**: Easy deployment with Docker Compose

## 📋 Prerequisites

- Node.js 18+ 
- PostgreSQL 15+
- Docker & Docker Compose (for containerized deployment)
- Discord Bot Token
- Ko-fi Webhook Secret

## 🛠️ Installation

### Option 1: Docker Deployment (Recommended)

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd discordWalletBot
   ```

2. **Configure environment variables**
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

3. **Start the application**
   ```bash
   docker-compose up -d
   ```

### Option 2: Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up PostgreSQL database**
   ```bash
   # Create database and run init.sql
   psql -U postgres -d discord_wallet_bot -f init.sql
   ```

3. **Configure environment variables**
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

4. **Build and start**
   ```bash
   npm run build
   npm start
   ```

## ⚙️ Configuration

### Environment Variables

Create a `.env` file with the following variables:

```env
# Discord Bot Configuration
DISCORD_TOKEN=your_discord_bot_token_here
DISCORD_CLIENT_ID=your_discord_client_id_here
DISCORD_GUILD_ID=your_discord_guild_id_here

# Ko-fi Webhook Configuration
KOFI_WEBHOOK_SECRET=your_kofi_webhook_secret_here

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=discord_wallet_bot
DB_USER=postgres
DB_PASSWORD=your_database_password_here
DB_SSL=false

# Server Configuration
PORT=3000
NODE_ENV=development

# Security
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Discord Bot Setup

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Create a new application
3. Go to the "Bot" section and create a bot
4. Copy the bot token to your `.env` file
5. Enable the following intents:
   - Server Members Intent
   - Message Content Intent
6. Generate an invite link with the following permissions:
   - Send Messages
   - Use Slash Commands
   - Read Message History

### Ko-fi Webhook Setup

1. Go to your Ko-fi account settings
2. Navigate to the webhook configuration
3. Set the webhook URL to: `https://your-domain.com/webhook/kofi`
4. Copy the webhook secret to your `.env` file
5. Configure the webhook to send donation events

## 🎮 Discord Commands

### `/balance`
Check your current wallet balance.

**Response:**
```
💰 Your Wallet Balance
$XX.XX
```

### `/transactions`
View your recent transaction history (last 10 transactions).

**Response:**
```
📋 Recent Transactions
💚 CREDIT: $X.XX - Ko-fi donation from username
💸 DEBIT: $X.XX - Tip sent to username
```

### `/tip`
Send a tip to another Discord user.

**Parameters:**
- `user` (required): Target Discord user
- `amount` (required): Amount to tip (minimum $0.01)

**Response:**
```
✅ Successfully tipped $X.XX to @username!
```

## 🔗 API Endpoints

### Health Check
```
GET /health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-07T12:00:00.000Z",
  "bot_status": "connected",
  "database_status": "connected"
}
```

### Ko-fi Webhook
```
POST /webhook/kofi
```

**Headers:**
- `Content-Type: application/json`
- `X-Kofi-Signature: <signature>`

**Success Response:**
```json
{
  "status": "success",
  "credited_amount": 5.00,
  "user": "discord_username"
}
```

## 🗄️ Database Schema

### Users Table
```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    discord_id VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(255) NOT NULL,
    balance DECIMAL(10,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Transactions Table
```sql
CREATE TABLE transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('credit', 'debit')),
    description TEXT,
    kofi_transaction_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🧪 Testing

Run the test suite:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

## 📝 Development

### Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint errors automatically

### Project Structure

```
src/
├── discord/           # Discord bot implementation
│   ├── commands/      # Slash command handlers
│   └── DiscordBot.ts  # Main bot class
├── server/            # Express server implementation
│   ├── KofiWebhookHandler.ts
│   ├── HealthCheckHandler.ts
│   └── ExpressServer.ts
├── database/          # Database operations
│   └── Database.ts
├── types/             # TypeScript type definitions
│   └── index.ts
├── utils/             # Utility functions
│   └── Logger.ts
└── index.ts           # Application entry point
```

## 🔒 Security Features

- **Webhook Signature Verification**: All Ko-fi webhooks are verified using HMAC-SHA256
- **Rate Limiting**: API endpoints are protected against abuse
- **SQL Injection Prevention**: All database queries use parameterized statements
- **Input Validation**: All user inputs are validated and sanitized
- **Environment-based Configuration**: Sensitive data is stored in environment variables

## 🚀 Deployment

### Production Deployment

1. **Set up a production server**
2. **Configure environment variables for production**
3. **Set up SSL/TLS certificates**
4. **Configure reverse proxy (nginx recommended)**
5. **Set up monitoring and logging**

### Docker Production

```bash
# Build production image
docker build -t discord-wallet-bot .

# Run with production environment
docker run -d \
  --name discord-wallet-bot \
  --env-file .env.production \
  -p 3000:3000 \
  discord-wallet-bot
```

## 📊 Monitoring

The application includes built-in health checks and logging:

- **Health Check Endpoint**: `/health`
- **Structured Logging**: All operations are logged with timestamps
- **Error Tracking**: Comprehensive error handling and reporting
- **Database Monitoring**: Connection pool health and query performance

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

If you encounter any issues or have questions:

1. Check the [Issues](https://github.com/your-repo/issues) page
2. Review the documentation
3. Create a new issue with detailed information

## 🔮 Future Enhancements

- Web dashboard for wallet management
- Multi-currency support
- Advanced fraud prevention
- Integration with other payment platforms
- Mobile app for wallet management
- Advanced analytics and reporting
