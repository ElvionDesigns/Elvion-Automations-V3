const mongoose = require("mongoose");

const ticketSchema = new mongoose.Schema({
  guildId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  channelId: { type: String, required: true, unique: true },
  type: { type: String, enum: ["helpline", "commission"], required: true },
  commissionType: String,
  requestDetails: String,
  status: { type: String, enum: ["open", "claimed", "awaiting_rating", "closed"], default: "open", index: true },
  claimedBy: String,
  rating: { type: Number, min: 1, max: 5 },
  feedback: String,
  closedAt: Date
}, { timestamps: true });

module.exports = mongoose.models.Ticket || mongoose.model("Ticket", ticketSchema);
