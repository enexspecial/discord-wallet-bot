# Quick Start Guide

This guide will help you get the Discord Crypto Wallet Bot running in under 10 minutes.

## 🚀 Prerequisites

- Docker and Docker Compose installed
- Discord Bot Token (see setup below)
- Ko-fi Webhook Secret (optional for testing)

## ⚡ Quick Setup

### 1. Clone and Configure

```bash
# Clone the repository
git clone <your-repo-url>
cd discordWalletBot

# Copy environment template
cp env.example .env
```

### 2. Discord Bot Setup (5 minutes)

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click "New Application" and give it a name
3. Go to "Bot" section and click "Add Bot"
4. Copy the bot token to your `.env` file
5. Enable these intents:
   - Server Members Intent
   - Message Content Intent
6. Go to "OAuth2" → "URL Generator"
7. Select scopes: `bot`, `applications.commands`
8. Select permissions: `Send Messages`, `Use Slash Commands`
9. Copy the generated URL and invite the bot to your server
10. Copy your server (guild) ID to `.env`

### 3. Environment Configuration

Edit your `.env` file:

```env
# Discord Configuration
DISCORD_TOKEN=your_bot_token_here
DISCORD_CLIENT_ID=your_client_id_here
DISCORD_GUILD_ID=your_guild_id_here

# Database (defaults work for Docker)
DB_HOST=postgres
DB_PORT=5432
DB_NAME=discord_wallet_bot
DB_USER=postgres
DB_PASSWORD=postgres
DB_SSL=false

# Server
PORT=3000
NODE_ENV=development

# Ko-fi (optional for testing)
KOFI_WEBHOOK_SECRET=your_webhook_secret_here
```

### 4. Start the Application

```bash
# Start with Docker
docker-compose up -d

# Or use the deployment script
npm run deploy
```

### 5. Verify Installation

```bash
# Check if services are running
docker-compose ps

# Test health endpoint
curl http://localhost:3000/health

# View logs
docker-compose logs -f
```

## 🎮 Testing the Bot

### Discord Commands

Once the bot is running, try these commands in your Discord server:

1. **Check Balance**: `/balance`
2. **View Transactions**: `/transactions`
3. **Send Tip**: `/tip @user 1.00`

### Manual Testing

```bash
# Test health endpoint
curl http://localhost:3000/health

# Test API root
curl http://localhost:3000/

# Test webhook endpoint (will fail without proper signature)
curl -X POST http://localhost:3000/webhook/kofi \
  -H "Content-Type: application/json" \
  -d '{"test": "data"}'
```

## 🔧 Development

### Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run tests
npm test

# Lint code
npm run lint
```

### Docker Development

```bash
# Build and start
docker-compose up --build

# View logs
docker-compose logs -f app

# Stop services
docker-compose down
```

## 🐛 Troubleshooting

### Common Issues

1. **Bot not responding to commands**
   - Check if bot is online in Discord
   - Verify bot has proper permissions
   - Check logs: `docker-compose logs app`

2. **Database connection errors**
   - Ensure PostgreSQL container is running
   - Check database credentials in `.env`
   - Verify network connectivity

3. **Webhook not working**
   - Check webhook URL is accessible
   - Verify webhook secret matches
   - Test with proper signature

### Useful Commands

```bash
# View all logs
docker-compose logs -f

# Restart services
docker-compose restart

# Rebuild and restart
docker-compose up --build -d

# Check service status
docker-compose ps

# Access database
docker-compose exec postgres psql -U postgres -d discord_wallet_bot
```

## 📊 Monitoring

- **Health Check**: `http://localhost:3000/health`
- **Application Logs**: `docker-compose logs -f app`
- **Database Logs**: `docker-compose logs -f postgres`

## 🚀 Next Steps

1. **Set up Ko-fi webhook** for real donations
2. **Configure production environment**
3. **Set up monitoring and alerts**
4. **Customize bot responses and styling**
5. **Add additional features**

## 📞 Support

If you encounter issues:

1. Check the logs: `docker-compose logs -f`
2. Verify your configuration
3. Test individual components
4. Check the main README.md for detailed documentation
