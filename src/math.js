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

export function textureFrame(section, progress, project) {
  const service = section === 5;
  const phase = service ? clamp((progress * 6.4 - .6) / .8) : clamp(project, 0, 6);
  const index = service ? 7 + Math.min(1, Math.floor(phase)) : Math.min(6, Math.floor(phase));
  const first = service ? 7 : 0;
  const last = service ? 9 : 6;
  const fraction = phase % 1;
  return {
    index, fraction,
    next: Math.min(last, index + 1),
    previous: Math.max(first, index - (fraction > .5 ? 0 : 1)),
    following: Math.min(last, index + 2),
  };
}
