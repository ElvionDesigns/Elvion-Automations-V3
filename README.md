# Elvion Automations V3

A Discord-first automation platform for Elvion Designs.

## Stack
- Node.js 20+
- Discord.js 14
- MongoDB with Mongoose
- Railway deployment

## Setup
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and fill in the Discord application and MongoDB settings.
4. Invite the bot with the `bot` and `applications.commands` scopes. Grant only the permissions required by enabled modules.
5. Run `npm run deploy:commands` to register slash commands.
6. Run `npm start`.

## First available commands
- `/ping` — check bot responsiveness.
- `/elvion setup` — view the setup checklist.
- `/elvion panel type:<type> channel:<channel>` — publish a branded panel.

Available panel types: verification, helpline, commissions, marketplace, store, customer, reviews, staff, applications, giveaways and analytics.

## Configuration
Panels published through `/elvion panel` are recorded in MongoDB, including their channel and message IDs. The commissions panel displays the configured completed-commission count.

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
Panel publishing, MongoDB panel configuration and initial slash-command handling are implemented. Customer workflows and external integrations are still under development.
