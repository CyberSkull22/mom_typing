import { useMemo, useRef, useState } from 'react';
import type { Profile, Save, Settings } from '../core/types';
import { STAGES, charsetFor, keyName } from '../core/curriculum';
import { SHIFT } from '../core/layout';
import { accuracy, levelOf, median } from '../core/mastery';
import { parseSave } from '../core/storage';

interface Props {
  profile: Profile;
  save: Save;
  onSave: (p: Profile) => void;
  onReplaceSave: (s: Save) => void;
  onExit: () => void;
}

function Toggle({ label, help, value, onChange }: { label: string; help?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="opt">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <b>{label}</b>
        {help && <small>{help}</small>}
      </span>
    </label>
  );
}

export default function Adult({ profile, save, onSave, onReplaceSave, onExit }: Props) {
  const gate = useMemo(() => [3 + Math.floor(Math.random() * 6), 4 + Math.floor(Math.random() * 5)], []);
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');

  if (!open) {
    return (
      <main className="screen center-col">
        <h1 className="title">Espace adulte</h1>
        <form
          className="new-profile"
          onSubmit={(e) => {
            e.preventDefault();
            if (Number(answer) === gate[0] * gate[1]) setOpen(true);
            else setAnswer('');
          }}
        >
          <label htmlFor="gate">
            Combien font {gate[0]} × {gate[1]} ?
          </label>
          <div className="row">
            <input id="gate" inputMode="numeric" autoFocus value={answer} onChange={(e) => setAnswer(e.target.value)} />
            <button className="btn primary" type="submit">
              Entrer
            </button>
          </div>
        </form>
        <button className="link" onClick={onExit}>
          Retour
        </button>
      </main>
    );
  }

  const set = (patch: Partial<Settings>) => onSave({ ...profile, settings: { ...profile.settings, ...patch } });
  const s = profile.settings;
  const recent = profile.sessions.slice(-5);
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);
  const cpm = avg(recent.map((x) => x.cpm).filter((x) => x > 0));
  const acc = avg(recent.filter((x) => x.targets).map((x) => (x.firstTry / x.targets) * 100));
  const totalMin = Math.round(profile.sessions.reduce((a, x) => a + x.durationSec, 0) / 60);
  const days = new Set(profile.sessions.map((x) => x.date.slice(0, 10))).size;

  const rows = [...charsetFor(profile.stage)]
    .map((k) => ({ k, st: profile.keys[k] }))
    .filter((r) => r.st?.seen)
    .map((r) => ({ k: r.k, lvl: levelOf(r.st), acc: Math.round((accuracy(r.st) ?? 0) * 100), lat: median(r.st!.lat) }))
    .sort((a, b) => a.lvl - b.lvl || a.acc - b.acc);

  const exportData = () => {
    const blob = new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `lucioles-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const importData = async (file: File) => {
    try {
      const next = parseSave(JSON.parse(await file.text()));
      if (!next.profiles.length) throw new Error('vide');
      if (!confirm(`Remplacer les données de cet ordinateur par ce fichier (${next.profiles.length} joueur(s)) ?`)) return;
      onReplaceSave({ ...next, current: next.current ?? next.profiles[0].id });
      setMsg('Données importées.');
    } catch {
      setMsg('Ce fichier n’est pas une sauvegarde Lucioles valide.');
    }
  };

  return (
    <main className="screen adult">
      <header className="topbar">
        <span className="who">Espace adulte — {profile.name}</span>
        <nav>
          <button className="link" onClick={onExit}>
            Retour au jeu
          </button>
        </nav>
      </header>

      <section>
        <h2>À savoir avant tout</h2>
        <ul className="notes">
          <li>
            <b>Lucioles n’est pas un dispositif médical</b> et ne remplace ni un bilan ni un suivi en ergothérapie ou en
            psychomotricité. C’est un outil d’entraînement.
          </li>
          <li>
            <b>Peu, mais souvent.</b> Dix minutes quatre ou cinq fois par semaine valent mieux qu’une heure le dimanche.
          </li>
          <li>
            <b>Le but n’est pas la vitesse, c’est de ne plus y penser.</b> Tant que l’enfant cherche ses touches, le clavier ne
            le soulage pas en classe. Le jeu vise donc la justesse sans regarder les mains, puis la fluidité.
          </li>
          <li>
            <b>Le jeu ne suffit pas.</b> Dès que la plupart des lettres sont connues, faites taper de vrais textes : une liste de
            courses, un message, puis un devoir.
          </li>
        </ul>
      </section>

      <section>
        <h2>Progression</h2>
        <dl className="stats">
          <div>
            <dt>Zone en cours</dt>
            <dd>
              {profile.stage + 1}/{STAGES.length} — {STAGES[profile.stage].name}
            </dd>
          </div>
          <div>
            <dt>Temps de jeu</dt>
            <dd>
              {totalMin} min sur {days} jour(s)
            </dd>
          </div>
          <div>
            <dt>Du premier coup (5 dernières séances)</dt>
            <dd>{recent.length ? `${acc} %` : '—'}</dd>
          </div>
          <div>
            <dt>Vitesse au clavier (5 dernières séances)</dt>
            <dd>{cpm ? `${cpm} car./min` : '—'}</dd>
          </div>
        </dl>

        <div className="hand">
          <label htmlFor="hand">
            <b>Vitesse d’écriture à la main</b> (caractères par minute)
            <small>
              Faites copier un texte simple à la main pendant 2 minutes, comptez les caractères, divisez par 2. C’est le seul
              repère qui compte : le clavier devient utile en classe quand il dépasse nettement ce chiffre.
            </small>
          </label>
          <input
            id="hand"
            type="number"
            min={0}
            max={400}
            value={profile.handCpm ?? ''}
            onChange={(e) => onSave({ ...profile, handCpm: e.target.value ? Math.max(0, Number(e.target.value)) : null })}
          />
          {profile.handCpm && cpm ? (
            <p className={cpm > profile.handCpm ? 'good' : ''}>
              Clavier : {cpm} car./min — main : {profile.handCpm} car./min.{' '}
              {cpm > profile.handCpm
                ? 'Le clavier est déjà plus rapide que la main sur les mots du jeu.'
                : 'Le clavier est encore plus lent que la main : c’est normal en cours d’apprentissage.'}
            </p>
          ) : null}
        </div>
      </section>

      <section>
        <h2>Touches</h2>
        {rows.length === 0 ? (
          <p>Aucune touche découverte pour l’instant.</p>
        ) : (
          <table className="keys-table">
            <thead>
              <tr>
                <th>Touche</th>
                <th>État</th>
                <th>Du premier coup</th>
                <th>Délai médian</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.k}>
                  <td>
                    <kbd>{r.k === SHIFT ? 'Maj' : keyName(r.k).toUpperCase()}</kbd>
                  </td>
                  <td>
                    <i className={`dot glow-${r.lvl}`} /> {['', 'éveillée', 'brillante', 'rayonnante'][r.lvl]}
                  </td>
                  <td>{r.acc} %</td>
                  <td>{r.lat ? `${(r.lat / 1000).toFixed(1)} s` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="fineprint">Les touches les plus fragiles sont en haut. Le jeu les repropose de lui-même plus souvent.</p>
      </section>

      <section>
        <h2>Séances</h2>
        {profile.sessions.length === 0 ? (
          <p>Aucune séance pour l’instant.</p>
        ) : (
          <table className="keys-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Durée</th>
                <th>Du premier coup</th>
                <th>Vitesse</th>
                <th>Régularité</th>
              </tr>
            </thead>
            <tbody>
              {profile.sessions
                .slice(-15)
                .reverse()
                .map((x) => (
                  <tr key={x.date}>
                    <td>{new Date(x.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</td>
                    <td>{Math.max(1, Math.round(x.durationSec / 60))} min</td>
                    <td>{x.targets ? Math.round((x.firstTry / x.targets) * 100) : 0} %</td>
                    <td>{x.cpm || '—'}</td>
                    <td>{x.regularity ?? '—'}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h2>Réglages</h2>
        <div className="opts">
          <label className="opt">
            <select value={s.minutes} onChange={(e) => set({ minutes: Number(e.target.value) as Settings['minutes'] })}>
              <option value={5}>5 minutes</option>
              <option value={10}>10 minutes</option>
              <option value={15}>15 minutes</option>
            </select>
            <span>
              <b>Durée d’une séance</b>
              <small>La séance se termine à la fin de la manche en cours.</small>
            </span>
          </label>
          <label className="opt">
            <select value={s.fingers} onChange={(e) => set({ fingers: e.target.value as Settings['fingers'] })}>
              <option value="guide">Doigts conseillés</option>
              <option value="libre">Doigté libre</option>
            </select>
            <span>
              <b>Doigté</b>
              <small>
                « Libre » n’indique que l’emplacement des touches. À préférer si le placement des dix doigts est trop coûteux
                (dyspraxie, hémiparésie) : l’essentiel est de toujours utiliser le même doigt pour la même touche.
              </small>
            </span>
          </label>
          <label className="opt">
            <select value={s.kb} onChange={(e) => set({ kb: e.target.value as Settings['kb'] })}>
              <option value="full">Avec les lettres</option>
              <option value="blank">Sans les lettres</option>
            </select>
            <span>
              <b>Clavier à l’écran</b>
              <small>« Sans les lettres » pour un enfant avancé : seules les aides s’allument.</small>
            </span>
          </label>
          <Toggle label="Sons" value={s.sound} onChange={(v) => set({ sound: v })} />
          <Toggle label="Voix" help="Dit les lettres et les mots, si une voix française est installée." value={s.voice} onChange={(v) => set({ voice: v })} />
          <Toggle label="Lettres espacées" help="Un espacement large aide certains enfants dyslexiques à lire." value={s.spacing} onChange={(v) => set({ spacing: v })} />
          <Toggle label="Grand texte" value={s.bigText} onChange={(v) => set({ bigText: v })} />
          <Toggle label="Texte en majuscules" help="Comme sur les touches. Désactivé automatiquement à l’étape des majuscules." value={s.upper} onChange={(v) => set({ upper: v })} />
          <Toggle label="Montrer la vitesse à l’enfant" help="Déconseillé si la pression du temps le met en difficulté." value={s.showSpeed} onChange={(v) => set({ showSpeed: v })} />
          <Toggle label="Réduire les animations" value={s.reduceMotion} onChange={(v) => set({ reduceMotion: v })} />
        </div>
      </section>

      <section>
        <h2>Parcours et données</h2>
        <label className="opt">
          <select value={profile.stage} onChange={(e) => onSave({ ...profile, stage: Number(e.target.value) })}>
            {STAGES.map((st, i) => (
              <option key={st.name} value={i}>
                {i + 1}. {st.name}
              </option>
            ))}
          </select>
          <span>
            <b>Zone en cours</b>
            <small>Pour un enfant qui connaît déjà une partie du clavier, ou pour revenir en arrière.</small>
          </span>
        </label>
        <div className="row wrap">
          <button className="btn" onClick={exportData}>
            Exporter une sauvegarde
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            Importer une sauvegarde
          </button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} />
          <button
            className="btn danger"
            onClick={() => {
              if (!confirm(`Supprimer définitivement ${profile.name} et toute sa progression ?`)) return;
              onReplaceSave({ ...save, profiles: save.profiles.filter((p) => p.id !== profile.id), current: null });
            }}
          >
            Supprimer ce joueur
          </button>
        </div>
        {msg && <p role="status">{msg}</p>}
        <p className="fineprint">Les données restent dans ce navigateur. Rien n’est envoyé sur internet.</p>
      </section>
    </main>
  );
}
