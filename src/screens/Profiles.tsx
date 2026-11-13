import { useState } from 'react';
import type { Save } from '../core/types';
import { newProfile } from '../core/storage';
import { STAGES } from '../core/curriculum';
import Firefly from '../ui/Firefly';

export default function Profiles({ save, onChange }: { save: Save; onChange: (s: Save) => void }) {
  const [name, setName] = useState('');
  const create = () => {
    if (!name.trim()) return;
    const p = newProfile(name);
    onChange({ ...save, profiles: [...save.profiles, p], current: p.id });
  };
  return (
    <main className="screen center-col">
      <Firefly level={2} size={130} />
      <h1 className="title">Lucioles</h1>
      <p className="lead">Réveille les lucioles de l’île-clavier, une touche à la fois.</p>

      {save.profiles.length > 0 && (
        <div className="profile-list">
          {save.profiles.map((p) => (
            <button key={p.id} className="card-btn" onClick={() => onChange({ ...save, current: p.id })}>
              <strong>{p.name}</strong>
              <span>{STAGES[p.stage].name}</span>
            </button>
          ))}
        </div>
      )}

      <form
        className="new-profile"
        onSubmit={(e) => {
          e.preventDefault();
          create();
        }}
      >
        <label htmlFor="pname">{save.profiles.length ? 'Nouveau joueur' : 'Comment t’appelles-tu ?'}</label>
        <div className="row">
          <input
            id="pname"
            value={name}
            maxLength={24}
            autoComplete="off"
            autoFocus
            onChange={(e) => setName(e.target.value)}
            placeholder="Ton prénom"
          />
          <button className="btn primary" type="submit" disabled={!name.trim()}>
            C’est parti
          </button>
        </div>
      </form>
      <p className="fineprint">Tout reste sur cet ordinateur. Aucun compte, aucune donnée envoyée.</p>
    </main>
  );
}
