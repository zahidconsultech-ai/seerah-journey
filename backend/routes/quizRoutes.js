import express from 'express';
import MCQ from '../models/MCQ.js';
import Chapter from '../models/Chapter.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { applyQuizGamification, BADGE_DEFINITIONS } from '../services/gamificationService.js';

const router = express.Router();

// POST /api/quiz/answer - Evaluate one MCQ answer, award XP, return explanation
router.post('/answer', protect, async (req, res) => {
  try {
    const { mcqId, selectedIndex, timeRemainingSec = 0, streakInQuiz = 0 } = req.body;

    if (mcqId === undefined || selectedIndex === undefined) {
      return res.status(400).json({ message: 'mcqId and selectedIndex are required.' });
    }

    const mcq = await MCQ.findById(mcqId);
    if (!mcq || mcq.status !== 'published') {
      return res.status(404).json({ message: 'Published MCQ not found.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const isCorrect = Number(selectedIndex) === mcq.correctIndex;
    const result = applyQuizGamification(user, {
      isCorrect,
      baseXP: mcq.xpValue || 20,
      timeRemainingSec: Number(timeRemainingSec) || 0,
      streakInQuiz: isCorrect ? Number(streakInQuiz) + 1 : 0,
    });

    // Update chapterProgress
    let chProg = user.chapterProgress.find(
      (cp) => String(cp.chapterId) === String(mcq.chapterId)
    );
    if (!chProg) {
      user.chapterProgress.push({
        chapterId: mcq.chapterId,
        answeredMcqIds: isCorrect ? [mcq._id] : [],
        correctCount: isCorrect ? 1 : 0,
        totalAttempts: 1,
        bestScore: isCorrect ? 100 : 0,
        completed: false,
        lastAttemptAt: new Date(),
      });
    } else {
      chProg.totalAttempts += 1;
      chProg.lastAttemptAt = new Date();
      if (isCorrect) {
        chProg.correctCount += 1;
        const alreadyAnswered = chProg.answeredMcqIds.some(
          (id) => String(id) === String(mcq._id)
        );
        if (!alreadyAnswered) {
          chProg.answeredMcqIds.push(mcq._id);
        }
      }
    }

    await user.save();

    res.json({
      isCorrect,
      correctIndex: mcq.correctIndex,
      explanation: mcq.explanation,
      xpEarned: result.xpEarned,
      timerBonus: result.timerBonus,
      streakMultiplier: result.streakMultiplier,
      newlyUnlockedBadges: result.newlyUnlocked,
      user: user.toSafeObject(),
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to submit quiz answer' });
  }
});

// POST /api/quiz/complete-chapter - Finalize chapter quiz session & unlock Chapter Master badge
router.post('/complete-chapter', protect, async (req, res) => {
  try {
    const { chapterId, scorePercentage } = req.body;
    const chapter = await Chapter.findById(chapterId);
    if (!chapter) return res.status(404).json({ message: 'Chapter not found.' });

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const pct = Math.min(100, Math.max(0, Number(scorePercentage) || 0));
    let chProg = user.chapterProgress.find((cp) => String(cp.chapterId) === String(chapter._id));
    const newlyUnlocked = [];
    let completionBonusXP = 0;

    if (!chProg) {
      chProg = {
        chapterId: chapter._id,
        answeredMcqIds: [],
        correctCount: 0,
        totalAttempts: 1,
        bestScore: pct,
        completed: pct >= 60,
        lastAttemptAt: new Date(),
      };
      user.chapterProgress.push(chProg);
    } else {
      chProg.bestScore = Math.max(chProg.bestScore || 0, pct);
      chProg.lastAttemptAt = new Date();
      if (pct >= 60 && !chProg.completed) {
        chProg.completed = true;
        completionBonusXP = chapter.xpReward || 50;
        user.totalXP += completionBonusXP;
        user.weeklyXP += completionBonusXP;
      } else if (pct >= 60) {
        chProg.completed = true;
      }
    }

    // Check if passed first time even if newly created
    const updatedProg = user.chapterProgress.find(
      (cp) => String(cp.chapterId) === String(chapter._id)
    );
    if (pct >= 60 && updatedProg && !updatedProg.completed) {
      updatedProg.completed = true;
    }

    // Unlock Chapter Master badge on completing a chapter with >= 70%
    if (pct >= 70 && !user.badges.some((b) => b.id === BADGE_DEFINITIONS.CHAPTER_MASTER.id)) {
      const badge = { ...BADGE_DEFINITIONS.CHAPTER_MASTER, earnedAt: new Date() };
      user.badges.push(badge);
      newlyUnlocked.push(badge);
    }

    await user.save();

    res.json({
      completionBonusXP,
      newlyUnlockedBadges: newlyUnlocked,
      user: user.toSafeObject(),
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to complete chapter' });
  }
});

export default router;
