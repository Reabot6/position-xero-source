// Public SVG reference, as recorded in the supplied saved HTML.
export const MARK_WIDTH = 1.06;
export const MARK_HEIGHT = (MARK_WIDTH * 88) / 100;
export const MARK_ASPECT = 100 / 88;
const normalize = (points, w, h) =>
  Object.freeze(
    points.map(([x, y]) => Object.freeze([(x - w / 2) / (w / 2), (y - h / 2) / (h / 2)])),
  );
export const MARK_OUTLINE = normalize(
  [
    [0, 0],
    [30, 0],
    [50, 30],
    [70, 0],
    [100, 0],
    [65, 44],
    [100, 88],
    [70, 88],
    [50, 58],
    [30, 88],
    [0, 88],
    [35, 44],
  ],
  100,
  88,
);
const OUTRO_OUTLINE = normalize(
  [
    [0, 0],
    [71, 0],
    [118.5, 70],
    [166, 0],
    [237, 0],
    [154, 103],
    [237, 206],
    [166, 206],
    [118.5, 136],
    [71, 206],
    [0, 206],
    [83, 103],
  ],
  237,
  206,
);
export function markPoints(halfSize = 1) {
  return MARK_OUTLINE.map(([x, y]) => [x * halfSize * MARK_WIDTH, y * halfSize * MARK_HEIGHT]);
}
export function outroPoints(halfSize = 1) {
  return OUTRO_OUTLINE.map(([x, y]) => [
    x * halfSize * MARK_WIDTH,
    (y * halfSize * MARK_WIDTH * 206) / 237,
  ]);
}
