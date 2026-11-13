import { describe, expect, it } from 'vitest';
import { STAGES, charsetFor } from './curriculum';
import { charInfo, matches, readKey, statIds, SHIFT, KEYS, KB_WIDTH, type DeadState } from './layout';
import { advance, cpmFrom, levelOf, record, regularityFrom, stageDone } from './mastery';
import { makeRng, pickWords, prepareSentence, sentencePool, usable, wakeSequence, wordPool } from './content';
import { nextRound } from './session';
import { SENTENCES, WORDS } from './words';
import { newProfile, parseSave } from './storage';
import type { KeyStat, RoundKind } from './types';

const key = (k: string, extra: Partial<KeyboardEvent> = {}) => ({
  key: k,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  repeat: false,
  shiftKey: false,
  ...extra,
});

/** Simule n frappes réussies du premier coup sur chaque touche. */
function train(keys: Record<string, KeyStat>, chars: string[], n: number, latency = 600) {
  let k = keys;
  for (let i = 0; i < n; i++) for (const c of chars) k = record(k, c, true, latency);
  return k;
}

describe('clavier', () => {
  it('aucune touche ne dépasse du clavier ni ne chevauche sa voisine', () => {
    for (let r = 0; r < 5; r++) {
      const row = KEYS.filter((k) => k.row === r).sort((a, b) => a.x - b.x);
      row.forEach((k, i) => {
        expect(k.x + k.w).toBeLessThanOrEqual(KB_WIDTH + 1e-9);
        if (i > 0) expect(k.x).toBeGreaterThanOrEqual(row[i - 1].x + row[i - 1].w - 1e-9);
      });
    }
  });

  it('sait produire chaque caractère du parcours', () => {
    for (const s of STAGES) for (const k of s.keys) if (k !== SHIFT) expect(charInfo(k), k).not.toBeNull();
    expect(charInfo('P')).toEqual({ keys: ['p'], shift: true });
    expect(charInfo('.')).toEqual({ keys: [';'], shift: true });
    expect(charInfo('ê')).toEqual({ keys: ['^', 'e'], shift: false });
    expect(statIds('P')).toEqual(['p', SHIFT]);
    expect(statIds('?')).toEqual(['?', SHIFT]);
  });

  it('compose les accents circonflexes quel que soit le navigateur', () => {
    const dead: DeadState = { pending: null };
    expect(readKey(key('Dead'), dead)).toBeNull();
    expect(readKey(key('e'), dead)).toBe('ê'); // navigateur qui envoie « e »
    expect(readKey(key('Dead'), dead)).toBeNull();
    expect(readKey(key('ê'), dead)).toBe('ê'); // navigateur qui envoie déjà « ê »
    expect(readKey(key('e'), dead)).toBe('e');
  });

  it('ignore les raccourcis et les répétitions', () => {
    const dead: DeadState = { pending: null };
    expect(readKey(key('r', { ctrlKey: true }), dead)).toBeNull();
    expect(readKey(key('a', { repeat: true }), dead)).toBeNull();
    expect(readKey(key('Backspace'), dead)).toBeNull();
    expect(readKey(key(' '), dead)).toBe(' ');
  });

  it('tolère la casse tant que les majuscules ne sont pas apprises', () => {
    expect(matches('F', 'f', false)).toBe(true);
    expect(matches('f', 'F', true)).toBe(false);
  });
});

describe('maîtrise', () => {
  it('fait progresser une touche de endormie à rayonnante', () => {
    let k: Record<string, KeyStat> = {};
    expect(levelOf(k.f)).toBe(0);
    k = record(k, 'f', true, 900);
    expect(levelOf(k.f)).toBe(1);
    k = train(k, ['f'], 10, 1500);
    expect(levelOf(k.f)).toBe(2); // juste, mais encore lente
    k = train(k, ['f'], 20, 700);
    expect(levelOf(k.f)).toBe(3);
  });

  it('une touche souvent ratée ne devient pas brillante', () => {
    let k: Record<string, KeyStat> = {};
    for (let i = 0; i < 20; i++) k = record(k, 'f', i % 2 === 0, 500);
    expect(levelOf(k.f)).toBe(1);
  });

  it('ne compte pas les pauses comme de la lenteur', () => {
    let k = train({}, ['f'], 20, 600);
    k = record(k, 'f', true, 60000);
    expect(levelOf(k.f)).toBe(3);
  });

  it('une majuscule compte pour la lettre et pour la touche Majuscule', () => {
    const k = record({}, 'P', true, 800);
    expect(k.p.seen && k[SHIFT].seen).toBe(true);
  });

  it("l'étape avance quand toutes ses touches sont brillantes", () => {
    let k = train({}, ['f', 'j'], 12);
    expect(stageDone(k, 0)).toBe(false); // l'espace manque
    k = train(k, [' '], 12);
    expect(advance(k, 0)).toBe(1);
  });

  it('calcule vitesse et régularité', () => {
    expect(cpmFrom(Array(20).fill(600))).toBe(100);
    expect(regularityFrom(Array(20).fill(600))).toBe(100);
    expect(regularityFrom([...Array(10).fill(200), ...Array(10).fill(1800)])!).toBeLessThan(30);
    expect(regularityFrom([500])).toBeNull();
  });
});

