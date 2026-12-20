require("dotenv").config();

const { REST, Routes } = require("discord.js");
const { loadConfig } = require("./config/env");
const commands = require("./commands");

async function main() {
  const config = loadConfig();
  const rest = new REST({ version: "10" }).setToken(config.discordToken);

  if (config.discordGuildId) {
    // Keep guild commands in sync and remove any older global command registrations.
    await rest.put(
      Routes.applicationGuildCommands(config.discordClientId, config.discordGuildId),
      { body: commands }
    );
    await rest.put(
      Routes.applicationCommands(config.discordClientId),
      { body: [] }
    );
    console.log(`Registered ${commands.length} Crystal Designs guild slash command(s) and cleared stale global commands.`);
    return;
  }

  await rest.put(
    Routes.applicationCommands(config.discordClientId),
    { body: commands }
  );
  console.log(`Registered ${commands.length} Crystal Designs global slash command(s).`);
}

main().catch((error) => {
  console.error("Failed to register Crystal Designs slash commands:", error);
  process.exit(1);
});
