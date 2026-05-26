import { INVENTORY } from './inventory';

/**
 * Deterministic pseudo-random number generator (mulberry32).
 * Ensures per-store inventories stay stable within a session
 * and across hot-reloads, given the same seed.
 */
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generate a store-specific inventory variant.
 * - ~75-85% of items are kept (simulating different stock assortments).
 * - Stock levels are randomly adjusted (0.3x – 1.5x of original).
 * - Some items deliberately set to stock 0 (out of stock at this store).
 */
function generateStoreInventory(seed, guaranteedItemIds = []) {
  const rng = mulberry32(seed);
  const guaranteedSet = new Set(guaranteedItemIds);

  return INVENTORY
    .filter((item) => guaranteedSet.has(item.id) || rng() > 0.15)
    .map((item) => {
      const stockMultiplier = 0.3 + rng() * 1.2;
      const outOfStockChance = rng() < 0.08;

      // Guaranteed items always stay in stock
      if (guaranteedSet.has(item.id)) {
        return {
          ...item,
          stock: Math.max(1, Math.round(item.stock * stockMultiplier)),
        };
      }

      return {
        ...item,
        stock: outOfStockChance ? 0 : Math.max(1, Math.round(item.stock * stockMultiplier)),
      };
    });
}

/**
 * Items guaranteed to be available at Organic Greens (shop 4).
 * Ensures these are never filtered out or set to 0 stock.
 */
const ORGANIC_GREENS_GUARANTEED = [
  'i33',  // Everest Turmeric Powder
  'i105', // Paper Plates
  'i106', // Scrub Brush
  'i107', // Garlic Paste
  'i108', // Coriander Seeds
  'i109', // Tamarind
  'i110', // Red Chillies
  'i111', // Corn Seeds
  'i112', // Books / Notebook
  'i113', // Perfume
];

/**
 * STORE_INVENTORIES: Map of shopId → inventory array.
 * Shop '1' uses the master inventory.
 * Others get deterministic random variants.
 */
export const STORE_INVENTORIES = {
  '1': INVENTORY,
  '2': generateStoreInventory(42),
  '3': generateStoreInventory(137),
  '4': generateStoreInventory(256, ORGANIC_GREENS_GUARANTEED),
};

/**
 * Look up a specific store's inventory. Falls back to master.
 */
export function getStoreInventory(shopId) {
  return STORE_INVENTORIES[shopId] || INVENTORY;
}