describe('contenu', () => {
  it('tout le contenu est tapable une fois le parcours terminé', () => {
    const all = charsetFor(STAGES.length - 1);
    for (const w of WORDS) expect(usable(w, all), w).toBe(true);
    for (const s of SENTENCES) expect(usable(s, all), s).toBe(true);
  });

  it('chaque étape, à partir de la 3e, offre assez de vrais mots', () => {
    for (let s = 2; s < STAGES.length; s++) expect(wordPool(s).length, STAGES[s].name).toBeGreaterThanOrEqual(8);
  });

  it('chaque nouvelle touche apparaît dans plusieurs mots de son étape', () => {
    for (let s = 2; s < STAGES.length; s++) {
      const pool = wordPool(s);
      for (const k of STAGES[s].keys) {
        const n = pool.filter((w) => [...w].some((ch) => statIds(ch).includes(k))).length;
        expect(n, `« ${k} » à l'étape ${STAGES[s].name}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('ne propose jamais une touche pas encore découverte', () => {
    const rng = makeRng(7);
    for (let s = 0; s < STAGES.length; s++) {
      const set = charsetFor(s);
      for (let i = 0; i < 20; i++) for (const w of pickWords(s, {}, 8, rng)) expect(usable(w, set), `${s}: ${w}`).toBe(true);
      for (const p of sentencePool(s)) expect(usable(p, set)).toBe(true);
    }
  });

  it('simplifie les phrases avant l’étape des majuscules', () => {
    expect(prepareSentence('Tu as vu le dragon ?', charsetFor(10))).toBe('tu as vu le dragon');
    expect(prepareSentence('Tu as vu le dragon ?', charsetFor(12))).toBe('Tu as vu le dragon ?');
    expect(prepareSentence("J'aime lire le soir.", charsetFor(8))).toBeNull();
  });

  it('insiste sur les touches fragiles', () => {
    const rng = makeRng(3);
    let k = train({}, [...charsetFor(7)].filter((c) => c !== 'p'), 20);
    k = record(k, 'p', false, null);
    const items = Array.from({ length: 30 }, () => pickWords(7, k, 8, rng)).flat();
    const withP = items.filter((w) => w.includes('p')).length / items.length;
    const base = wordPool(7).filter((w) => w.includes('p')).length / wordPool(7).length;
    expect(withP).toBeGreaterThan(base * 1.5);
  });

  it("l'éveil présente d'abord chaque nouvelle touche seule", () => {
    const seq = wakeSequence(['s', 'l'], train({}, ['f', 'j', ' '], 12), 1, makeRng(1));
    expect(seq.slice(0, 4)).toEqual(['s', 's', 's', 's']);
    expect(seq.slice(9, 13)).toEqual(['l', 'l', 'l', 'l']);
    expect(seq.every((c) => 'sljf'.includes(c))).toBe(true);
  });
});

describe('séance', () => {
  it('commence par l’éveil quand des touches sont inconnues', () => {
    const r = nextRound(0, {}, [], makeRng(1));
    expect(r.kind).toBe('eveil');
    expect(r.newKeys).toEqual(['f', 'j', ' ']);
  });

  it('alterne envol, écho et histoire quand le contenu le permet', () => {
    const k = train({}, [...charsetFor(8)], 5);
    const hist: RoundKind[] = [];
    const rng = makeRng(5);
    for (let i = 0; i < 6; i++) hist.push(nextRound(8, k, hist, rng).kind);
    expect(hist).toEqual(['envol', 'echo', 'histoire', 'envol', 'echo', 'histoire']);
  });

  it('un parcours complet simulé arrive au bout sans manche vide', () => {
    let keys: Record<string, KeyStat> = {};
    let stage = 0;
    const hist: RoundKind[] = [];
    const rng = makeRng(42);
    for (let i = 0; i < 400 && !(stage === STAGES.length - 1 && stageDone(keys, stage)); i++) {
      const r = nextRound(stage, keys, hist, rng);
      expect(r.items.length).toBeGreaterThan(0);
      hist.push(r.kind);
      for (const item of r.items) for (const ch of item) keys = record(keys, ch, true, 700);
      stage = advance(keys, stage);
    }
    expect(stage).toBe(STAGES.length - 1);
    expect(stageDone(keys, stage)).toBe(true);
  });
});

describe('sauvegarde', () => {
  it('répare une sauvegarde incomplète et rejette une sauvegarde invalide', () => {
    const p = newProfile('  Léa  ');
    expect(p.name).toBe('Léa');
    const s = parseSave({ version: 1, profiles: [{ id: 'x', name: 'A' }], current: 'x' });
    expect(s.profiles[0].settings.minutes).toBe(10);
    expect(s.profiles[0].keys).toEqual({});
    expect(parseSave({ version: 9 }).profiles).toEqual([]);
    expect(parseSave('n’importe quoi').profiles).toEqual([]);
  });
});
