const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const BRAND = 0x397fc4;

const definitions = {
  verification: {
    title: "Crystal Designs Verification",
    description: "Securely link your Roblox account to your Discord profile through Crystal Designs’ verification process. Complete the check with our verification provider to receive access to verified-member features.",
    button: ["Start Verification", "verification:start"]
  },
  helpline: {
    title: "Crystal Designs Helpline",
    description: "Our Support Team is here to help with questions, account issues and order enquiries. Open a private support request below and continue the conversation conveniently through your DMs. Your messages are relayed to the support team so you can get assistance without discussing private details in public channels.",
    button: ["Open Helpline", "helpline:start"]
  },
  commissions: {
    title: "Crystal Designs Commissions",
    description: `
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

Our team has completed **{completed} commissions**.`,
    button: ["Start a Commission", "commissions:start"]
  },
  marketplace: {
    title: "Crystal Designs Marketplace",
    description: "Give your community more visibility with Crystal Designs advertising. Explore our available promotion packages, compare what each option includes and submit an order when you’re ready. From server pings to custom-channel promotions, choose the exposure that suits your needs.",
    button: ["Browse Marketplace", "marketplace:browse"]
  },
  store: {
    title: "Crystal Designs Main Store",
    description: "Explore products available from the Crystal Designs team in one place. Each listing provides the product information and price, with its Roblox Gamepass details for purchase. Choose a product to view its details and follow the listed purchase instructions.",
    button: ["Browse Products", "store:browse"]
  },
  customer: {
    title: "Customer Dashboard",
    description: "Your Crystal Designs account at a glance. Check your orders and their progress, keep track of commission activity, review your support history and see your loyalty points. Use your dashboard whenever you need to check on your purchases or customer activity.",
    button: ["Open My Dashboard", "customer:open"]
  },
  reviews: {
    title: "Crystal Designs Reviews",
    description: "Your feedback helps the Crystal Designs community make informed decisions and helps our team improve. Leave an honest review about your experience, the service you received and the final result. Eligible verified reviews also contribute to individual provider ratings.",
    button: ["Leave a Review", "reviews:start"]
  },
  staff: {
    title: "Staff Dashboard",
    description: "A central workspace for Crystal Designs staff. Keep track of your assigned work, completed commissions, customer feedback and personal performance statistics. Use your dashboard to stay organised and monitor your contribution to the team.",
    button: ["Open Staff Dashboard", "staff:open"]
  },
  applications: {
    title: "Join the Crystal Designs Team",
    description: "Want to become part of Crystal Designs? Find out more about joining the team and submit an application for our staff team to review. Tell us about your experience, skills and how you could contribute. Applications are reviewed by the appropriate team members.",
    button: ["Apply Here", "applications:start"]
  },
  giveaways: {
    title: "Crystal Designs Giveaways",
    description: "Take a look at the giveaways currently running across Crystal Designs. Open an active giveaway to check its prize, rules and closing information, then enter using the entry button on the giveaway post. Keep an eye out for new opportunities to take part.",
    button: ["View Giveaways", "giveaways:view"]
  },
  analytics: {
    title: "Crystal Designs Analytics",
    description: "An overview of Crystal Designs’ performance for authorised staff. Review sales activity, Robux revenue, order progress, commission figures and staff statistics to understand what is happening across the service. Access is restricted to team members with the appropriate permissions.",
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
    .setFooter({ text: "CRYSTAL DESIGNS • V3" })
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
