import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const bilingualSchema = new mongoose.Schema(
  {
    en: { type: String, required: true, trim: true },
    ur: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const badgeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: bilingualSchema, required: true },
    icon: { type: String, default: 'Award' },
    earnedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const chapterProgressSchema = new mongoose.Schema(
  {
    chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', required: true },
    answeredMcqIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'MCQ' }],
    correctCount: { type: Number, default: 0 },
    totalAttempts: { type: Number, default: 0 },
    bestScore: { type: Number, default: 0 },
    completed: { type: Boolean, default: false },
    lastAttemptAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const xpHistorySchema = new mongoose.Schema(
  {
    date: { type: String, required: true }, // YYYY-MM-DD
    xp: { type: Number, default: 0 },
    correct: { type: Number, default: 0 },
    wrong: { type: Number, default: 0 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phoneNumber: { type: String, required: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    ageGroup: { type: String, enum: ['10-12', '13-15', '16-18'], required: true },
    city: { type: String, required: true, trim: true },
    schoolOrMadrasa: { type: String, default: '', trim: true },
    preferredLanguage: { type: String, enum: ['ur', 'en'], default: 'en' },
    // Strictly allow only the two custom Islamic-themed avatars
    avatar: { type: String, enum: ['boy', 'girl'], required: true, default: 'boy' },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    totalXP: { type: Number, default: 0 },
    weeklyXP: { type: Number, default: 0 },
    correctAnswers: { type: Number, default: 0 },
    wrongAnswers: { type: Number, default: 0 },
    streakDays: { type: Number, default: 0 },
    lastActivityDate: { type: Date, default: null },
    badges: { type: [badgeSchema], default: [] },
    chapterProgress: { type: [chapterProgressSchema], default: [] },
    xpHistory: { type: [xpHistorySchema], default: [] },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.toSafeObject = function () {
  const total = this.correctAnswers + this.wrongAnswers;
  const accuracy = total > 0 ? Math.round((this.correctAnswers / total) * 100) : 0;
  return {
    _id: this._id,
    fullName: this.fullName,
    username: this.username,
    phoneNumber: this.phoneNumber,
    ageGroup: this.ageGroup,
    city: this.city,
    schoolOrMadrasa: this.schoolOrMadrasa,
    preferredLanguage: this.preferredLanguage,
    avatar: this.avatar,
    role: this.role,
    totalXP: this.totalXP,
    weeklyXP: this.weeklyXP,
    correctAnswers: this.correctAnswers,
    wrongAnswers: this.wrongAnswers,
    accuracy,
    streakDays: this.streakDays,
    lastActivityDate: this.lastActivityDate,
    badges: this.badges,
    chapterProgress: this.chapterProgress,
    xpHistory: this.xpHistory,
    createdAt: this.createdAt,
  };
};

export default mongoose.model('User', userSchema);
