// Purchase prices are in USD; customer prices are stored as integer millimes.
export function gamingPriceMillimes(purchaseUsd: number | null | undefined): number | null {
  if (purchaseUsd == null || !Number.isFinite(purchaseUsd) || purchaseUsd <= 0) return null;
  // Round each customer unit price upward before multiplying by quantity.
  // Suppress floating-point noise at exact whole-dinar boundaries.
  return Math.ceil(Number((purchaseUsd * 3.7 + 5).toFixed(8))) * 1000;
}

export type GamingBasketItem = {
  gameId: string;
  gameName: string;
  tierLabel: string;
  region: string | null;
  quantity: number;
  priceMillimes: number | null;
};

export function gamingBasketTotal(items: GamingBasketItem[]) {
  return {
    millimes: items.reduce((total, item) => total + (item.priceMillimes ?? 0) * item.quantity, 0),
    unpricedQuantity: items.reduce((total, item) => total + (item.priceMillimes === null ? item.quantity : 0), 0),
  };
}

export type GamingPurchaseOffer = { usd: number; region: string; regionGroup?: string; sourceUrl: string; checkedAt: string };

// Global offers take priority even when a Europe offer is cheaper.
export function preferredGamingOffer(offers: GamingPurchaseOffer[] = []) {
  return ["Global", "Europe"].flatMap((region) => offers.filter((offer) => (offer.regionGroup ?? offer.region) === region && gamingPriceMillimes(offer.usd) !== null))[0] ?? null;
}
