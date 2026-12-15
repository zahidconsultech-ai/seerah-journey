import mongoose from 'mongoose';

const weeklyWinnerSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    fullName: { type: String, required: true },
    username: { type: String, required: true },
    city: { type: String, required: true },
    ageGroup: { type: String, enum: ['10-12', '13-15', '16-18'], required: true },
    avatar: { type: String, enum: ['boy', 'girl'], required: true },
    weeklyXP: { type: Number, required: true },
    accuracy: { type: Number, default: 0 },
    weekLabel: { type: String, required: true },
    announcedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isActiveBanner: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('WeeklyWinner', weeklyWinnerSchema);
