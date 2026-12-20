const mongoose = require("mongoose");

const loyaltySchema = new mongoose.Schema({
  guildId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  points: { type: Number, default: 0, min: 0 },
  lifetimeEarned: { type: Number, default: 0, min: 0 },
  lifetimeSpent: { type: Number, default: 0, min: 0 }
}, { timestamps: true });

loyaltySchema.index({ guildId: 1, userId: 1 }, { unique: true });
module.exports = mongoose.models.LoyaltyAccount || mongoose.model("LoyaltyAccount", loyaltySchema);
