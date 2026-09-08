import { describe, it, expect } from 'vitest';
import {
  getKeyConfig,
  getFingerForKey,
  getKeyColor,
  getFingerColor,
  AZERTY_LAYOUT,
  FINGER_COLORS,
} from '../keyboardMap';

describe('AZERTY_LAYOUT', () => {
  it('contient 27 touches (26 lettres + espace)', () => {
    expect(AZERTY_LAYOUT).toHaveLength(27);
  });

  it('chaque touche a un doigt, une ligne et une colonne', () => {
    for (const kc of AZERTY_LAYOUT) {
      expect(kc.key).toBeTruthy();
      expect(kc.finger).toBeTruthy();
      expect(typeof kc.row).toBe('number');
      expect(typeof kc.col).toBe('number');
    }
  });
});

describe('getKeyConfig', () => {
  it('retourne la config pour une touche connue', () => {
    const config = getKeyConfig('f');
    expect(config).toBeDefined();
    expect(config!.finger).toBe('left-index');
    expect(config!.row).toBe(2);
    expect(config!.col).toBe(3);
  });

  it('est insensible à la casse', () => {
    expect(getKeyConfig('A')).toEqual(getKeyConfig('a'));
  });

  it('retourne undefined pour une touche inconnue', () => {
    expect(getKeyConfig('$')).toBeUndefined();
  });

  it('retourne la config pour l\'espace', () => {
    const config = getKeyConfig(' ');
    expect(config).toBeDefined();
    expect(config!.finger).toBe('thumb');
  });
});

describe('getFingerForKey', () => {
  it('retourne le bon doigt pour les touches home row', () => {
    expect(getFingerForKey('q')).toBe('left-pinky');
    expect(getFingerForKey('s')).toBe('left-ring');
    expect(getFingerForKey('d')).toBe('left-middle');
    expect(getFingerForKey('f')).toBe('left-index');
    expect(getFingerForKey('j')).toBe('right-index');
    expect(getFingerForKey('k')).toBe('right-middle');
    expect(getFingerForKey('l')).toBe('right-ring');
    expect(getFingerForKey('m')).toBe('right-pinky');
  });

  it('retourne right-index par défaut pour une touche inconnue', () => {
    expect(getFingerForKey('$')).toBe('right-index');
  });
});

describe('getFingerColor', () => {
  it('retourne une couleur pour chaque doigt', () => {
    const fingers = Object.keys(FINGER_COLORS) as Array<keyof typeof FINGER_COLORS>;
    for (const finger of fingers) {
      const color = getFingerColor(finger);
      expect(color).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});

describe('getKeyColor', () => {
  it('retourne la couleur du doigt correspondant', () => {
    // 'f' est left-index, dont la couleur est #53a8ff
    expect(getKeyColor('f')).toBe('#53a8ff');
  });

  it('retourne gris pour une touche inconnue', () => {
    expect(getKeyColor('$')).toBe('#888888');
  });
});
