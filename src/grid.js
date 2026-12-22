export function drawGrid(W, H) {
  const grid = document.querySelector('#grid');
  const ctx = grid.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  grid.width = W * dpr;
  grid.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const step = Math.max(21, W / 46),
    bend = H * 0.07;
  const point = (x, y) => {
    const nx = (x - W / 2) / (W / 2);
    return [
      x + nx * nx * nx * W * 0.045 * Math.sin((y / H) * Math.PI),
      y + bend * (1 - nx * nx) * ((2 * y) / H - 1),
    ];
  };
  ctx.strokeStyle = 'rgba(154,177,184,.19)';
  ctx.lineWidth = 0.7;
  for (let x = -step; x < W + step; x += step) {
    ctx.beginPath();
    for (let y = -step; y <= H + step; y += 10) {
      const [a, b] = point(x, y);
      y === -step ? ctx.moveTo(a, b) : ctx.lineTo(a, b);
    }
    ctx.stroke();
  }
  for (let y = -step; y < H + step; y += step) {
    ctx.beginPath();
    for (let x = -step; x <= W + step; x += 10) {
      const [a, b] = point(x, y);
      x === -step ? ctx.moveTo(a, b) : ctx.lineTo(a, b);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(173,197,205,.42)';
  ctx.lineWidth = 0.7;
  for (let x = 40; x < W; x += W / 8)
    for (let y = 80; y < H; y += H / 5) {
      const [a, b] = point(x, y);
      ctx.beginPath();
      ctx.moveTo(a - 3, b);
      ctx.lineTo(a + 3, b);
      ctx.moveTo(a, b - 3);
      ctx.lineTo(a, b + 3);
      ctx.stroke();
    }
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(
    W / 2,
    H / 2,
    H * 0.25,
    W / 2,
    H / 2,
    Math.max(W, H) * 0.65,
  );
  mask.addColorStop(0, '#fff');
  mask.addColorStop(0.8, '#fff');
  mask.addColorStop(1, 'transparent');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
}
