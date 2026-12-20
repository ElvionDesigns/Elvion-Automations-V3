# Elvion Automations V3

A Discord-first automation platform for Elvion Designs.

## Stack
- Node.js 20+
- Discord.js 14
- MongoDB with Mongoose
- Railway deployment

## Initial setup
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and fill in the Discord application and MongoDB settings.
4. Invite the bot with the required bot and application-command scopes.
5. Run `npm run deploy:commands` to register guild commands during development.
6. Run `npm start`.

## Planned modules
- Dock-backed Roblox verification
- DM-based Helpline and Commissions
- Marketplace and Main Store
- Roblox Gamepass purchase verification and fulfilment
- Customer dashboard and loyalty points
- Reviews and individual provider ratings
- Order tracking and analytics
- Staff applications and management
- Giveaways, scheduled advertisements, moderation and audit logs

## Security
Never commit `.env`, bot tokens, API keys, MongoDB credentials, or other secrets. Configure secrets as Railway environment variables.

## Development status
The repository is being built in stages. External integrations will only be enabled once their API contracts and credentials are configured.
