import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router';
import { useEffect, useState } from 'react';
import { useProfileStore } from '../../data/stores/sessionStore';
import { useProgressStore } from '../../data/stores/progressStore';
import {
  getZonesForAge,
  getExerciseById,
  buildAdaptiveExercise,
} from './exerciseData';
import { adaptiveStorageKey } from './resolveExercise';
import Mascot from '../gamification/Mascot';
import DailyReward from '../gamification/DailyReward';
import type { AdventureZone, Exercise } from '../../core/types';

export default function AdventureMap() {
  const navigate = useNavigate();
  const { currentProfile } = useProfileStore();
  const { progress, loadProgress } = useProgressStore();
  const [selectedZone, setSelectedZone] = useState<AdventureZone | null>(null);

  const profileId = currentProfile?.id;
  useEffect(() => {
    if (profileId) loadProgress(profileId);
  }, [profileId, loadProgress]);

  useEffect(() => {
    if (!currentProfile) navigate('/');
  }, [currentProfile, navigate]);

  if (!currentProfile) {
    return null;
  }

  const isYoung = currentProfile.ageGroup === '4-7';
  const zonesForAge = getZonesForAge(currentProfile.ageGroup);
  // Sum only stars from zones belonging to this player's age path, so that a
  // profile who somehow has zoneProgress entries from the other path (e.g.
  // migration) doesn't get their thresholds artificially inflated.
  const totalStars = progress
    ? zonesForAge.reduce((sum, z) => sum + (progress.zoneProgress[z.id] ?? 0), 0)
    : 0;

  const getZoneExercises = (zone: AdventureZone): Exercise[] =>
    zone.exerciseIds
      .map((id) => getExerciseById(id))
      .filter((e): e is Exercise => e !== undefined);

  const handleAdaptiveMission = () => {
    const weakKeys = progress?.weakKeys ?? [];
    const ex = buildAdaptiveExercise(weakKeys, currentProfile.ageGroup);
    sessionStorage.setItem(adaptiveStorageKey(ex.id), JSON.stringify(ex));
    navigate(`/child/play/${ex.id}`);
  };

  return (
    <div className="aurora-bg min-h-screen bg-gradient-to-b from-[#0b0617] via-[#180f3a] to-[#1b0a2e] p-6 relative overflow-hidden">
      {/* Floating blobs for depth */}
      <motion.div
        aria-hidden
        className="absolute w-96 h-96 rounded-full bg-violet-500/15 blur-3xl pointer-events-none"
        style={{ top: '-10%', left: '-5%' }}
        animate={{ y: [0, 30, 0], x: [0, 20, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden
        className="absolute w-[28rem] h-[28rem] rounded-full bg-pink-500/10 blur-3xl pointer-events-none"
        style={{ bottom: '-15%', right: '-10%' }}
        animate={{ y: [0, -20, 0], x: [0, -24, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Daily reward popup */}
      <DailyReward />

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between mb-6">
        <motion.button
          whileHover={{ x: -3 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => navigate('/')}
          className="text-white/60 hover:text-white transition text-lg flex items-center gap-1"
        >
          <span className="text-2xl">←</span>
          <span className="font-medium">Retour</span>
        </motion.button>

        <div className="flex items-center gap-3">
          {/* Coins */}
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="glass flex items-center gap-2 px-4 py-2 rounded-full glow-gold"
          >
            <span className="text-yellow-300 text-lg">🪙</span>
            <span className="text-yellow-100 font-bold tabular-nums" style={{ fontFamily: 'var(--font-display)' }}>
              {progress?.coins ?? 0}
            </span>
          </motion.div>
          {/* Level */}
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="glass flex items-center gap-2 px-4 py-2 rounded-full glow-violet"
          >
            <span className="text-violet-300 text-lg">⭐</span>
            <span className="text-white font-bold" style={{ fontFamily: 'var(--font-display)' }}>
              Niv. {progress?.level ?? 1}
            </span>
          </motion.div>
          <motion.button
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => navigate('/child/shop')}
            className="glass px-4 py-2 rounded-full text-white text-sm font-semibold hover:bg-white/5 transition-colors"
          >
            🛍️ Boutique
          </motion.button>
        </div>
      </div>

      {/* Mascot + title */}
      <div className="relative z-10 flex items-center justify-center gap-6 mb-10">
        {progress && (
          <Mascot config={progress.mascot} mood="idle" size="medium" />
        )}
        <div className="text-center">
          <h1 className={`text-gradient-brand font-bold ${isYoung ? 'text-5xl' : 'text-4xl'} tracking-tight`}>
            La Grande Aventure
          </h1>
          <p className="text-white/60 mt-2 text-lg">
            ⭐ <span className="tabular-nums font-semibold text-yellow-200">{totalStars}</span> étoiles collectées
          </p>
        </div>
      </div>

      {/* Adaptive mission button */}
      {progress && progress.weakKeys.length > 0 && (
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ scale: 1.03, y: -3 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleAdaptiveMission}
          className="pulse-glow-warm relative z-10 block mx-auto mb-10 bg-gradient-to-r from-red-500 via-orange-500 to-amber-500 text-white px-7 py-4 rounded-2xl font-bold shadow-lg border border-white/15"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <span className="text-lg">🎯 Mission Spéciale — XP ×2</span>
          <div className="text-xs opacity-90 mt-1 font-medium">
            Entraîne :{' '}
            {progress.weakKeys.slice(0, 3).map((k) => k.toUpperCase()).join(' · ')}
          </div>
        </motion.button>
      )}

      {/* Zones */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
        {zonesForAge.map((zone, index) => {
          const unlocked = totalStars >= zone.requiredStars;
          const zoneStars = progress?.zoneProgress[zone.id] ?? 0;
          const zoneExercises = getZoneExercises(zone);
          const maxStars = zoneExercises.length * 3;

          return (
            <motion.button
              key={zone.id}
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                delay: index * 0.08,
                type: 'spring',
                stiffness: 180,
                damping: 20,
              }}
              whileHover={unlocked ? { scale: 1.05, y: -6 } : {}}
              whileTap={unlocked ? { scale: 0.97 } : {}}
              onClick={() => unlocked && setSelectedZone(zone)}
              disabled={!unlocked}
              className={`
                shimmer-on-hover relative overflow-hidden rounded-3xl p-6 text-left
                border border-white/15
                ${unlocked
                  ? `bg-gradient-to-br ${zone.color} cursor-pointer shadow-[0_20px_48px_-16px_rgba(0,0,0,0.55)]`
                  : 'glass cursor-not-allowed'
                }
              `}
            >
              {/* Inner highlight top */}
              {unlocked && (
                <div
                  className="absolute inset-x-0 top-0 h-1/3 opacity-40 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(255,255,255,0.25), transparent)',
                  }}
                />
              )}

              <div className={`text-6xl mb-3 ${unlocked ? 'drop-shadow-[0_0_16px_rgba(255,255,255,0.5)]' : 'opacity-40 grayscale'}`}>
                {zone.icon}
              </div>
              <h3
                className={`font-bold text-xl tracking-tight ${unlocked ? 'text-white' : 'text-white/50'}`}
              >
                {zone.name}
              </h3>
              <p className={`text-sm mt-1 ${unlocked ? 'text-white/85' : 'text-white/40'}`}>
                {zone.description}
              </p>

              <div className="flex items-center justify-between mt-4">
                <div className={`font-bold text-sm tabular-nums ${unlocked ? 'text-white' : 'text-white/40'}`}>
                  ⭐ {zoneStars} / {maxStars}
                </div>
                {!unlocked && (
                  <motion.div
                    animate={{ opacity: [0.6, 1, 0.6] }}
                    transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                    className="text-white/80 text-xs bg-black/40 backdrop-blur px-2.5 py-1 rounded-full border border-white/10"
                  >
                    🔒 {zone.requiredStars} ⭐
                  </motion.div>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Zone detail modal */}
      <AnimatePresence>
        {selectedZone && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedZone(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ scale: 0.85, y: 20, rotate: -2, opacity: 0 }}
              animate={{ scale: 1, y: 0, rotate: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 24 }}
              onClick={(e) => e.stopPropagation()}
              className={`relative overflow-hidden bg-gradient-to-br ${selectedZone.color} rounded-3xl p-8 max-w-md w-full shadow-2xl border border-white/20`}
            >
              <div
                className="absolute inset-x-0 top-0 h-1/3 opacity-30 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.3), transparent)',
                }}
              />

              <div className="text-center mb-6">
                <motion.div
                  initial={{ scale: 0.6, rotate: -12 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.1, type: 'spring', stiffness: 260 }}
                  className="text-7xl mb-3 drop-shadow-[0_0_24px_rgba(255,255,255,0.5)]"
                >
                  {selectedZone.icon}
                </motion.div>
                <h2 className="text-white font-bold text-2xl tracking-tight">
                  {selectedZone.name}
                </h2>
                <p className="text-white/85 text-sm mt-1">
                  {selectedZone.description}
                </p>
              </div>

              <div className="space-y-2">
                {getZoneExercises(selectedZone).map((ex, i) => {
                  const earnedStars = progress?.completedExercises[ex.id] ?? 0;
                  return (
                    <motion.button
                      key={ex.id}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.15 + i * 0.04 }}
                      whileHover={{ scale: 1.02, x: 3 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => navigate(`/child/play/${ex.id}`)}
                      className="w-full glass rounded-xl p-4 text-left transition-colors hover:bg-white/10"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-white font-semibold">
                            {ex.title}
                          </div>
                          {ex.description && (
                            <div className="text-white/70 text-xs mt-0.5">
                              {ex.description}
                            </div>
                          )}
                        </div>
                        <div className="text-yellow-300 text-base font-bold tracking-tighter whitespace-nowrap">
                          {'⭐'.repeat(earnedStars)}
                          <span className="text-white/30">
                            {'☆'.repeat(3 - earnedStars)}
                          </span>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedZone(null)}
                className="mt-6 w-full py-3 glass rounded-xl text-white font-semibold hover:bg-white/10 transition-colors"
              >
                Fermer
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
