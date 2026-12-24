// Demonstration pricing convention (not a market exchange-rate quote).
export const DISPLAY_RATE = 0.1;
export function formatAmount(rand, currency = 'ZAR') {
  if (!Number.isFinite(Number(rand))) throw new RangeError('Invalid amount');
  const usd = currency === 'USD';
  const value = Number(rand) * (usd ? DISPLAY_RATE : 1);
  // Cents only when there are any: $49.90 for a price, $13,500 for a calculator total.
  const cents = usd && Math.round(value * 100) % 100 !== 0 ? 2 : 0;
  return (
    (usd ? '$' : 'R') +
    new Intl.NumberFormat('en-US', {
      minimumFractionDigits: cents,
      maximumFractionDigits: cents,
    }).format(value)
  );
}
