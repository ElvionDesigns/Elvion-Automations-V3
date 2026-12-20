const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require("discord.js");
const { definitions } = require("./panels/definitions");

const panelChoices = Object.keys(definitions).map((value) => ({
  name: value.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
  value
}));

const commands = [
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check whether Elvion Automations V3 is responding."),
  new SlashCommandBuilder()
    .setName("elvion")
    .setDescription("Manage Elvion Automations V3.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) => sub
      .setName("setup")
      .setDescription("Show the server setup checklist."))
    .addSubcommand((sub) => sub
      .setName("panel")
      .setDescription("Publish an Elvion panel.")
      .addStringOption((option) => option
        .setName("type")
        .setDescription("Which panel should be published?")
        .setRequired(true)
        .addChoices(...panelChoices))
      .addChannelOption((option) => option
        .setName("channel")
        .setDescription("Where should the panel be posted?")
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)))
    .addSubcommand((sub) => sub
      .setName("configure")
      .setDescription("Set a channel or role used by Elvion.")
      .addStringOption((option) => option
        .setName("setting")
        .setDescription("Which server setting do you want to configure?")
        .setRequired(true)
        .addChoices(
          { name: "Helpline Category", value: "helplineCategoryId" },
          { name: "Commissions Category", value: "commissionsCategoryId" },
          { name: "Reviews Channel", value: "reviewsChannelId" },
          { name: "Audit Logs Channel", value: "logsChannelId" },
          { name: "Applications Channel", value: "applicationsChannelId" },
          { name: "Marketplace Channel", value: "marketplaceChannelId" },
          { name: "Main Store Channel", value: "storeChannelId" },
          { name: "Support Team Role", value: "supportRoleId" },
          { name: "Commission Providers Role", value: "commissionProvidersRoleId" },
          { name: "General Staff Role", value: "staffRoleId" },
          { name: "Administrator Role", value: "adminRoleId" },
          { name: "Verified Member Role", value: "verifiedRoleId" }
        ))
      .addChannelOption((option) => option
        .setName("channel")
        .setDescription("Select a channel or category (for channel settings).")
        .setRequired(false))
      .addRoleOption((option) => option
        .setName("role")
        .setDescription("Select a role (for role settings).")
        .setRequired(false)))
];

module.exports = commands.map((command) => command.toJSON());
