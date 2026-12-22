export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export function fade(value, start, end) {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}

export function sceneProgress(scrollY, top, height, viewportHeight) {
  return clamp((scrollY - top) / Math.max(1, height - viewportHeight));
}

export function revenueEstimate(customerValue, leads, closePercent) {
  const customers = (leads * closePercent) / 100;
  const monthly = customerValue * customers;
  return { customers, monthly, yearly: monthly * 12 };
}
