const mongoose = require("mongoose");

const verificationSchema = new mongoose.Schema({
  guildId: { type: String, required: true, index: true },
  discordId: { type: String, required: true, index: true },
  sessionId: { type: String, required: true, unique: true },
  verificationUrl: { type: String, required: true },
  robloxId: { type: String, default: null },
  status: { type: String, enum: ["pending", "verified", "expired"], default: "pending", index: true },
  expiresAt: { type: Date, required: true },
  verifiedAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.models.Verification || mongoose.model("Verification", verificationSchema);