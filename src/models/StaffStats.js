const mongoose = require("mongoose");

const staffStatsSchema = new mongoose.Schema({
  guildId: { type: String, required: true, index: true },
  staffId: { type: String, required: true, index: true },
  completedTickets: { type: Number, default: 0, min: 0 },
  ratingCount: { type: Number, default: 0, min: 0 },
  ratingTotal: { type: Number, default: 0, min: 0 },
  averageRating: { type: Number, default: 0, min: 0, max: 5 }
}, { timestamps: true });

staffStatsSchema.index({ guildId: 1, staffId: 1 }, { unique: true });

module.exports = mongoose.models.StaffStats || mongoose.model("StaffStats", staffStatsSchema);
