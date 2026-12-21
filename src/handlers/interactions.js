const {
  PermissionFlagsBits, EmbedBuilder, ChannelType, ActionRowBuilder,
  ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, ModalBuilder,
  TextInputBuilder, TextInputStyle
} = require("discord.js");
const GuildConfig = require("../models/GuildConfig");
const Ticket = require("../models/Ticket");
const StaffStats = require("../models/StaffStats");
const Product = require("../models/Product");
const MarketplacePackage = require("../models/MarketplacePackage");
const LoyaltyAccount = require("../models/LoyaltyAccount");
const Verification = require("../models/Verification");
const { createDockSession, getDockSession } = require("../services/dock");
const { buildPanel, definitions } = require("../panels/definitions");
const { commissionOptions, openTicket, ticketControls } = require("../services/tickets");
const { writeAuditLog } = require("../services/audit");

const roleSettings = new Set(["supportRoleId", "commissionProvidersRoleId", "staffRoleId", "adminRoleId", "verifiedRoleId"]);
const categorySettings = new Set(["helplineCategoryId", "commissionsCategoryId"]);

async function beginPrivateMenu(interaction) {
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("dmflow:helpline").setLabel("Helpline").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("dmflow:commissions").setLabel("Commissions").setStyle(ButtonStyle.Success)
  );
  try {
    await interaction.user.send({
      content: "Welcome to Crystal Designs Support! What can we help you with today? Choose an option below.",
      components: [row]
    });
    return interaction.reply({ content: "I've sent you a private message to get started. Check your Discord DMs!", ephemeral: true });
  } catch {
    return interaction.reply({ content: "I couldn't DM you. Please enable Direct Messages from server members in your privacy settings, then try again.", ephemeral: true });
  }
}

async function createTicketFromDM(interaction, client, type, commissionType, details) {
  const config = await GuildConfig.findOne({ guildId: interaction.guildId || process.env.DISCORD_GUILD_ID });
  const guildId = interaction.guildId || process.env.DISCORD_GUILD_ID;
  if (!guildId) throw new Error("The Crystal Designs server has not been configured. Set DISCORD_GUILD_ID in Railway.");
  const { ticket, channel } = await openTicket({
    client, user: interaction.user, guildId, type, commissionType, details
  });
  await interaction.reply({
    content: `Your ${type === "helpline" ? "Helpline" : "commission"} ticket is open: ${channel.name}. You can now reply to this DM and our team will respond here.`,
    components: []
  });
  return { ticket, channel, config };
}

