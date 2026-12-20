require("dotenv").config();

const { Client, GatewayIntentBits, Partials, Events } = require("discord.js");
const mongoose = require("mongoose");
const pino = require("pino");
const { loadConfig } = require("./config/env");
const { handleInteraction } = require("./handlers/interactions");
const { relayDmMessage, relayStaffMessage } = require("./services/tickets");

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

  client.on(Events.MessageCreate, async (message) => {
    try {
      if (message.channel.isDMBased()) await relayDmMessage(message, logger);
      else await relayStaffMessage(message, logger);
    } catch (error) {
      logger.error({ err: error, messageId: message.id }, "Ticket message relay failed");
    }
  });

  client.on(Events.InteractionCreate, async (interaction) => {
    try {
      await handleInteraction(interaction, client, logger);
    } catch (error) {
      logger.error({ err: error, interactionId: interaction.id }, "Interaction handler failed");
      const response = { content: "Something went wrong while processing that interaction. Please try again or contact an administrator.", ephemeral: true };
      if (interaction.deferred || interaction.replied) {
        await interaction.followUp(response).catch(() => {});
      } else if (interaction.isRepliable()) {
        await interaction.reply(response).catch(() => {});
      }
    }
  });

  await mongoose.connect(config.mongoUri);
  logger.info("Connected to MongoDB");
  await client.login(config.discordToken);

  const shutdown = async (signal) => {
    logger.info({ signal }, "Shutting down");
    client.destroy();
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
