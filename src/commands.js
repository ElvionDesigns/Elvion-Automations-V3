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
    .addSubcommandGroup((group) => group
      .setName("product")
      .setDescription("Manage Main Store products.")
      .addSubcommand((sub) => sub
        .setName("add")
        .setDescription("Add a product to the Main Store.")
        .addStringOption((o) => o.setName("name").setDescription("Product name").setRequired(true))
        .addIntegerOption((o) => o.setName("price").setDescription("Price in Robux").setMinValue(1).setRequired(true))
        .addStringOption((o) => o.setName("gamepass_id").setDescription("Roblox Gamepass ID").setRequired(true))
        .addStringOption((o) => o.setName("description").setDescription("Optional product description").setRequired(false))
        .addStringOption((o) => o.setName("image_url").setDescription("Optional HTTPS image URL").setRequired(false))
        .addStringOption((o) => o.setName("category").setDescription("Optional product category").setRequired(false)))
      .addSubcommand((sub) => sub
        .setName("edit")
        .setDescription("Edit an existing Main Store product.")
        .addStringOption((o) => o.setName("name").setDescription("Existing product name").setRequired(true))
        .addStringOption((o) => o.setName("new_name").setDescription("New product name").setRequired(false))
        .addIntegerOption((o) => o.setName("price").setDescription("New price in Robux").setMinValue(1).setRequired(false))
        .addStringOption((o) => o.setName("gamepass_id").setDescription("New Roblox Gamepass ID").setRequired(false))
        .addStringOption((o) => o.setName("description").setDescription("New description").setRequired(false))
        .addStringOption((o) => o.setName("image_url").setDescription("New HTTPS image URL").setRequired(false)))
      .addSubcommand((sub) => sub
        .setName("delete")
        .setDescription("Remove a product from the Main Store.")
        .addStringOption((o) => o.setName("name").setDescription("Product name").setRequired(true)))
      .addSubcommand((sub) => sub
        .setName("post")
        .setDescription("Post a product to a channel.")
        .addStringOption((o) => o.setName("name").setDescription("Product name").setRequired(true))
        .addChannelOption((o) => o.setName("channel").setDescription("Channel to post the product in").addChannelTypes(ChannelType.GuildText).setRequired(true))))
    .addSubcommandGroup((group) => group
      .setName("marketplace")
      .setDescription("Manage Marketplace advertisement packages.")
      .addSubcommand((sub) => sub
        .setName("add")
        .setDescription("Create an advertisement package.")
        .addStringOption((o) => o.setName("name").setDescription("Package name").setRequired(true))
        .addIntegerOption((o) => o.setName("price").setDescription("Price in Robux").setMinValue(1).setRequired(true))
        .addStringOption((o) => o.setName("kind").setDescription("Advertisement type").setRequired(true).addChoices(
          {name:"@here Ping Advertisement",value:"here_ad"},
          {name:"@everyone Ping Advertisement",value:"everyone_ad"},
          {name:"@here Ping Giveaway",value:"here_giveaway"},
          {name:"@everyone Ping Giveaway",value:"everyone_giveaway"},
          {name:"Custom Channel",value:"custom_channel"}))
        .addStringOption((o) => o.setName("description").setDescription("Package description").setRequired(false))
        .addIntegerOption((o) => o.setName("duration").setDescription("Duration in minutes").setMinValue(1).setRequired(false)))
      .addSubcommand((sub) => sub
        .setName("delete")
        .setDescription("Deactivate a Marketplace package.")
        .addStringOption((o) => o.setName("name").setDescription("Package name").setRequired(true)))
      .addSubcommand((sub) => sub
        .setName("post")
        .setDescription("Publish Marketplace packages to a channel.")
        .addChannelOption((o) => o.setName("channel").setDescription("Destination channel").addChannelTypes(ChannelType.GuildText).setRequired(true))))
    .addSubcommandGroup((group) => group
      .setName("loyalty")
      .setDescription("Manage customer loyalty points.")
      .addSubcommand((sub) => sub.setName("balance").setDescription("View your loyalty points."))
      .addSubcommand((sub) => sub
        .setName("adjust").setDescription("Add or remove a customer's points.")
        .addUserOption((o) => o.setName("user").setDescription("Customer").setRequired(true))
        .addIntegerOption((o) => o.setName("points").setDescription("Positive to add, negative to remove").setRequired(true))))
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
