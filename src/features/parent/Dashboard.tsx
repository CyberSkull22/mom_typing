import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { db, getChildrenOf, getRecentSessions } from '../../data/db';
import type { Profile, Session } from '../../core/types';

export default function ParentDashboard() {
  const navigate = useNavigate();
  const [children, setChildren] = useState<Profile[]>([]);
  const [sessions, setSessions] = useState<Record<string, Session[]>>({});
  const [authenticated, setAuthenticated] = useState(false);
  const [pin, setPin] = useState('');

  // Simple PIN auth (placeholder — in real app, match against stored parent PIN)
  const handleAuth = () => {
    if (pin.length >= 4) {
      setAuthenticated(true);
    }
  };

  useEffect(() => {
    if (!authenticated) return;
    // Load all child profiles
    db.profiles
      .where('role')
      .equals('child')
      .toArray()
      .then(async (kids) => {
        setChildren(kids);
        const sessionsMap: Record<string, Session[]> = {};
        for (const kid of kids) {
          sessionsMap[kid.id] = await getRecentSessions(kid.id, 7);
        }
        setSessions(sessionsMap);
      });
  }, [authenticated]);

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-6">
        <div className="bg-gray-800 rounded-2xl p-8 max-w-sm w-full text-center">
          <h1 className="text-2xl font-bold text-white mb-2">
            Espace Parent
          </h1>
          <p className="text-gray-400 mb-6">Entre ton code PIN</p>
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAuth()}
            placeholder="PIN (4 chiffres)"
            maxLength={6}
            className="w-full px-4 py-3 rounded-xl bg-gray-700 text-white text-center text-2xl tracking-widest outline-none focus:ring-2 focus:ring-indigo-500 mb-4"
            autoFocus
          />
          <button
            onClick={handleAuth}
            disabled={pin.length < 4}
            className="w-full py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition disabled:opacity-40"
          >
            Accéder
          </button>
          <button
            onClick={() => navigate('/')}
            className="mt-3 text-gray-500 hover:text-gray-300 transition text-sm"
          >
            ← Retour
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-white">
            Espace Parent
          </h1>
          <button
            onClick={() => navigate('/')}
            className="text-gray-400 hover:text-white transition"
          >
            ← Retour
          </button>
        </div>

        {children.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-400 text-lg">
              Aucun profil enfant trouvé. Crée un profil depuis l'accueil.
            </p>
          </div>
        ) : (
          <div className="grid gap-6">
            {children.map((child) => {
              const childSessions = sessions[child.id] ?? [];
              const totalTime = childSessions.reduce(
                (sum, s) => sum + s.duration,
                0,
              );
              const avgAccuracy =
                childSessions.length > 0
                  ? Math.round(
                      childSessions.reduce(
                        (sum, s) => sum + s.metrics.accuracy,
                        0,
                      ) / childSessions.length,
                    )
                  : 0;
              const avgWPM =
                childSessions.length > 0
                  ? Math.round(
                      childSessions.reduce(
                        (sum, s) => sum + s.metrics.wpm,
                        0,
                      ) / childSessions.length,
                    )
                  : 0;

              return (
                <div
                  key={child.id}
                  className="bg-gray-800 rounded-2xl p-6"
                >
                  <div className="flex items-center gap-4 mb-4">
                    <span className="text-3xl">
                      {child.avatar.character}
                    </span>
                    <div>
                      <h2 className="text-xl font-semibold text-white">
                        {child.name}
                      </h2>
                      <span className="text-gray-400 text-sm">
                        {child.ageGroup} ans
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-4">
                    <div className="bg-gray-700/50 rounded-xl p-4 text-center">
                      <div className="text-2xl font-bold text-indigo-400">
                        {childSessions.length}
                      </div>
                      <div className="text-xs text-gray-400 mt-1">
                        Sessions (7j)
                      </div>
                    </div>
                    <div className="bg-gray-700/50 rounded-xl p-4 text-center">
                      <div className="text-2xl font-bold text-green-400">
                        {Math.round(totalTime / 60000)} min
                      </div>
                      <div className="text-xs text-gray-400 mt-1">
                        Temps total
                      </div>
                    </div>
                    <div className="bg-gray-700/50 rounded-xl p-4 text-center">
                      <div className="text-2xl font-bold text-yellow-400">
                        {avgAccuracy}%
                      </div>
                      <div className="text-xs text-gray-400 mt-1">
                        Précision moy.
                      </div>
                    </div>
                    <div className="bg-gray-700/50 rounded-xl p-4 text-center">
                      <div className="text-2xl font-bold text-pink-400">
                        {avgWPM}
                      </div>
                      <div className="text-xs text-gray-400 mt-1">
                        WPM moy.
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
