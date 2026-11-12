import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ErgonomicAlertsProps {
  /** Posture reminder interval in minutes */
  postureInterval: number;
  /** Whether the 20-20-20 eye rest rule is enabled */
  eyeRestEnabled: boolean;
  /** Current fatigue score (0-100) */
  fatigueScore: number;
  /** Whether alerts are active (session in progress) */
  active: boolean;
}

type AlertType = 'posture' | 'eye-rest' | 'fatigue' | 'break';

interface Alert {
  type: AlertType;
  title: string;
  message: string;
  icon: string;
  action?: string;
}

const POSTURE_TIPS = [
  'Redresse ton dos ! Assieds-toi bien droit.',
  'Tes pieds touchent le sol ? Vérifie ta position !',
  'Détends tes épaules, elles ne doivent pas monter.',
  'Tes poignets doivent être droits, pas pliés.',
];

const EYE_REST_EXERCISES = [
  'Regarde par la fenêtre pendant 20 secondes.',
  'Ferme les yeux et compte jusqu\'à 20.',
  'Regarde un objet loin de toi pendant 20 secondes.',
];

const STRETCH_EXERCISES = [
  'Lève les bras au-dessus de ta tête et étire-toi !',
  'Tourne doucement ta tête à gauche, puis à droite.',
  'Secoue tes mains comme si tu les séchais !',
  'Fais des cercles avec tes poignets.',
];

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export default function ErgonomicAlerts({
  postureInterval,
  eyeRestEnabled,
  fatigueScore,
  active,
}: ErgonomicAlertsProps) {
  const [currentAlert, setCurrentAlert] = useState<Alert | null>(null);
  const postureTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const eyeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const showAlert = (alert: Alert) => {
    setCurrentAlert(alert);
  };

  const dismissAlert = () => {
    setCurrentAlert(null);
  };

  // Posture reminders
  useEffect(() => {
    if (!active || postureInterval <= 0) return;

    postureTimerRef.current = setInterval(
      () => {
        showAlert({
          type: 'posture',
          title: 'Posture !',
          message: pickRandom(POSTURE_TIPS),
          icon: '🪑',
        });
      },
      postureInterval * 60 * 1000,
    );

    return () => {
      if (postureTimerRef.current) clearInterval(postureTimerRef.current);
    };
  }, [active, postureInterval]);

  // 20-20-20 rule
  useEffect(() => {
    if (!active || !eyeRestEnabled) return;

    eyeTimerRef.current = setInterval(
      () => {
        showAlert({
          type: 'eye-rest',
          title: 'Repos des yeux',
          message: pickRandom(EYE_REST_EXERCISES),
          icon: '👁️',
        });
      },
      20 * 60 * 1000, // every 20 minutes
    );

    return () => {
      if (eyeTimerRef.current) clearInterval(eyeTimerRef.current);
    };
  }, [active, eyeRestEnabled]);

  // Fatigue : une alerte à chaque changement de score tant que la session est active et ≥ 70.
  // État ajusté pendant le rendu (pas d'effet) quand (active, fatigueScore) change.
  const [seenFatigue, setSeenFatigue] = useState({ active, fatigueScore });
  if (seenFatigue.active !== active || seenFatigue.fatigueScore !== fatigueScore) {
    setSeenFatigue({ active, fatigueScore });
    if (active && fatigueScore >= 70) {
      setCurrentAlert({
        type: 'fatigue',
        title: 'Tu es fatigué(e) ?',
        message: `On dirait que tu te fatigues. ${pickRandom(STRETCH_EXERCISES)}`,
        icon: '😴',
        action: 'Faire une pause',
      });
    }
  }

  return (
    <AnimatePresence>
      {currentAlert && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-sm w-full"
        >
          <div className="bg-white rounded-2xl shadow-2xl p-6 mx-4">
            <div className="flex items-start gap-4">
              <span className="text-4xl">{currentAlert.icon}</span>
              <div className="flex-1">
                <h3 className="font-bold text-gray-800 text-lg">
                  {currentAlert.title}
                </h3>
                <p className="text-gray-600 mt-1">{currentAlert.message}</p>
              </div>
            </div>
            <div className="flex justify-end mt-4 gap-2">
              {currentAlert.action && (
                <button
                  onClick={dismissAlert}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition"
                >
                  {currentAlert.action}
                </button>
              )}
              <button
                onClick={dismissAlert}
                className="px-4 py-2 bg-gray-100 text-gray-600 rounded-xl text-sm hover:bg-gray-200 transition"
              >
                OK
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
