import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useProgressStore } from '../../data/stores/progressStore';

/**
 * Daily login reward popup — shown once per day on the adventure map.
 * Drives daily adherence (a KEY therapeutic success factor).
 *
 * The 7-day cycle gradually increases rewards to maximize
 * "come back tomorrow" motivation.
 */
export default function DailyReward() {
  const { progress, claimDailyReward } = useProgressStore();
  const [show, setShow] = useState(false);
  const [claimed, setClaimed] = useState<{ coins: number } | null>(null);

  useEffect(() => {
    if (!progress) return;
    const today = new Date().toISOString().slice(0, 10);
    // Show popup if not claimed today
    if (progress.dailyReward.lastClaimedDate !== today) {
      setShow(true);
    }
  }, [progress?.profileId]);

  const handleClaim = async () => {
    const result = await claimDailyReward();
    if (result) {
      setClaimed(result);
    }
  };

  const handleClose = () => {
    setShow(false);
    setClaimed(null);
  };

  if (!progress || !show) return null;

  // Daily cycle: day 0-6, matches progressStore DAILY_REWARD_COINS
  const currentDay = progress.dailyReward.currentDay % 7;
  const rewards = [10, 10, 15, 15, 20, 20, 50];

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50"
        >
          <motion.div
            initial={{ scale: 0.8, y: 30 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.8, y: 30 }}
            className="bg-gradient-to-br from-yellow-400 via-orange-500 to-pink-500 rounded-3xl p-8 max-w-md w-full shadow-2xl"
          >
            <div className="text-center mb-6">
              <motion.div
                animate={{ rotate: [0, -10, 10, -10, 0] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="text-7xl mb-2"
              >
                {claimed ? '🎁' : '🎁'}
              </motion.div>
              <h2 className="text-white font-bold text-2xl">
                {claimed ? 'Bravo !' : 'Cadeau du jour !'}
              </h2>
              <p className="text-white/90 text-sm mt-1">
                {claimed
                  ? `Tu as gagné ${claimed.coins} pièces 🪙`
                  : 'Récupère ta récompense quotidienne'}
              </p>
            </div>

            {/* 7-day calendar grid */}
            <div className="grid grid-cols-7 gap-2 mb-6">
              {rewards.map((coins, i) => {
                const isPast = i < currentDay;
                const isToday = i === currentDay && !claimed;
                const isClaimed = i === currentDay && claimed !== null;
                const isFuture = i > currentDay;

                return (
                  <motion.div
                    key={i}
                    animate={isClaimed ? { scale: [1, 1.3, 1] } : {}}
                    transition={{ duration: 0.5 }}
                    className={`
                      aspect-square rounded-xl flex flex-col items-center justify-center
                      border-2 text-xs font-bold
                      ${isPast || isClaimed ? 'bg-green-400 border-green-300 text-white' : ''}
                      ${isToday ? 'bg-white border-yellow-200 text-orange-600 ring-4 ring-white/50' : ''}
                      ${isFuture ? 'bg-white/10 border-white/20 text-white/60' : ''}
                    `}
                  >
                    {isPast || isClaimed ? '✓' : `${coins}`}
                    {!isPast && !isClaimed && <span className="text-[10px]">🪙</span>}
                  </motion.div>
                );
              })}
            </div>

            {!claimed ? (
              <button
                onClick={handleClaim}
                className="w-full py-4 bg-white text-orange-600 rounded-2xl font-bold text-lg hover:scale-105 transition"
              >
                Récupérer {rewards[currentDay]} 🪙
              </button>
            ) : (
              <button
                onClick={handleClose}
                className="w-full py-4 bg-white text-orange-600 rounded-2xl font-bold text-lg hover:scale-105 transition"
              >
                Super !
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
