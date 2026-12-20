const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  guildId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  itemType: { type: String, enum: ["product", "marketplace"], required: true },
  itemId: { type: mongoose.Schema.Types.ObjectId, required: true },
  itemName: { type: String, required: true },
  priceRobux: { type: Number, required: true, min: 1 },
  gamepassId: { type: String, required: true },
  status: { type: String, enum: ["pending", "verified", "fulfilled", "cancelled"], default: "pending", index: true },
  verifiedAt: Date,
  fulfilledAt: Date,
  deliveryDetails: String
}, { timestamps: true });

orderSchema.index({ guildId: 1, userId: 1, createdAt: -1 });
module.exports = mongoose.models.Order || mongoose.model("Order", orderSchema);
