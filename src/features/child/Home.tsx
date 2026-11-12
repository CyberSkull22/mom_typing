import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router';
import { getAllChildProfiles, createProfile } from '../../data/db';
import { useProfileStore } from '../../data/stores/sessionStore';
import type { AgeGroup, Laterality, Profile } from '../../core/types';
import { DEFAULT_SETTINGS } from '../../core/types';

export default function ChildHome() {
  const navigate = useNavigate();
  const { profiles, setProfiles, setCurrentProfile } = useProfileStore();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [ageGroup, setAgeGroup] = useState<AgeGroup>('7-12');
  const [laterality, setLaterality] = useState<Laterality>('non-etabli');

  useEffect(() => {
    let cancelled = false;
    getAllChildProfiles().then((all) => {
      if (!cancelled) setProfiles(all);
    });
    return () => {
      cancelled = true;
    };
  }, [setProfiles]);

  const handleCreate = async () => {
    if (!name.trim()) return;

    const profile: Profile = {
      id: crypto.randomUUID(),
      name: name.trim(),
      age: ageGroup === '4-7' ? 5 : 9,
      role: 'child',
      ageGroup,
      laterality,
      avatar: { character: '🐱', color: '#53a8ff', accessories: [] },
      settings: { ...DEFAULT_SETTINGS },
      createdAt: new Date(),
    };

    await createProfile(profile);
    setProfiles([...profiles, profile]);
    setCurrentProfile(profile);
    setShowCreate(false);
    navigate('/child/exercises');
  };

  const selectProfile = (profile: Profile) => {
    setCurrentProfile(profile);
    navigate('/child/exercises');
  };

  return (
    <div className="aurora-bg min-h-screen bg-gradient-to-b from-[#0b0617] via-[#180f3a] to-[#1b0a2e] flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Floating blobs — add depth to the background */}
      <motion.div
        aria-hidden
        className="absolute w-72 h-72 rounded-full bg-violet-500/25 blur-3xl pointer-events-none"
        style={{ top: '12%', left: '8%' }}
        animate={{ y: [0, -24, 0], x: [0, 14, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden
        className="absolute w-80 h-80 rounded-full bg-pink-500/20 blur-3xl pointer-events-none"
        style={{ bottom: '10%', right: '6%' }}
        animate={{ y: [0, 22, 0], x: [0, -18, 0] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden
        className="absolute w-60 h-60 rounded-full bg-cyan-400/15 blur-3xl pointer-events-none"
        style={{ top: '55%', left: '55%' }}
        animate={{ y: [0, -16, 0], x: [0, -24, 0] }}
        transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Top-right utility buttons */}
      <div className="absolute top-4 right-4 flex gap-2 z-10">
        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => navigate('/settings')}
          className="glass w-11 h-11 rounded-full text-white flex items-center justify-center text-xl transition-all hover:bg-white/10"
          aria-label="Paramètres"
          title="Paramètres"
        >
          ⚙
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => navigate('/therapist')}
          className="glass w-11 h-11 rounded-full text-white flex items-center justify-center text-xl transition-all hover:bg-white/10"
          aria-label="Espace thérapeute"
          title="Espace thérapeute"
        >
          🩺
        </motion.button>
      </div>

      {/* Title bloc */}
      <motion.div
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 120, damping: 18 }}
        className="text-center mb-12 z-10"
      >
        <motion.div
          className="inline-flex items-center justify-center w-24 h-24 rounded-3xl glass-strong mb-6 glow-violet"
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <img src="/favicon.svg" alt="MomTyping" className="w-14 h-14 drop-shadow-[0_0_12px_rgba(167,139,250,0.7)]" />
        </motion.div>
        <h1 className="text-7xl font-bold text-gradient-brand mb-4 tracking-tight">
          MomTyping
        </h1>
        <p className="text-xl text-white/70 font-medium">
          Apprends à taper en t'amusant ✨
        </p>
      </motion.div>

      {/* Existing profiles */}
      {profiles.length > 0 && !showCreate && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-2 gap-4 mb-8 max-w-md w-full z-10"
        >
          {profiles.map((profile, i) => (
            <motion.button
              key={profile.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 + i * 0.07, type: 'spring', stiffness: 220, damping: 20 }}
              whileHover={{ scale: 1.06, y: -4 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => selectProfile(profile)}
              className="glass shimmer-on-hover rounded-2xl p-6 text-center transition-colors hover:bg-white/5"
            >
              <div className="text-5xl mb-3 drop-shadow-[0_0_12px_rgba(167,139,250,0.5)]">
                {profile.avatar.character}
              </div>
              <div className="text-white font-semibold text-lg" style={{ fontFamily: 'var(--font-display)' }}>
                {profile.name}
              </div>
              <div className="text-white/50 text-sm mt-1">{profile.ageGroup} ans</div>
            </motion.button>
          ))}
        </motion.div>
      )}

      {/* Create new profile */}
      {!showCreate ? (
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => setShowCreate(true)}
          className="btn-primary px-10 py-4 rounded-2xl text-lg z-10"
        >
          + Nouveau joueur
        </motion.button>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 220, damping: 22 }}
          className="glass-strong rounded-3xl p-8 max-w-sm w-full z-10"
        >
          <h2 className="text-2xl font-bold text-white mb-6 text-center">
            Nouveau joueur
          </h2>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ton prénom"
            className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/15 text-white placeholder-white/40 outline-none focus:ring-2 focus:ring-violet-400 focus:border-violet-400/50 mb-4 text-lg transition-all"
            autoFocus
          />

          <div className="flex gap-3 mb-4">
            {(['4-7', '7-12'] as AgeGroup[]).map((ag) => (
              <motion.button
                key={ag}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setAgeGroup(ag)}
                className={`flex-1 py-3 rounded-xl font-semibold transition-all ${
                  ageGroup === ag
                    ? 'btn-primary'
                    : 'glass text-white/70 hover:text-white'
                }`}
              >
                {ag} ans
              </motion.button>
            ))}
          </div>

          <p className="text-white/60 text-sm mb-2 text-center">
            De quelle main écris-tu ?
          </p>
          <div className="flex gap-2 mb-6">
            {([
              { value: 'gaucher', label: '🫲 Gaucher' },
              { value: 'droitier', label: '🫱 Droitier' },
              { value: 'non-etabli', label: '🤷 Je ne sais pas' },
            ] as { value: Laterality; label: string }[]).map((opt) => (
              <motion.button
                key={opt.value}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setLaterality(opt.value)}
                className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${
                  laterality === opt.value
                    ? 'btn-primary'
                    : 'glass text-white/70 hover:text-white'
                }`}
              >
                {opt.label}
              </motion.button>
            ))}
          </div>

          <div className="flex gap-3">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowCreate(false)}
              className="flex-1 py-3 rounded-xl glass text-white/70 hover:text-white transition-colors"
            >
              Annuler
            </motion.button>
            <motion.button
              whileHover={!name.trim() ? {} : { scale: 1.03, y: -2 }}
              whileTap={!name.trim() ? {} : { scale: 0.98, y: 0 }}
              onClick={handleCreate}
              disabled={!name.trim()}
              className="flex-1 py-3 rounded-xl btn-primary font-semibold"
            >
              C'est parti !
            </motion.button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
