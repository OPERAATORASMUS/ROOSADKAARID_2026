export function setupFabricPrint() {
  const canvas = document.querySelector<HTMLCanvasElement>('.fabric-print')!;
  const context = canvas.getContext('2d')!;
  const matrix = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  function draw() {
    const bounds = canvas.getBoundingClientRect();
    const width = Math.min(780, Math.max(1, Math.round(bounds.width * 1.3)));
    const height = Math.round(width / 0.95);
    canvas.width = width;
    canvas.height = height;
    context.fillStyle = '#100d12';
    context.fillRect(0, 0, width, height);

    for (let y = -height * 0.15; y < height * 1.1; y += 3) {
      for (let x = 0; x < width; x += 2) {
        const u = x / width;
        const v = y / height;
        const relief = Math.sin(u * 7 + v * 3) * 0.12 + Math.sin(u * 15 - v * 5) * 0.035;
        const atY = y + relief * height;
        const fold = (Math.sin(u * 9 + v * 4 + relief * 12) + 1) / 2;
        const threshold = matrix[(Math.floor(y / 3 + 1000) % 4) * 4 + Math.floor(x / 2) % 4] / 16;
        const shade = Math.min(1, Math.floor(fold * 4 + threshold) / 4);
        const slit = Math.abs(v - (0.78 - u * 0.45)) < 0.04;
        const r = slit ? 30 + shade * 35 : 80 + shade * 175;
        const g = slit ? 45 + shade * 40 : 10 + shade * 34;
        const b = slit ? 110 + shade * 145 : 70 + shade * 90;
        context.fillStyle = `rgb(${r} ${g} ${b})`;
        context.fillRect(x, atY, 1.2, 1.3);
      }
    }
  }

  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  draw();
  return () => observer.disconnect();
}
