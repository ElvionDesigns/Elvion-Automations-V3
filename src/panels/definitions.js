const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const BRAND = 0x397fc4;

const definitions = {
  verification: {
    title: "Elvion Verification",
    description: "Connect and verify your Roblox account using our official verification provider.",
    button: ["Start Verification", "verification:start"]
  },
  helpline: {
    title: "Elvion Helpline",
    description: "Need help? Press the button below to start a private conversation with our Support Team. You will chat with staff through your DMs.",
    button: ["Open Helpline", "helpline:start"]
  },
  commissions: {
    title: "Elvion Commissions",
    description: "
🎨 Graphics Design
R$50–R$300 per design

🚘 Custom Liveries
R$100–R$400 per livery

📸 Photography
R$20 per photo

💬 Discord Assets
R$30-R$250 per asset

🤖 Bot Development
R$250–R$800 depending on requirements

™️ Branding
R$50–R$800+ depending on requirements.

Our team has completed **{completed} commissions**.",
    button: ["Start a Commission", "commissions:start"]
  },
  marketplace: {
    title: "Elvion Marketplace",
    description: "Promote your community with our advertising services. Browse available advertisement packages and submit an order.",
    button: ["Browse Marketplace", "marketplace:browse"]
  },
  store: {
    title: "Elvion Main Store",
    description: "Browse Elvion products and packages. Product listings include their price, details and Roblox Gamepass purchase information.",
    button: ["Browse Products", "store:browse"]
  },
  customer: {
    title: "Customer Dashboard",
    description: "View your order history, commission progress, ticket history, loyalty points and customer information.",
    button: ["Open My Dashboard", "customer:open"]
  },
  reviews: {
    title: "Elvion Reviews",
    description: "Share feedback about your experience with Elvion. Verified order reviews contribute to individual provider ratings.",
    button: ["Leave a Review", "reviews:start"]
  },
  staff: {
    title: "Staff Dashboard",
    description: "Staff members can access their assigned work, completed commissions, ratings and activity statistics.",
    button: ["Open Staff Dashboard", "staff:open"]
  },
  applications: {
    title: "Join the Elvion Team",
    description: "Interested in joining our team? Read the requirements and submit a staff application for review.",
    button: ["Apply Here", "applications:start"]
  },
  giveaways: {
    title: "Elvion Giveaways",
    description: "View active giveaways and enter using the buttons on each giveaway post.",
    button: ["View Giveaways", "giveaways:view"]
  },
  analytics: {
    title: "Elvion Analytics",
    description: "Authorised staff can review sales, Robux revenue, orders, commission performance and staff statistics.",
    button: ["Open Analytics", "analytics:open"]
  }
};

function buildPanel(type, completed = 0) {
  const definition = definitions[type];
  if (!definition) throw new Error(`Unknown panel type: ${type}`);

  const description = definition.description.replace("{completed}", String(completed));
  const embed = new EmbedBuilder()
    .setColor(BRAND)
    .setTitle(definition.title)
    .setDescription(description)
    .setFooter({ text: "ELVION AUTOMATIONS • V3" })
    .setTimestamp();

  const button = new ButtonBuilder()
    .setCustomId(definition.button[1])
    .setLabel(definition.button[0])
    .setStyle(ButtonStyle.Primary);

  return {
    embeds: [embed],
    components: [new ActionRowBuilder().addComponents(button)]
  };
}

module.exports = { definitions, buildPanel };
