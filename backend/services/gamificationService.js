export const BADGE_DEFINITIONS = {
  FIRST_STEP: {
    id: 'first_step',
    title: { en: 'First Step in Seerah', ur: 'سیرت کا پہلا قدم' },
    icon: 'Compass',
  },
  SEVEN_DAY_STREAK: {
    id: 'seven_day_streak',
    title: { en: '7-Day Streak', ur: 'سات دن کا تسلسل' },
    icon: 'Flame',
  },
  CHAPTER_MASTER: {
    id: 'chapter_master',
    title: { en: 'Chapter Master', ur: 'ماہرِ باب' },
    icon: 'Crown',
  },
  SEERAH_SCHOLAR: {
    id: 'seerah_scholar',
    title: { en: 'Seerah Scholar (500+ XP)', ur: 'عالمِ سیرت (۵۰۰+ پوائنٹس)' },
    icon: 'GraduationCap',
  },
  SHARP_MIND: {
    id: 'sharp_mind',
    title: { en: 'Sharp Mind (10 Correct)', ur: 'ذہین طالبِ علم (۱۰ درست جوابات)' },
    icon: 'Sparkles',
  },
};

const toDateKey = (date) => date.toISOString().slice(0, 10);

/**
 * Updates daily streak, XP history, and returns newly unlocked badges.
 */
export const applyQuizGamification = (user, { isCorrect, baseXP, timeRemainingSec = 0, streakInQuiz = 0 }) => {
  const now = new Date();
  const todayKey = toDateKey(now);

  // Update daily streak
  if (!user.lastActivityDate) {
    user.streakDays = 1;
  } else {
    const lastKey = toDateKey(new Date(user.lastActivityDate));
    if (lastKey !== todayKey) {
      const yesterday = new Date(now);
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);
      const yesterdayKey = toDateKey(yesterday);
      user.streakDays = lastKey === yesterdayKey ? user.streakDays + 1 : 1;
    }
  }
  user.lastActivityDate = now;

  let xpEarned = 0;
  let timerBonus = 0;
  let streakMultiplier = 1;

  if (isCorrect) {
    user.correctAnswers += 1;
    timerBonus = Math.min(15, Math.max(0, Math.floor(timeRemainingSec / 2)));
    streakMultiplier = streakInQuiz >= 5 ? 1.5 : streakInQuiz >= 3 ? 1.25 : 1;
    xpEarned = Math.round((baseXP + timerBonus) * streakMultiplier);
    user.totalXP += xpEarned;
    user.weeklyXP += xpEarned;
  } else {
    user.wrongAnswers += 1;
    // Small participation XP for learning
    xpEarned = 2;
    user.totalXP += xpEarned;
    user.weeklyXP += xpEarned;
  }

  // Update xpHistory for today
  let historyEntry = user.xpHistory.find((h) => h.date === todayKey);
  if (!historyEntry) {
    user.xpHistory.push({
      date: todayKey,
      xp: xpEarned,
      correct: isCorrect ? 1 : 0,
      wrong: isCorrect ? 0 : 1,
    });
    if (user.xpHistory.length > 30) {
      user.xpHistory = user.xpHistory.slice(-30);
    }
  } else {
    historyEntry.xp += xpEarned;
    historyEntry.correct += isCorrect ? 1 : 0;
    historyEntry.wrong += isCorrect ? 0 : 1;
  }

  // Check badge unlocks
  const existingBadgeIds = new Set(user.badges.map((b) => b.id));
  const newlyUnlocked = [];

  const grantBadge = (def) => {
    if (!existingBadgeIds.has(def.id)) {
      const badge = { ...def, earnedAt: now };
      user.badges.push(badge);
      existingBadgeIds.add(def.id);
      newlyUnlocked.push(badge);
    }
  };

  if (user.correctAnswers >= 1) grantBadge(BADGE_DEFINITIONS.FIRST_STEP);
  if (user.correctAnswers >= 10) grantBadge(BADGE_DEFINITIONS.SHARP_MIND);
  if (user.streakDays >= 7) grantBadge(BADGE_DEFINITIONS.SEVEN_DAY_STREAK);
  if (user.totalXP >= 500) grantBadge(BADGE_DEFINITIONS.SEERAH_SCHOLAR);

  return {
    xpEarned,
    timerBonus,
    streakMultiplier,
    newlyUnlocked,
  };
};
