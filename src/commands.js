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
];

module.exports = commands.map((command) => command.toJSON());
