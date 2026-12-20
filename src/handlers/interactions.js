const { PermissionFlagsBits, EmbedBuilder, ChannelType } = require("discord.js");
const GuildConfig = require("../models/GuildConfig");
const { buildPanel, definitions } = require("../panels/definitions");

const roleSettings = new Set([
  "supportRoleId",
  "commissionProvidersRoleId",
  "staffRoleId",
  "adminRoleId",
  "verifiedRoleId"
]);

const categorySettings = new Set(["helplineCategoryId", "commissionsCategoryId"]);

async function handleInteraction(interaction, client, logger) {
  if (interaction.isChatInputCommand()) {
    if (interaction.commandName === "ping") {
      return interaction.reply({
        content: `Pong! WebSocket latency: ${Math.round(client.ws.ping)}ms`,
        ephemeral: true
      });
    }

    if (interaction.commandName === "elvion") {
      if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
        return interaction.reply({ content: "You need Manage Server permission to use this command.", ephemeral: true });
      }

      const subcommand = interaction.options.getSubcommand();
      if (subcommand === "setup") {
        const config = await GuildConfig.findOne({ guildId: interaction.guildId }).lean();
        const panelCount = config?.panels ? Object.keys(config.panels).length : 0;
        const embed = new EmbedBuilder()
          .setColor(0x397fc4)
          .setTitle("Elvion V3 • Server Setup")
          .setDescription("Your setup checklist. Configure the required channels and roles before enabling customer workflows.")
          .addFields(
            { name: "Published panels", value: String(panelCount), inline: true },
            { name: "Commission completions", value: String(config?.commissionCompleted ?? 0), inline: true },
            { name: "Configured channels", value: String(Object.values(config?.channels || {}).filter(Boolean).length), inline: true },
            { name: "Configured roles", value: String(Object.values(config?.roles || {}).filter(Boolean).length), inline: true },
            { name: "Next steps", value: "1. Publish panels with `/elvion panel`.\n2. Configure channels and roles with `/elvion configure`.\n3. Add API credentials as Railway environment variables when integrations are ready.", inline: false }
          )
          .setFooter({ text: "Elvion Automations • V3" })
          .setTimestamp();
        return interaction.reply({ embeds: [embed], ephemeral: true });
      }

      if (subcommand === "configure") {
        const setting = interaction.options.getString("setting", true);
        const roleSetting = roleSettings.has(setting);
        const selectedRole = interaction.options.getRole("role");
        const selectedChannel = interaction.options.getChannel("channel");
        const selected = roleSetting ? selectedRole : selectedChannel;

        if (!selected) {
          return interaction.reply({
            content: roleSetting ? "Please select a role for this setting." : "Please select a channel or category for this setting.",
            ephemeral: true
          });
        }

        if (roleSetting && !selected.id) {
          return interaction.reply({ content: "That role selection is invalid.", ephemeral: true });
        }
        if (!roleSetting && categorySettings.has(setting) && selected.type !== ChannelType.GuildCategory) {
          return interaction.reply({ content: "This setting requires a Discord category.", ephemeral: true });
        }
        if (!roleSetting && !categorySettings.has(setting) && !selected.isTextBased()) {
          return interaction.reply({ content: "This setting requires a text-based channel.", ephemeral: true });
        }

        const group = roleSetting ? "roles" : "channels";
        await GuildConfig.findOneAndUpdate(
          { guildId: interaction.guildId },
          {
            $set: { [`${group}.${setting}`]: selected.id },
            $setOnInsert: { guildId: interaction.guildId }
          },
          { upsert: true, new: true }
        );

        return interaction.reply({
          content: `Saved **${setting}** as ${roleSetting ? selected : selected}.`,
          ephemeral: true
        });
      }

      if (subcommand === "panel") {
        const type = interaction.options.getString("type", true);
        const channel = interaction.options.getChannel("channel", true);
        if (!definitions[type] || !channel?.isTextBased()) {
          return interaction.reply({ content: "That panel type or channel is not supported.", ephemeral: true });
        }

        await interaction.deferReply({ ephemeral: true });
        const config = await GuildConfig.findOneAndUpdate(
          { guildId: interaction.guildId },
          { $setOnInsert: { guildId: interaction.guildId } },
          { upsert: true, new: true }
        );

        const payload = buildPanel(type, config.commissionCompleted || 0);
        const message = await channel.send(payload);
        config.panels.set(type, {
          channelId: channel.id,
          messageId: message.id,
          publishedAt: new Date()
        });
        await config.save();

        return interaction.editReply(`Published the **${type}** panel in ${channel}.`);
      }
    }
  }

  if (interaction.isButton()) {
    const notices = {
      "verification:start": "Dock verification will be enabled once the Dock API credentials and verified callback flow are configured.",
      "helpline:start": "The DM Helpline workflow is scheduled for the next development stage.",
      "commissions:start": "The commission order flow is scheduled for the next development stage.",
      "marketplace:browse": "Marketplace checkout is not enabled yet.",
      "store:browse": "The product catalogue and Roblox purchase verification are not enabled yet.",
      "customer:open": "Your customer dashboard is being built.",
      "reviews:start": "Reviews will become available after a verified order or support case is completed.",
      "staff:open": "The staff dashboard is not enabled yet.",
      "applications:start": "Staff applications are not enabled yet.",
      "giveaways:view": "Giveaway management is not enabled yet.",
      "analytics:open": "Analytics will be available to authorised staff once order data is connected."
    };

    const message = notices[interaction.customId];
    if (message) {
      return interaction.reply({ content: message, ephemeral: true });
    }
  }
}

module.exports = { handleInteraction };
