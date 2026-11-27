const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    date: { type: Date, required: true }, // Normalized to UTC midnight
    timeSlot: { type: String, required: true }, // e.g. "04:00 PM - 06:00 PM"
    status: {
      type: String,
      enum: ['not_started', 'active', 'completed', 'cancelled'],
      default: 'not_started',
    },
    startedAt: { type: Date },
    completedAt: { type: Date },
    cancelledAt: { type: Date },
    cancellationReason: { type: String },
    currentAppointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
    },
  },
  { timestamps: true }
);

sessionSchema.index({ doctor: 1, date: 1, timeSlot: 1 }, { unique: true });
sessionSchema.index({ status: 1 });
sessionSchema.index({ date: 1 });

module.exports = mongoose.model('Session', sessionSchema);
