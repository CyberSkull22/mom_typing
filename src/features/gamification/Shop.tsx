import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router';
import { useState, useEffect } from 'react';
import { useProfileStore } from '../../data/stores/sessionStore';
import { useProgressStore } from '../../data/stores/progressStore';
import { SHOP_ITEMS, MASCOT_ITEM_TO_TYPE } from './shopItems';
import type { ShopCategory, ShopItem } from '../../core/types';

const CATEGORY_LABELS: Record<ShopCategory, { label: string; icon: string }> = {
  hat: { label: 'Chapeaux', icon: '🎩' },
  accessory: { label: 'Accessoires', icon: '✨' },
  color: { label: 'Couleurs', icon: '🎨' },
  'keyboard-skin': { label: 'Claviers', icon: '⌨️' },
  background: { label: 'Décors', icon: '🖼️' },
};

export default function Shop() {
  const navigate = useNavigate();
  const { currentProfile } = useProfileStore();
  const { progress, loadProgress, spendCoins, unlockItem, updateMascot } = useProgressStore();
  const [selectedCategory, setSelectedCategory] = useState<ShopCategory>('accessory');
  const [feedback, setFeedback] = useState<string | null>(null);

  const profileId = currentProfile?.id;
  useEffect(() => {
    if (profileId) loadProgress(profileId);
  }, [profileId, loadProgress]);

  // Feedback auto-dismiss (must be before any early return to respect rules of hooks)
  useEffect(() => {
    if (feedback) {
      const timer = setTimeout(() => setFeedback(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [feedback]);

  // Redirect if no profile (side-effect, not during render)
  useEffect(() => {
    if (!currentProfile) navigate('/');
  }, [currentProfile, navigate]);

  if (!currentProfile || !progress) {
    return null;
  }

  const handlePurchase = async (item: ShopItem) => {
    if (progress.unlockedItems.includes(item.id)) {
      // Already owned — if it's a mascot, equip it
      if (item.id in MASCOT_ITEM_TO_TYPE) {
        await updateMascot({ type: MASCOT_ITEM_TO_TYPE[item.id] });
        setFeedback(`${item.name} équipé !`);
      }
      return;
    }

    if (item.requiredLevel && progress.level < item.requiredLevel) {
      setFeedback(`Niveau ${item.requiredLevel} requis`);
      return;
    }

    if (progress.coins < item.price) {
      setFeedback('Pas assez de pièces 🪙');
      return;
    }

    const success = await spendCoins(item.price);
    if (!success) {
      setFeedback('Achat impossible');
      return;
    }
    await unlockItem(item.id);

    // If it's a mascot, auto-equip
    if (item.id in MASCOT_ITEM_TO_TYPE) {
      await updateMascot({ type: MASCOT_ITEM_TO_TYPE[item.id] });
    }

    setFeedback(`${item.name} débloqué ! 🎉`);
  };

  const filteredItems = SHOP_ITEMS.filter((i) => i.category === selectedCategory);

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-950 via-purple-950 to-pink-950 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8 max-w-5xl mx-auto">
        <button
          onClick={() => navigate('/child/exercises')}
          className="text-white/60 hover:text-white transition text-lg"
        >
          ← Retour
        </button>
        <h1 className="text-white text-3xl font-bold">🛍️ Boutique</h1>
        <div className="flex items-center gap-2 bg-yellow-500/20 px-4 py-2 rounded-full border border-yellow-400/30">
          <span className="text-yellow-300 text-xl">🪙</span>
          <span className="text-yellow-100 font-bold text-xl">{progress.coins}</span>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 justify-center mb-8 flex-wrap">
        {(Object.keys(CATEGORY_LABELS) as ShopCategory[]).map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-full font-semibold transition ${
              selectedCategory === cat
                ? 'bg-white text-indigo-900'
                : 'bg-white/10 text-white/70 hover:bg-white/20'
            }`}
          >
            {CATEGORY_LABELS[cat].icon} {CATEGORY_LABELS[cat].label}
          </button>
        ))}
      </div>

      {/* Items grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
        {filteredItems.map((item, i) => {
          const owned = progress.unlockedItems.includes(item.id);
          const locked = item.requiredLevel ? progress.level < item.requiredLevel : false;
          const affordable = progress.coins >= item.price;
          const canBuy = !owned && !locked && affordable;

          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className={`
                bg-white/10 backdrop-blur rounded-2xl p-4 text-center border-2
                ${owned ? 'border-green-400' : 'border-transparent'}
              `}
            >
              <div className={`text-6xl mb-2 ${locked ? 'grayscale opacity-40' : ''}`}>
                {item.icon}
              </div>
              <div className="text-white font-semibold text-sm">{item.name}</div>
              <div className="text-white/50 text-xs mt-0.5 h-8">{item.description}</div>

              <button
                onClick={() => handlePurchase(item)}
                disabled={locked}
                className={`
                  mt-2 w-full py-2 rounded-xl font-semibold text-sm transition
                  ${
                    owned
                      ? 'bg-green-500 text-white hover:bg-green-600'
                      : locked
                      ? 'bg-white/5 text-white/30 cursor-not-allowed'
                      : canBuy
                      ? 'bg-yellow-500 text-white hover:bg-yellow-600'
                      : 'bg-white/10 text-white/40 cursor-not-allowed'
                  }
                `}
              >
                {owned
                  ? item.id in MASCOT_ITEM_TO_TYPE
                    ? progress.mascot.type === MASCOT_ITEM_TO_TYPE[item.id]
                      ? '✓ Équipé'
                      : 'Équiper'
                    : '✓ Possédé'
                  : locked
                  ? `🔒 Niv. ${item.requiredLevel}`
                  : `🪙 ${item.price}`}
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Feedback toast */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-white text-gray-900 px-6 py-3 rounded-2xl font-semibold shadow-xl"
          >
            {feedback}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
