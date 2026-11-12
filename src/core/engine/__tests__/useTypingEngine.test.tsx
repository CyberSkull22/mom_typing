import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTypingEngine } from '../useTypingEngine';

function type(key: string, opts: KeyboardEventInit = {}) {
  act(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, code: `Key${key.toUpperCase()}`, ...opts }));
    window.dispatchEvent(new KeyboardEvent('keyup', { key, code: `Key${key.toUpperCase()}`, ...opts }));
  });
}

describe('useTypingEngine', () => {
  it('suit la frappe jusqu’à la fin du texte', () => {
    const { result } = renderHook(() => useTypingEngine('ab'));
    type('a');
    expect(result.current.position).toBe(1);
    expect(result.current.isComplete).toBe(false);
    type('b');
    expect(result.current.isComplete).toBe(true);
    expect(result.current.metrics?.accuracy).toBe(100);
  });

  it('enregistre la durée d’appui au relâchement', () => {
    const { result } = renderHook(() => useTypingEngine('ab'));
    type('a');
    expect(result.current.keystrokes[0].pressDuration).toBeTypeOf('number');
  });

  it('ignore les répétitions d’une touche maintenue', () => {
    const { result } = renderHook(() => useTypingEngine('abc'));
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA' }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', repeat: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', repeat: true }));
    });
    expect(result.current.keystrokes).toHaveLength(1);
  });

  it('ignore les raccourcis et les touches spéciales', () => {
    const { result } = renderHook(() => useTypingEngine('abc'));
    type('a', { ctrlKey: true });
    type('Shift');
    type('Enter');
    expect(result.current.keystrokes).toHaveLength(0);
  });

  it('garde `results` aligné sur la position après un Backspace', () => {
    const { result } = renderHook(() => useTypingEngine('abc'));
    type('x');
    expect(result.current.results).toEqual([false]);
    type('Backspace');
    expect(result.current.position).toBe(0);
    expect(result.current.results).toEqual([]);
    type('a');
    expect(result.current.results).toEqual([true]);
  });

  it('repart de zéro quand le texte cible change', () => {
    const { result, rerender } = renderHook(({ text }) => useTypingEngine(text), {
      initialProps: { text: 'ab' },
    });
    type('a');
    rerender({ text: 'cd' });
    expect(result.current.targetText).toBe('cd');
    expect(result.current.position).toBe(0);
    expect(result.current.keystrokes).toHaveLength(0);
  });

  it('reset() remet la session à zéro', () => {
    const { result } = renderHook(() => useTypingEngine('ab'));
    type('a');
    type('b');
    act(() => result.current.reset());
    expect(result.current.isComplete).toBe(false);
    expect(result.current.position).toBe(0);
  });
});
