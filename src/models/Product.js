const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  guildId: { type: String, required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, default: "", maxlength: 1500 },
  priceRobux: { type: Number, required: true, min: 1 },
  gamepassId: { type: String, required: true, trim: true },
  imageUrl: { type: String, default: "" },
  category: { type: String, default: "General" },
  sellerId: { type: String, required: true },
  postChannelId: String,
  postMessageId: String,
  active: { type: Boolean, default: true }
}, { timestamps: true });

productSchema.index({ guildId: 1, name: 1 }, { unique: true });

module.exports = mongoose.models.Product || mongoose.model("Product", productSchema);
