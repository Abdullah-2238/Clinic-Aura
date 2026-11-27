const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['patient', 'doctor', 'admin'],
      default: 'patient',
    },
    phone: { type: String },
    specialization: { type: String },
    qualification: { type: String },
    profilePic: { type: String, default: '' },
    availableDays: [
      {
        type: String,
        enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      },
    ],
    // Doctor shift slots (up to 3 ranges, e.g., ["09:00 AM - 12:00 PM", "04:00 PM - 06:00 PM"])
    shiftSlots: {
      type: [String],
      default: ['09:00 AM - 12:00 PM', '04:00 PM - 06:00 PM'],
    },
    // Admin disabled dates for doctor (format: "YYYY-MM-DD")
    disabledDates: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

userSchema.index({ role: 1 });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
