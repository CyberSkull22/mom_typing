import type { ShopItem, MascotType } from '../../core/types';

/**
 * Shop catalog — all unlockable items.
 *
 * Pricing philosophy:
 * - Cheap items (10-30 coins) = hooks for first-time purchases
 * - Medium (50-100) = regular rewards for weekly engagement
 * - Expensive (200-500) = aspirational targets driving long-term play
 *
 * Medical consideration:
 * - The child should feel "rich" fast enough to stay motivated,
 *   but items shouldn't be so cheap that progression feels empty.
 * - A 2-star session ≈ 15 coins ⇒ ~2 sessions unlock a cheap item.
 */
export const SHOP_ITEMS: ShopItem[] = [
  // ── Mascot types (unlock new companions) ──
  {
    id: 'mascot-robot',
    name: 'Robot',
    description: 'Un robot rigolo comme mascotte',
    category: 'accessory',
    icon: '🤖',
    price: 100,
  },
  {
    id: 'mascot-dragon',
    name: 'Dragon',
    description: 'Un dragon courageux',
    category: 'accessory',
    icon: '🐉',
    price: 200,
    requiredLevel: 5,
  },
  {
    id: 'mascot-owl',
    name: 'Hibou',
    description: 'Un hibou sage',
    category: 'accessory',
    icon: '🦉',
    price: 150,
  },
  {
    id: 'mascot-bunny',
    name: 'Lapin',
    description: 'Un lapin tout doux',
    category: 'accessory',
    icon: '🐰',
    price: 100,
  },

  // ── Hats ──
  { id: 'hat-crown', name: 'Couronne', description: 'Un roi du clavier !', category: 'hat', icon: '👑', price: 50 },
  { id: 'hat-cap', name: 'Casquette', description: 'Style urbain', category: 'hat', icon: '🧢', price: 30 },
  { id: 'hat-wizard', name: 'Chapeau de sorcier', description: 'Magie !', category: 'hat', icon: '🎩', price: 80 },
  { id: 'hat-party', name: 'Chapeau de fête', description: 'C\'est la fête !', category: 'hat', icon: '🎉', price: 25 },

  // ── Accessories ──
  { id: 'acc-sunglasses', name: 'Lunettes de soleil', description: 'Trop cool', category: 'accessory', icon: '🕶️', price: 40 },
  { id: 'acc-bowtie', name: 'Nœud papillon', description: 'Chic !', category: 'accessory', icon: '🎀', price: 35 },
  { id: 'acc-star', name: 'Étoile', description: 'Brillant', category: 'accessory', icon: '✨', price: 60 },

  // ── Backgrounds ──
  {
    id: 'bg-space',
    name: 'Fond étoilé',
    description: 'Tape dans l\'espace',
    category: 'background',
    icon: '🌌',
    price: 150,
  },
  {
    id: 'bg-ocean',
    name: 'Fond océan',
    description: 'Plongée profonde',
    category: 'background',
    icon: '🌊',
    price: 150,
  },
  {
    id: 'bg-forest',
    name: 'Fond forêt',
    description: 'Au cœur de la nature',
    category: 'background',
    icon: '🌲',
    price: 150,
  },

  // ── Keyboard skins ──
  {
    id: 'kb-rainbow',
    name: 'Clavier arc-en-ciel',
    description: 'Toutes les couleurs',
    category: 'keyboard-skin',
    icon: '🌈',
    price: 120,
  },
  {
    id: 'kb-gold',
    name: 'Clavier doré',
    description: 'Luxe absolu',
    category: 'keyboard-skin',
    icon: '🏆',
    price: 300,
    requiredLevel: 10,
  },
];

export function getShopItemById(id: string): ShopItem | undefined {
  return SHOP_ITEMS.find((i) => i.id === id);
}

// Map mascot unlockable items → mascot types
export const MASCOT_ITEM_TO_TYPE: Record<string, MascotType> = {
  'mascot-robot': 'robot',
  'mascot-dragon': 'dragon',
  'mascot-owl': 'owl',
  'mascot-bunny': 'bunny',
};
