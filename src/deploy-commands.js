require("dotenv").config();

const { REST, Routes, SlashCommandBuilder } = require("discord.js");
const { loadConfig } = require("./config/env");

async function main() {
  const config = loadConfig();
  const commands = [
    new SlashCommandBuilder()
      .setName("ping")
      .setDescription("Check whether Elvion Automations V3 is responding.")
      .toJSON()
  ];

  const rest = new REST({ version: "10" }).setToken(config.discordToken);
  const route = config.discordGuildId
    ? Routes.applicationGuildCommands(config.discordClientId, config.discordGuildId)
    : Routes.applicationCommands(config.discordClientId);

  await rest.put(route, { body: commands });
  console.log(`Registered ${commands.length} slash command(s).`);
}

main().catch((error) => {
  console.error("Failed to register slash commands:", error);
  process.exit(1);
});
