# Crystal Designs

A Discord-first automation platform for Crystal Designs.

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

## Ticket setup and workflows

1. Create two Discord categories: one for Helpline and one for Commissions.
2. Configure them with `/crystal configure` using Helpline Category and Commissions Category.
3. Configure Support Team Role and Commission Providers Role.
4. Configure Reviews Channel if you want customer ratings posted publicly.
5. Configure Audit Logs Channel if you want ticket creation, claims, closure and ratings recorded.
6. Publish the Helpline and Commissions panels with `/crystal panel`.
6. Customers press a panel button, receive a DM menu, and select Helpline or a commission type. Commission requests collect details in a modal.
7. Tickets are created in the configured category. Staff claim or close them; closing requests a 1–5 star customer rating. After rating, the ticket channel is deleted.

The bot needs permission to manage channels, send messages, view channels, read message history, and use application commands. The `/crystal` command is available to members, but management subcommands are protected by an in-bot Manage Server permission check; `/crystal loyalty balance` is public. Enable the Message Content privileged intent in the Discord Developer Portal so DM text can be relayed. Customers must allow DMs from the bot/server.

## First available commands
- `/ping` — check bot responsiveness.
- `/crystal setup` — view the setup checklist.
- `/crystal panel type:<type> channel:<channel>` — publish a branded panel.
- `/crystal product add` — add a Main Store product, including its Robux price and Roblox Gamepass ID.
- `/crystal product edit` — edit a product.
- `/crystal product delete` — remove a product from the active catalogue.
- `/crystal product post` — publish a product embed to a selected channel.

The Main Store panel's Browse button displays the active product catalogue. Each product listing links to its configured Roblox Gamepass. Automatic purchase verification, order matching and DM delivery are not yet enabled; do not advertise this as automated checkout until the Roblox purchase integration is implemented and tested.

## Dock verification

Set `DOCKSYS_API_KEY` and `DOCK_PID` in Railway Variables, then configure the Verified Member Role with `/crystal configure` and publish the `verification` panel. Members open the Dock link and press **I've verified**; the bot checks the Dock session before assigning the role. Never commit or share the API key. Uses `POST /api/v1/verify/session` and `GET /api/v1/verify/session/{sid}`.

## Marketplace and loyalty foundation
- `/crystal marketplace add` — create @here, @everyone, giveaway, or custom-channel packages with a Robux price and duration.
- `/crystal marketplace delete` — deactivate a package.
- `/crystal marketplace post` — publish active packages to a chosen channel.
- The Marketplace panel's Browse button displays the active packages.
- `/crystal loyalty balance` — any server member can check their points.
- `/crystal loyalty adjust` — administrators can add or deduct points.
- Ticket lifecycle events (opened, claimed, closed for rating and rated/completed) are sent to the configured Audit Logs Channel.

Marketplace package checkout, Robux payment verification, scheduled ad publication, and automatic loyalty rewards/redemption are not yet active. Loyalty balances are stored persistently in MongoDB; staff adjustments are currently the only way points are added or removed.

Available panel types: verification, helpline, commissions, marketplace, store, customer, reviews, staff, applications, giveaways and analytics.

## Configuration
Panels published through `/crystal panel` are recorded in MongoDB, including their channel and message IDs. The commissions panel displays the configured completed-commission count.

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
