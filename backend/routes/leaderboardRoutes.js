import express from 'express';
import User from '../models/User.js';
import WeeklyWinner from '../models/WeeklyWinner.js';

const router = express.Router();

// GET /api/leaderboard?ageGroup=all|10-12|13-15|16-18
router.get('/', async (req, res) => {
  try {
    const { ageGroup } = req.query;
    const filter = { role: 'user' };
    if (ageGroup && ['10-12', '13-15', '16-18'].includes(ageGroup)) {
      filter.ageGroup = ageGroup;
    }

    const leaders = await User.find(filter)
      .select('fullName username city ageGroup avatar totalXP weeklyXP correctAnswers wrongAnswers streakDays')
      .sort({ weeklyXP: -1, totalXP: -1 })
      .limit(20)
      .lean();

    const formatted = leaders.map((u, idx) => {
      const total = (u.correctAnswers || 0) + (u.wrongAnswers || 0);
      return {
        ...u,
        rank: idx + 1,
        accuracy: total > 0 ? Math.round((u.correctAnswers / total) * 100) : 0,
      };
    });

    const activeWinner = await WeeklyWinner.findOne({ isActiveBanner: true })
      .sort({ createdAt: -1 })
      .lean();

    const pastWinners = await WeeklyWinner.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    res.json({
      leaders: formatted,
      activeWinner,
      pastWinners,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch leaderboard' });
  }
});

// GET /api/leaderboard/winner-banner
router.get('/winner-banner', async (_req, res) => {
  try {
    const activeWinner = await WeeklyWinner.findOne({ isActiveBanner: true })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ activeWinner });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch winner banner' });
  }
});

export default router;
