const mongoose = require("mongoose");

const marketplacePackageSchema = new mongoose.Schema({
  guildId: { type: String, required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, default: "", maxlength: 1000 },
  priceRobux: { type: Number, required: true, min: 1 },
  kind: { type: String, enum: ["here_ad", "everyone_ad", "here_giveaway", "everyone_giveaway", "custom_channel"], required: true },
  durationMinutes: { type: Number, default: 60, min: 1 },
  active: { type: Boolean, default: true },
  createdBy: { type: String, required: true }
}, { timestamps: true });

marketplacePackageSchema.index({ guildId: 1, name: 1 }, { unique: true });
module.exports = mongoose.models.MarketplacePackage || mongoose.model("MarketplacePackage", marketplacePackageSchema);
