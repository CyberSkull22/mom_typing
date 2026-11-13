import { useCallback, useEffect, useState } from 'react';
import type { Profile, Save } from './core/types';
import { loadSave, writeSave } from './core/storage';
import { configureAudio } from './core/audio';
import Profiles from './screens/Profiles';
import Home from './screens/Home';
import Play from './screens/Play';
import Adult from './screens/Adult';

type Screen = 'home' | 'play' | 'adult';

export default function App() {
  const [save, setSave] = useState<Save>(() => loadSave());
  const [screen, setScreen] = useState<Screen>('home');
  const profile = save.profiles.find((p) => p.id === save.current) ?? null;

  const update = useCallback((next: Save) => {
    setSave(next);
    writeSave(next);
  }, []);

  const saveProfile = useCallback(
    (p: Profile) => {
      setSave((s) => {
        const next = { ...s, profiles: s.profiles.map((x) => (x.id === p.id ? p : x)) };
        writeSave(next);
        return next;
      });
    },
    [],
  );

  const st = profile?.settings;
  useEffect(() => {
    if (st) configureAudio(st.sound, st.voice);
  }, [st]);

  const cls = [
    'app',
    st?.bigText ? 'big-text' : '',
    st?.spacing ? 'wide-spacing' : '',
    st?.reduceMotion ? 'no-motion' : '',
  ].join(' ');

  return (
    <div className={cls}>
      {!profile ? (
        <Profiles save={save} onChange={update} />
      ) : screen === 'play' ? (
        <Play profile={profile} onSave={saveProfile} onExit={() => setScreen('home')} />
      ) : screen === 'adult' ? (
        <Adult
          profile={profile}
          save={save}
          onSave={saveProfile}
          onReplaceSave={update}
          onExit={() => setScreen('home')}
        />
      ) : (
        <Home
          profile={profile}
          onPlay={() => setScreen('play')}
          onAdult={() => setScreen('adult')}
          onSwitch={() => update({ ...save, current: null })}
        />
      )}
    </div>
  );
}
