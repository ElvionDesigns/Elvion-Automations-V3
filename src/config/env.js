const required = ["DISCORD_TOKEN", "DISCORD_CLIENT_ID", "MONGODB_URI"];

function loadConfig() {
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  return Object.freeze({
    discordToken: process.env.DISCORD_TOKEN,
    discordClientId: process.env.DISCORD_CLIENT_ID,
    discordGuildId: process.env.DISCORD_GUILD_ID || null,
    mongoUri: process.env.MONGODB_URI,
    dockApiKey: process.env.DOCKSYS_API_KEY || null,
    dockPid: process.env.DOCK_PID || null,
    nodeEnv: process.env.NODE_ENV || "development",
    logLevel: process.env.LOG_LEVEL || "info"
  });
}

module.exports = { loadConfig };
