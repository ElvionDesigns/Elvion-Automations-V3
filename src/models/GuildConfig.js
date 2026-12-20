const mongoose = require("mongoose");

const guildConfigSchema = new mongoose.Schema({
  guildId: { type: String, required: true, unique: true, index: true },
  channels: {
    helplineCategoryId: String,
    commissionsCategoryId: String,
    reviewsChannelId: String,
    logsChannelId: String,
    applicationsChannelId: String,
    marketplaceChannelId: String,
    storeChannelId: String
  },
  roles: {
    supportRoleId: String,
    commissionProvidersRoleId: String,
    staffRoleId: String,
    adminRoleId: String,
    verifiedRoleId: String
  },
  panels: {
    type: Map,
    of: new mongoose.Schema({
      channelId: String,
      messageId: String,
      publishedAt: Date
    }, { _id: false }),
    default: {}
  },
  commissionCompleted: { type: Number, default: 0, min: 0 }
}, { timestamps: true });

module.exports = mongoose.models.GuildConfig || mongoose.model("GuildConfig", guildConfigSchema);
