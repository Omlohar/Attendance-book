function rRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

let cachedLogoDataUrl: string | null = null;

export function getXdsLogoDataUrl(): string {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  if (typeof document === 'undefined') return '';

  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  rRect(ctx, 0, 0, 128, 128, 18);
  ctx.fill();

  const grad = ctx.createLinearGradient(0, 10, 0, 118);
  grad.addColorStop(0, '#f8fafc');
  grad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = grad;
  rRect(ctx, 8, 8, 112, 112, 14);
  ctx.fill();

  ctx.strokeStyle = '#0d2352';
  ctx.lineWidth = 8;
  rRect(ctx, 7, 7, 114, 114, 14);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 58px Arial, sans-serif';
  ctx.fillStyle = '#2c629a';
  ctx.fillText('X', 31, 61);
  ctx.fillText('S', 97, 61);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.strokeText('D', 64, 61);
  ctx.restore();

  ctx.fillStyle = '#0d2352';
  ctx.fillText('D', 64, 61);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(28, 97);
  ctx.lineTo(100, 97);
  ctx.lineTo(104, 102);
  ctx.lineTo(104, 117);
  ctx.lineTo(24, 117);
  ctx.lineTo(24, 102);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0d2352';
  ctx.font = 'bold 8.5px Arial, sans-serif';
  ctx.fillText('DIGITAL SOLUTION', 64, 108);

  cachedLogoDataUrl = c.toDataURL('image/png');
  return cachedLogoDataUrl;
}
