const { EmbedBuilder } = require("discord.js");
const GuildConfig = require("../models/GuildConfig");

async function writeAuditLog(client, guildId, action, actorId, details = {}) {
  try {
    const config = await GuildConfig.findOne({ guildId });
    const channelId = config?.channels?.logsChannelId;
    if (!channelId) return;
    const channel = await client.channels.fetch(channelId).catch(() => null);
    if (!channel || !channel.isTextBased()) return;
    const embed = new EmbedBuilder()
      .setColor(0x397fc4)
      .setTitle("Crystal Designs Audit Log")
      .addFields(
        { name: "Action", value: String(action).slice(0, 256), inline: true },
        { name: "Performed by", value: actorId ? `<@!${actorId}> (${actorId})` : "System", inline: true },
        { name: "Details", value: (Object.entries(details).map(([key, value]) => `**${key}:** ${String(value)}`).join("\n") || "No additional details").slice(0, 1024) }
      )
      .setTimestamp();
    await channel.send({ embeds: [embed] });
  } catch (error) {
    // Audit logging must never interrupt the action being recorded.
    console.error("Crystal Designs audit log failed:", error.message);
  }
}

module.exports = { writeAuditLog };