async function handleInteraction(interaction, client, logger) {
  if (interaction.isChatInputCommand()) {
    if (interaction.commandName === "ping") {
      return interaction.reply({ content: `Pong! WebSocket latency: ${Math.round(client.ws.ping)}ms`, ephemeral: true });
    }

    if (interaction.commandName === "crystal") {
      const subcommand = interaction.options.getSubcommand();
      const groupName = interaction.options.getSubcommandGroup(false);
      if (!(groupName === "loyalty" && subcommand === "balance") &&
          !interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
        return interaction.reply({ content: "You need Manage Server permission to use this command.", ephemeral: true });
      }

      if (groupName === "marketplace") {
        const action = subcommand;
        if (action === "add") {
          const name = interaction.options.getString("name", true).trim();
          const priceRobux = interaction.options.getInteger("price", true);
          const kind = interaction.options.getString("kind", true);
          const description = interaction.options.getString("description") || "";
          const durationMinutes = interaction.options.getInteger("duration") || 60;
          const item = await MarketplacePackage.create({ guildId: interaction.guildId, name, priceRobux, kind, description, durationMinutes, createdBy: interaction.user.id });
          return interaction.reply({ content: `Created Marketplace package **${item.name}** for R${item.priceRobux}.`, ephemeral: true });
        }
        if (action === "delete") {
          const name = interaction.options.getString("name", true);
          const item = await MarketplacePackage.findOneAndUpdate({ guildId: interaction.guildId, name, active: true }, { $set: { active: false } }, { new: true });
          return interaction.reply({ content: item ? `Deactivated **${item.name}**.` : "Active Marketplace package not found.", ephemeral: true });
        }
        if (action === "post") {
          const channel = interaction.options.getChannel("channel", true);
          const packages = await MarketplacePackage.find({ guildId: interaction.guildId, active: true }).sort({ priceRobux: 1 }).limit(25);
          if (!packages.length) return interaction.reply({ content: "There are no active Marketplace packages to post.", ephemeral: true });
          const labels = { here_ad: "@here Ping Advertisement", everyone_ad: "@everyone Ping Advertisement", here_giveaway: "@here Ping Giveaway", everyone_giveaway: "@everyone Ping Giveaway", custom_channel: "Custom Channel" };
          const embed = new EmbedBuilder().setColor(0x397fc4).setTitle("Crystal Designs Marketplace")
            .setDescription("Choose from our server advertising packages. Orders and scheduled publishing will be enabled after purchase verification is connected.")
            .addFields(packages.map((item) => ({ name: `${item.name} • R${item.priceRobux.toLocaleString("en-GB")}`, value: `${labels[item.kind]} • ${item.durationMinutes} minutes\\n${item.description || "Advertisement package"}` })))
            .setFooter({ text: "Crystal Designs Marketplace" }).setTimestamp();
          const message = await channel.send({ embeds: [embed] });
          return interaction.reply({ content: `Published ${packages.length} Marketplace package(s) in ${channel}.`, ephemeral: true });
        }
      }

      if (groupName === "loyalty") {
        if (subcommand === "balance") {
          const account = await LoyaltyAccount.findOne({ guildId: interaction.guildId, userId: interaction.user.id });
          return interaction.reply({ content: `You have **${account?.points || 0}** Crystal Designs loyalty points.`, ephemeral: true });
        }
        if (subcommand === "adjust") {
          const user = interaction.options.getUser("user", true);
          const amount = interaction.options.getInteger("points", true);
          const current = await LoyaltyAccount.findOne({ guildId: interaction.guildId, userId: user.id });
          const next = (current?.points || 0) + amount;
          if (next < 0) return interaction.reply({ content: "That adjustment would make the customer's balance negative.", ephemeral: true });
          const account = await LoyaltyAccount.findOneAndUpdate(
            { guildId: interaction.guildId, userId: user.id },
            { $inc: { points: amount, ...(amount > 0 ? { lifetimeEarned: amount } : { lifetimeSpent: Math.abs(amount) }) } },
            { upsert: true, new: true, setDefaultsOnInsert: true }
          );
          return interaction.reply({ content: `Updated <@!${user.id}>'s balance by ${amount > 0 ? "+" : ""}${amount}. New balance: **${account.points}** points.`, ephemeral: true });
        }
      }

      if (groupName === "product") {
        const action = subcommand;
        if (action === "add") {
          const name = interaction.options.getString("name", true).trim();
          const priceRobux = interaction.options.getInteger("price", true);
          const gamepassId = interaction.options.getString("gamepass_id", true).trim();
          const description = interaction.options.getString("description") || "";
          const imageUrl = interaction.options.getString("image_url") || "";
          const category = interaction.options.getString("category") || "General";
          if (!/^\d{5,20}$/.test(gamepassId)) return interaction.reply({ content: "Please enter a valid numeric Roblox Gamepass ID.", ephemeral: true });
          if (imageUrl && !/^https:\/\//i.test(imageUrl)) return interaction.reply({ content: "Image URL must start with https://.", ephemeral: true });
          const product = await Product.create({ guildId: interaction.guildId, name, priceRobux, gamepassId, description, imageUrl, category, sellerId: interaction.user.id });
          return interaction.reply({ content: `Added **${product.name}** to the Main Store catalogue for **R${product.priceRobux}**. Product ID: \`${product.id}\`.`, ephemeral: true });
        }

        if (action === "edit") {
          const name = interaction.options.getString("name", true);
          const product = await Product.findOne({ guildId: interaction.guildId, name, active: true });
          if (!product) return interaction.reply({ content: "I couldn't find an active product with that name.", ephemeral: true });
          const newName = interaction.options.getString("new_name");
          const price = interaction.options.getInteger("price");
          const gamepassId = interaction.options.getString("gamepass_id");
          const description = interaction.options.getString("description");
          const imageUrl = interaction.options.getString("image_url");
          if (gamepassId && !/^\d{5,20}$/.test(gamepassId)) return interaction.reply({ content: "Please enter a valid numeric Roblox Gamepass ID.", ephemeral: true });
          if (imageUrl && !/^https:\/\/\//i.test(imageUrl)) return interaction.reply({ content: "Image URL must start with https://.", ephemeral: true });
          if (newName !== null) product.name = newName.trim();
          if (price !== null) product.priceRobux = price;
          if (gamepassId !== null) product.gamepassId = gamepassId;
          if (description !== null) product.description = description;
          if (imageUrl !== null) product.imageUrl = imageUrl;
          await product.save();
          return interaction.reply({ content: `Updated **${product.name}** successfully.`, ephemeral: true });
        }

        if (action === "delete") {
          const name = interaction.options.getString("name", true);
          const product = await Product.findOneAndUpdate({ guildId: interaction.guildId, name, active: true }, { $set: { active: false } }, { new: true });
          if (!product) return interaction.reply({ content: "I couldn't find an active product with that name.", ephemeral: true });
          return interaction.reply({ content: `Removed **${product.name}** from the Main Store catalogue.`, ephemeral: true });
        }

        if (action === "post") {
          const name = interaction.options.getString("name", true);
          const channel = interaction.options.getChannel("channel", true);
          const product = await Product.findOne({ guildId: interaction.guildId, name, active: true });
          if (!product) return interaction.reply({ content: "I couldn't find an active product with that name.", ephemeral: true });
          const embed = new EmbedBuilder().setColor(0x397fc4).setTitle(product.name)
            .setDescription(product.description || "Available from the Crystal Designs Main Store.")
            .addFields(
              { name: "Price", value: `R${product.priceRobux.toLocaleString("en-GB")}`, inline: true },
              { name: "Category", value: product.category, inline: true },
              { name: "Seller", value: `<@!${product.sellerId}>`, inline: true }
            ).setFooter({ text: `Crystal Designs Main Store • Product ${product.id}` }).setTimestamp();
          if (product.imageUrl) embed.setImage(product.imageUrl);
          const productButtons = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setLabel("Product Link")
              .setStyle(ButtonStyle.Link)
              .setURL(`https://www.roblox.com/game-pass/${product.gamepassId}`),
            new ButtonBuilder()
              .setCustomId(`product:verify:${product.id}`)
              .setLabel("Buy / Verify Purchase")
              .setStyle(ButtonStyle.Success)
          );
          let postedIn;
          if (channel.type === ChannelType.GuildForum) {
            const thread = await channel.threads.create({
              name: product.name.slice(0, 100),
              message: { embeds: [embed], components: [productButtons] },
              reason: `Crystal Designs Main Store product post: ${product.name}`
            });
            product.postChannelId = channel.id;
            product.postMessageId = thread.id;
            postedIn = thread;
          } else if (channel.type === ChannelType.GuildText) {
            const message = await channel.send({ embeds: [embed], components: [productButtons] });
            product.postChannelId = channel.id;
            product.postMessageId = message.id;
            postedIn = channel;
          } else {
            return interaction.reply({ content: "Please choose a normal text channel or a forum channel.", ephemeral: true });
          }
          await product.save();
          return interaction.reply({ content: `Posted **${product.name}** in ${postedIn}.`, ephemeral: true });
        }
      }

      if (subcommand === "setup") {
        const config = await GuildConfig.findOne({ guildId: interaction.guildId }).lean();
        const panelCount = config?.panels ? Object.keys(config.panels).length : 0;
        const embed = new EmbedBuilder().setColor(0x397fc4).setTitle("Crystal Designs V3 • Server Setup")
          .setDescription("Configure the ticket categories, staff roles and public panels before opening customer workflows.")
          .addFields(
            { name: "Published panels", value: String(panelCount), inline: true },
            { name: "Commission completions", value: String(config?.commissionCompleted ?? 0), inline: true },
            { name: "Configured channels", value: String(Object.values(config?.channels || {}).filter(Boolean).length), inline: true },
            { name: "Configured roles", value: String(Object.values(config?.roles || {}).filter(Boolean).length), inline: true },
            { name: "Ticket setup", value: `Helpline category: ${config?.channels?.helplineCategoryId ? "Configured" : "Missing"}\nCommissions category: ${config?.channels?.commissionsCategoryId ? "Configured" : "Missing"}\nSupport role: ${config?.roles?.supportRoleId ? "Configured" : "Missing"}\nCommission provider role: ${config?.roles?.commissionProvidersRoleId ? "Configured" : "Missing"}` }
          ).setFooter({ text: "Crystal Designs • V3" }).setTimestamp();
        return interaction.reply({ embeds: [embed], ephemeral: true });
      }

      if (subcommand === "configure") {
        const setting = interaction.options.getString("setting", true);
        const roleSetting = roleSettings.has(setting);
        const selected = roleSetting ? interaction.options.getRole("role") : interaction.options.getChannel("channel");
        if (!selected) return interaction.reply({ content: roleSetting ? "Please select a role." : "Please select a channel or category.", ephemeral: true });
        if (!roleSetting && categorySettings.has(setting) && selected.type !== ChannelType.GuildCategory) {
          return interaction.reply({ content: "This setting requires a Discord category.", ephemeral: true });
        }
        if (!roleSetting && !categorySettings.has(setting) && !selected.isTextBased()) {
          return interaction.reply({ content: "This setting requires a text-based channel.", ephemeral: true });
        }
        const group = roleSetting ? "roles" : "channels";
        await GuildConfig.findOneAndUpdate({ guildId: interaction.guildId }, {
          $set: { [`${group}.${setting}`]: selected.id },
          $setOnInsert: { guildId: interaction.guildId }
        }, { upsert: true, new: true });
        return interaction.reply({ content: `Saved **${setting}** as ${selected}.`, ephemeral: true });
      }

      if (subcommand === "panel") {
        const type = interaction.options.getString("type", true);
        const channel = interaction.options.getChannel("channel", true);
        if (!definitions[type] || !channel?.isTextBased()) return interaction.reply({ content: "That panel type or channel is not supported.", ephemeral: true });
        await interaction.deferReply({ ephemeral: true });
        const config = await GuildConfig.findOneAndUpdate({ guildId: interaction.guildId }, {
          $setOnInsert: { guildId: interaction.guildId }
        }, { upsert: true, new: true });
        const message = await channel.send(buildPanel(type, config.commissionCompleted || 0));
        config.panels.set(type, { channelId: channel.id, messageId: message.id, publishedAt: new Date() });
        await config.save();
        return interaction.editReply(`Published the **${type}** panel in ${channel}.`);
      }
    }
  }

  if (interaction.isButton()) {
    if (interaction.customId.startsWith("product:verify:")) {
      const productId = interaction.customId.split(":")[2];
      const product = await Product.findOne({ _id: productId, guildId: interaction.guildId, active: true });
      if (!product) {
        return interaction.reply({ content: "This product is no longer available.", ephemeral: true });
      }
      return interaction.reply({
        content: `Your purchase check for **${product.name}** has been requested. Automated Roblox purchase verification is not connected yet, so I cannot confirm ownership or deliver the product at this stage. Please don't send payment details or claim a purchase has been verified.`,
        ephemeral: true
      });
    }

    if (interaction.customId === "verification:start") {
      await interaction.deferReply({ ephemeral: true });
      try {
        if (!interaction.guildId) return interaction.editReply("Start verification inside the Crystal Designs server.");
        const config = await GuildConfig.findOne({ guildId: interaction.guildId });
        if (!config?.roles?.verifiedRoleId) return interaction.editReply("An administrator must configure the Verified Member Role first.");
        const existing = await Verification.findOne({ guildId: interaction.guildId, discordId: interaction.user.id, status: "pending", expiresAt: { $gt: new Date() } });
        let record = existing;
        if (!record) {
          const session = await createDockSession({ pid: process.env.DOCK_PID, clientId: interaction.user.id, guildId: interaction.guildId });
          record = await Verification.create({ guildId: interaction.guildId, discordId: interaction.user.id, sessionId: session.sid, verificationUrl: session.verificationUrl, expiresAt: new Date(Date.now() + 900000) });
        }
        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setLabel("Open Dock Verification").setStyle(ButtonStyle.Link).setURL(record.verificationUrl),
          new ButtonBuilder().setCustomId("verification:check:" + record.id).setLabel("I've verified").setStyle(ButtonStyle.Success)
        );
        return interaction.editReply({ content: "Complete verification on Dock, then return and press **I've verified**.", components: [row] });
      } catch (error) {
        logger.error({ err: error }, "Dock verification session creation failed");
        return interaction.editReply("Couldn't start Dock verification: " + error.message);
      }
    }
    if (interaction.customId.startsWith("verification:check:")) {
      await interaction.deferReply({ ephemeral: true });
      try {
        const record = await Verification.findById(interaction.customId.split(":")[2]);
        if (!record || record.discordId !== interaction.user.id || record.guildId !== interaction.guildId) return interaction.editReply("That verification session doesn't belong to you.");
        if (record.status === "verified") return interaction.editReply("You're already verified!");
        if (record.expiresAt <= new Date()) { record.status = "expired"; await record.save(); return interaction.editReply("Your Dock link expired. Start verification again."); }
        const result = await getDockSession(record.sessionId);
        const state = String(result.status || result.state || result.verificationStatus || "").toLowerCase();
        const done = ["verified", "complete", "completed", "success", "successful"].includes(state) || result.verified === true || result.isVerified === true;
        if (!done) return interaction.editReply("Dock hasn't confirmed completion yet. Finish the Dock page and try again.");
        const member = await interaction.guild.members.fetch(interaction.user.id);
        const cfg = await GuildConfig.findOne({ guildId: interaction.guildId });
        if (!cfg?.roles?.verifiedRoleId) return interaction.editReply("The Verified Member Role isn't configured.");
        await member.roles.add(cfg.roles.verifiedRoleId, "Dock API verification completed");
        record.status = "verified";
        record.robloxId = result.robloxId || result.robloxUserId || result.user?.id || null;
        record.verifiedAt = new Date();
        await record.save();
        await writeAuditLog(client, interaction.guildId, "Member verified with Dock", interaction.user.id, { "Roblox ID": record.robloxId || "Not returned by Dock" });
        return interaction.editReply("Verification successful! Your Verified Member role has been added.");
      } catch (error) {
        logger.error({ err: error }, "Dock verification status check failed");
        return interaction.editReply("Couldn't check Dock verification: " + error.message);
      }
    }
    if (interaction.customId === "helpline:start" || interaction.customId === "commissions:start") {
      return beginPrivateMenu(interaction);
    }

    if (interaction.customId === "dmflow:helpline") {
      try { await createTicketFromDM(interaction, client, "helpline"); }
      catch (error) { await interaction.followUp({ content: error.message, ephemeral: true }); }
      return;
    }

    if (interaction.customId === "dmflow:commissions") {
      const menu = new StringSelectMenuBuilder().setCustomId("dmflow:commission_type")
        .setPlaceholder("Choose your commission type").setMinValues(1).setMaxValues(1)
        .addOptions(commissionOptions);
      return interaction.reply({ content: "What would you like to commission?", components: [new ActionRowBuilder().addComponents(menu)] });
    }

    if (interaction.customId.startsWith("ticket:claim:")) {
      const ticketId = interaction.customId.split(":")[2];
      const ticket = await Ticket.findById(ticketId);
      if (!ticket || ticket.status === "closed" || ticket.status === "awaiting_rating") {
        return interaction.reply({ content: "This ticket is no longer available to claim.", ephemeral: true });
      }
      const config = await GuildConfig.findOne({ guildId: ticket.guildId });
      const member = interaction.member;
      const roleId = ticket.type === "helpline" ? config?.roles?.supportRoleId : config?.roles?.commissionProvidersRoleId;
      const authorised = interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels) ||
        (roleId && member?.roles?.cache?.has(roleId));
      if (!authorised) return interaction.reply({ content: "You do not have permission to claim this ticket.", ephemeral: true });
      if (ticket.claimedBy) return interaction.reply({ content: `This ticket has already been claimed by <@!${ticket.claimedBy}>.`, ephemeral: true });
      ticket.claimedBy = interaction.user.id;
      ticket.status = "claimed";
      await ticket.save();
      await writeAuditLog(client, ticket.guildId, "Ticket claimed", interaction.user.id, { ticketId: ticket.id, channel: interaction.channel?.name || ticket.channelId });
      await interaction.message.edit({ components: [ticketControls(ticket.id, true)] });
      await interaction.reply({ content: `You claimed this ticket. The customer will be notified.`, ephemeral: true });
      const customer = await client.users.fetch(ticket.userId).catch(() => null);
      if (customer) await customer.send(`Your Crystal Designs ticket has been claimed by ${interaction.user.tag}. They will reply here shortly.`).catch(() => {});
      return;
    }

    if (interaction.customId.startsWith("ticket:close:")) {
      const ticketId = interaction.customId.split(":")[2];
      const ticket = await Ticket.findById(ticketId);
      if (!ticket || ticket.status === "closed" || ticket.status === "awaiting_rating") {
        return interaction.reply({ content: "This ticket is already closing or closed.", ephemeral: true });
      }
      const config = await GuildConfig.findOne({ guildId: ticket.guildId });
      const roleId = ticket.type === "helpline" ? config?.roles?.supportRoleId : config?.roles?.commissionProvidersRoleId;
      const authorised = interaction.user.id === ticket.userId ||
        interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels) ||
        (roleId && interaction.member?.roles?.cache?.has(roleId));
      if (!authorised) return interaction.reply({ content: "Only the customer or authorised staff can close this ticket.", ephemeral: true });
      ticket.status = "awaiting_rating";
      await ticket.save();
      await writeAuditLog(client, ticket.guildId, "Ticket closed for rating", interaction.user.id, { ticketId: ticket.id, customerId: ticket.userId });
      const stars = new ActionRowBuilder().addComponents(
        ...[1,2,3,4,5].map((n) => new ButtonBuilder().setCustomId(`ticket:rate:${ticket.id}:${n}`).setLabel("★".repeat(n)).setStyle(n < 3 ? ButtonStyle.Secondary : ButtonStyle.Primary))
      );
      const customer = await client.users.fetch(ticket.userId).catch(() => null);
      if (customer) await customer.send({
        content: `Your Crystal Designs ${ticket.type === "helpline" ? "Helpline" : "commission"} ticket is ready to close. Please rate your experience from 1 to 5 stars. Your rating helps us improve.`,
        components: [stars]
      }).catch(() => {});
      await interaction.reply({ content: "The customer has been asked to rate this ticket. It will close automatically once they submit a rating.", ephemeral: true });
      await interaction.message.edit({ components: [] }).catch(() => {});
      return;
    }

    if (interaction.customId.startsWith("ticket:rate:")) {
      const [, , ticketId, rawRating] = interaction.customId.split(":");
      const rating = Number(rawRating);
      const ticket = await Ticket.findById(ticketId);
      if (!ticket || ticket.userId !== interaction.user.id || ticket.status !== "awaiting_rating") {
        return interaction.reply({ content: "This rating request is no longer active.", ephemeral: true });
      }
      ticket.rating = rating;
      ticket.status = "closed";
      ticket.closedAt = new Date();
      await ticket.save();
      await writeAuditLog(client, ticket.guildId, "Ticket rated and completed", interaction.user.id, { ticketId: ticket.id, rating: `${rating}/5`, staffId: ticket.claimedBy || "Unclaimed" });

      if (ticket.claimedBy) {
        const stats = await StaffStats.findOneAndUpdate(
          { guildId: ticket.guildId, staffId: ticket.claimedBy },
          { $inc: { completedTickets: 1, ratingCount: 1, ratingTotal: rating } },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
        stats.averageRating = stats.ratingTotal / stats.ratingCount;
        await stats.save();
      }

      const config = await GuildConfig.findOne({ guildId: ticket.guildId });
      const reviewChannelId = config?.channels?.reviewsChannelId;
      if (reviewChannelId) {
        const reviewChannel = await client.channels.fetch(reviewChannelId).catch(() => null);
        if (reviewChannel) {
          const review = new EmbedBuilder().setColor(0x397fc4).setTitle("New Customer Rating")
            .addFields(
              { name: "Customer", value: `<@!${ticket.userId}>`, inline: true },
              { name: "Ticket type", value: ticket.type === "helpline" ? "Helpline" : ticket.commissionType || "Commission", inline: true },
              { name: "Rating", value: `${"⭐".repeat(rating)} (${rating}/5)`, inline: true },
              { name: "Provider", value: ticket.claimedBy ? `<@!${ticket.claimedBy}>` : "Unclaimed / Team", inline: true }
            ).setFooter({ text: `Ticket ${ticket.id}` }).setTimestamp();
          await reviewChannel.send({ embeds: [review] });
        }
      }

      if (ticket.type === "commission") {
        const updatedConfig = await GuildConfig.findOneAndUpdate(
          { guildId: ticket.guildId },
          { $inc: { commissionCompleted: 1 } },
          { new: true }
        );
        const commissionPanel = updatedConfig?.panels?.get("commissions");
        if (commissionPanel?.channelId && commissionPanel?.messageId) {
          const panelChannel = await client.channels.fetch(commissionPanel.channelId).catch(() => null);
          const panelMessage = panelChannel
            ? await panelChannel.messages.fetch(commissionPanel.messageId).catch(() => null)
            : null;
          if (panelMessage) await panelMessage.edit(buildPanel("commissions", updatedConfig.commissionCompleted));
        }
      }
      await interaction.update({ content: `Thank you for rating Crystal Designs ${rating}/5. Your ticket is now closed.`, components: [] });
      const channel = await client.channels.fetch(ticket.channelId).catch(() => null);
      if (channel) {
        await channel.send(`Ticket closed after customer rating: ${rating}/5. This channel will now be deleted.`);
        await channel.delete("Ticket completed and customer rating received").catch((error) => logger.warn({ err: error }, "Could not delete completed ticket channel"));
      }
      return;
    }

    if (interaction.customId === "marketplace:browse") {
      const packages = await MarketplacePackage.find({ guildId: interaction.guildId, active: true }).sort({ priceRobux: 1 }).limit(10);
      if (!packages.length) return interaction.reply({ content: "There are no Marketplace packages available right now.", ephemeral: true });
      const labels = { here_ad: "@here Ping Advertisement", everyone_ad: "@everyone Ping Advertisement", here_giveaway: "@here Ping Giveaway", everyone_giveaway: "@everyone Ping Giveaway", custom_channel: "Custom Channel" };
      const embed = new EmbedBuilder().setColor(0x397fc4).setTitle("Crystal Designs Marketplace")
        .setDescription("Available advertising packages. Checkout and scheduled publishing are not active yet.")
        .addFields(packages.map((item) => ({ name: `${item.name} • R${item.priceRobux.toLocaleString("en-GB")}`, value: `${labels[item.kind]} • ${item.durationMinutes} minutes\\n${item.description || "Advertisement package"}` })))
        .setTimestamp();
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (interaction.customId === "store:browse") {
      const products = await Product.find({ guildId: interaction.guildId, active: true }).sort({ createdAt: -1 }).limit(10);
      if (!products.length) return interaction.reply({ content: "The Main Store catalogue is empty at the moment. Please check back soon.", ephemeral: true });
      const embed = new EmbedBuilder().setColor(0x397fc4).setTitle("Crystal Designs Main Store")
        .setDescription("Browse our available products below. Purchases currently open the linked Roblox Gamepass; automatic purchase verification and delivery are still being integrated.")
        .addFields(products.map((product) => ({
          name: `${product.name} • R${product.priceRobux.toLocaleString("en-GB")}`,
          value: `${product.description ? product.description.slice(0, 500) + "\\n" : ""}[View Gamepass](https://www.roblox.com/game-pass/${product.gamepassId}) • ${product.category}`
        })))
        .setFooter({ text: `Showing ${products.length} product(s) • Crystal Designs Main Store` })
        .setTimestamp();
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    const notices = {
      "verification:start": "Dock verification will be enabled once the Dock API credentials and verified callback flow are configured.",
 
      "store:browse": "The product catalogue and Roblox purchase verification are not enabled yet.",
      "customer:open": "Your customer dashboard is being built.",
      "reviews:start": "Reviews will become available after a verified order or support case is completed.",
      "staff:open": "The staff dashboard is not enabled yet.",
      "applications:start": "Staff applications are not enabled yet.",
      "giveaways:view": "Giveaway management is not enabled yet.",
      "analytics:open": "Analytics will be available to authorised staff once order data is connected."
    };
    if (notices[interaction.customId]) return interaction.reply({ content: notices[interaction.customId], ephemeral: true });
  }

  if (interaction.isStringSelectMenu() && interaction.customId === "dmflow:commission_type") {
    const commissionType = interaction.values[0];
    const modal = new ModalBuilder().setCustomId(`dmflow:commission_details:${Buffer.from(commissionType).toString("base64url")}`)
      .setTitle("Commission Request Details");
    const details = new TextInputBuilder().setCustomId("details").setLabel("Describe what you need")
      .setStyle(TextInputStyle.Paragraph).setPlaceholder("Include references, requirements, deadlines and any useful details.")
      .setRequired(true).setMaxLength(1500);
    modal.addComponents(new ActionRowBuilder().addComponents(details));
    return interaction.showModal(modal);
  }

  if (interaction.isModalSubmit() && interaction.customId.startsWith("dmflow:commission_details:")) {
    const encoded = interaction.customId.split(":")[2];
    const commissionType = Buffer.from(encoded, "base64url").toString("utf8");
    if (!commissionOptions.some((option) => option.value === commissionType)) {
      return interaction.reply({ content: "That commission type is not valid. Please start again from the Commissions panel.", ephemeral: true });
    }
    await interaction.deferReply({ ephemeral: true });
    try {
      const { channel } = await openTicket({
        client, user: interaction.user,
        guildId: process.env.DISCORD_GUILD_ID,
        type: "commission",
        commissionType,
        details: interaction.fields.getTextInputValue("details")
      });
      return interaction.editReply(`Your commission request has been submitted. Your private order channel is ${channel.name}. Reply to this DM to contact the team.`);
    } catch (error) {
      return interaction.editReply(`I couldn't open your commission ticket: ${error.message}`);
    }
  }
}

module.exports = { handleInteraction };
