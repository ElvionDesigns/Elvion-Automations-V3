const {
  ChannelType, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder,
  ButtonBuilder, ButtonStyle
} = require("discord.js");
const Ticket = require("../models/Ticket");
const GuildConfig = require("../models/GuildConfig");
const { writeAuditLog } = require("./audit");

const BLUE = 0x397fc4;
const commissionOptions = [
  { label: "ERLC Liveries", value: "ERLC Liveries" },
  { label: "Aircraft Liveries", value: "Aircraft Liveries" },
  { label: "Graphics", value: "Graphics" },
  { label: "Discord Assets", value: "Discord Assets" },
  { label: "Branding", value: "Branding" }
];

function ticketControls(ticketId, claimed = false) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`ticket:claim:${ticketId}`).setLabel(claimed ? "Claimed" : "Claim").setStyle(ButtonStyle.Success).setDisabled(claimed),
    new ButtonBuilder().setCustomId(`ticket:close:${ticketId}`).setLabel("Close").setStyle(ButtonStyle.Danger)
  );
}

async function openTicket({ client, user, guildId, type, commissionType, details }) {
  const config = await GuildConfig.findOne({ guildId });
  if (!config) throw new Error("This server has not configured its ticket categories yet.");

  const categoryId = type === "helpline"
    ? config.channels?.helplineCategoryId
    : config.channels?.commissionsCategoryId;
  if (!categoryId) throw new Error(`The ${type} category has not been configured. Ask a server administrator to run /crystal configure.`);

  const guild = await client.guilds.fetch(guildId);
  const member = await guild.members.fetch(user.id).catch(() => null);
  if (!member) throw new Error("You must be a member of the Crystal Designs server to open a ticket.");

  const category = await guild.channels.fetch(categoryId).catch(() => null);
  if (!category || category.type !== ChannelType.GuildCategory) throw new Error("The configured ticket category no longer exists.");

  const existing = await Ticket.findOne({
    guildId, userId: user.id, status: { $in: ["open", "claimed", "awaiting_rating"] }
  });
  if (existing) {
    const existingChannel = await guild.channels.fetch(existing.channelId).catch(() => null);
    if (existingChannel) throw new Error(`You already have an active ticket: ${existingChannel}`);
    await Ticket.deleteOne({ _id: existing._id });
  }

  const safeName = user.username.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12) || "customer";
  const channel = await guild.channels.create({
    name: `${type}-${safeName}`.slice(0, 90),
    type: ChannelType.GuildText,
    parent: category.id,
    topic: `Crystal Designs ${type} ticket • Customer ID: ${user.id}`,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
      { id: user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.EmbedLinks] },
      { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.AttachFiles] }
    ]
  });

  const staffRoleId = type === "helpline"
    ? config.roles?.supportRoleId
    : config.roles?.commissionProvidersRoleId;
  if (staffRoleId) {
    await channel.permissionOverwrites.create(staffRoleId, {
      ViewChannel: true, SendMessages: true, ReadMessageHistory: true,
      AttachFiles: true, EmbedLinks: true
    });
  }

  const ticket = await Ticket.create({
    guildId, userId: user.id, channelId: channel.id, type,
    commissionType, requestDetails: details
  });

  const embed = new EmbedBuilder()
    .setColor(BLUE)
    .setTitle(type === "helpline" ? "New Helpline Request" : "New Commission Order")
    .setDescription(type === "helpline"
      ? "A customer has opened a private support conversation. Reply in this channel and your messages will be delivered to their Discord DMs."
      : "A new commission request has been submitted. Coordinate with the customer here; messages will be relayed to their DMs.")
    .addFields(
      { name: "Customer", value: `<@!${user.id}> (${user.tag})`, inline: true },
      { name: "Request type", value: type === "helpline" ? "Helpline" : commissionType, inline: true },
      ...(details ? [{ name: "Order details", value: details.slice(0, 1024) }] : [])
    )
    .setFooter({ text: `Ticket ID: ${ticket.id}` })
    .setTimestamp();

  const rolePing = staffRoleId ? `<@&${staffRoleId}>\n` : "";
  await channel.send({ content: rolePing, embeds: [embed], components: [ticketControls(ticket.id)] });
  await writeAuditLog(client, guildId, "Ticket opened", user.id, { type, commission: commissionType || "Helpline", ticketId: ticket.id, channel: channel.name });
  await user.send({
    embeds: [new EmbedBuilder().setColor(BLUE)
      .setTitle(type === "helpline" ? "Your Helpline is open" : "Your commission request is open")
      .setDescription(`Your private conversation has been created in Crystal Designs. Reply to this DM to speak with our team. Your ticket reference is ${ticket.id}.`)
      .setTimestamp()]
  });

  return { ticket, channel };
}

async function relayDmMessage(message, logger) {
  if (message.author.bot || message.guild || !message.content && message.attachments.size === 0) return;
  const ticket = await Ticket.findOne({
    userId: message.author.id,
    status: { $in: ["open", "claimed"] }
  }).sort({ createdAt: -1 });
  if (!ticket) return;

  const channel = await message.client.channels.fetch(ticket.channelId).catch(() => null);
  if (!channel) return;

  const embed = new EmbedBuilder()
    .setColor(BLUE)
    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL() })
    .setDescription(message.content?.slice(0, 4000) || "Attachment sent.")
    .setFooter({ text: ticket.type === "helpline" ? "Customer • DM relay" : "Commission customer • DM relay" })
    .setTimestamp();
  const files = [...message.attachments.values()].map((a) => a.url);
  await channel.send({ embeds: [embed], files }).catch((error) => logger.warn({ err: error }, "Could not relay customer DM"));
}

async function relayStaffMessage(message, logger) {
  if (message.author.bot || !message.guild || message.channel.isDMBased()) return;
  const ticket = await Ticket.findOne({
    channelId: message.channelId,
    status: { $in: ["open", "claimed"] }
  });
  if (!ticket) return;

  const user = await message.client.users.fetch(ticket.userId).catch(() => null);
  if (!user) return;
  const embed = new EmbedBuilder()
    .setColor(BLUE)
    .setAuthor({ name: message.member?.displayName || message.author.tag, iconURL: message.author.displayAvatarURL() })
    .setDescription(message.content?.slice(0, 4000) || "Our team sent an attachment.")
    .setFooter({ text: "Crystal Designs Team • Reply directly to this DM" })
    .setTimestamp();
  const files = [...message.attachments.values()].map((a) => a.url);
  await user.send({ embeds: [embed], files }).catch((error) => logger.warn({ err: error, userId: ticket.userId }, "Could not deliver staff DM relay"));
}

module.exports = { commissionOptions, openTicket, relayDmMessage, relayStaffMessage, ticketControls };
