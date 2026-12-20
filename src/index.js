require("dotenv").config();

const { Client, GatewayIntentBits, Partials, Events } = require("discord.js");
const mongoose = require("mongoose");
const pino = require("pino");
const { loadConfig } = require("./config/env");

const logger = pino({ level: process.env.LOG_LEVEL || "info" });

async function main() {
  const config = loadConfig();

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.DirectMessages,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent
    ],
    partials: [Partials.Channel, Partials.Message, Partials.User]
  });

  client.once(Events.ClientReady, (readyClient) => {
    logger.info({ tag: readyClient.user.tag }, "Elvion Automations V3 is online");
  });

  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    if (interaction.commandName === "ping") {
      await interaction.reply({
        content: `Pong! API latency: ${Math.round(client.ws.ping)}ms`,
        ephemeral: true
      });
    }
  });

  await mongoose.connect(config.mongoUri);
  logger.info("Connected to MongoDB");

  await client.login(config.discordToken);

  const shutdown = async (signal) => {
    logger.info({ signal }, "Shutting down");
    await client.destroy();
    await mongoose.disconnect();
    process.exit(0);
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((error) => {
  logger.fatal({ err: error }, "Failed to start Elvion Automations V3");
  process.exit(1);
});
