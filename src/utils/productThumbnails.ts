import { HardwareVisualType } from '../types/spec';

const thumbnailCache = new Map<HardwareVisualType, string>();

/**
 * Renders a crisp 96x96 PNG data URL for any HardwareVisualType using HTML5 Canvas
 * so PDF schedules can embed template product images cleanly without external URL dependencies.
 */
export function getProductThumbnailDataUrl(visualType: HardwareVisualType): string {
  const cached = thumbnailCache.get(visualType);
  if (cached) return cached;

  if (typeof document === 'undefined') return '';

  const size = 192;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const s = size / 64; // scale from 64x64 coordinate space
  ctx.scale(s, s);

  // Studio background box
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.strokeRect(1, 1, 62, 62);

  const metalGrad = ctx.createLinearGradient(10, 10, 54, 54);
  metalGrad.addColorStop(0, '#F1F5F9');
  metalGrad.addColorStop(0.5, '#CBD5E1');
  metalGrad.addColorStop(1, '#94A3B8');

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const drawRect = (x: number, y: number, w: number, h: number, fill: string | CanvasGradient, stroke = true) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    if (stroke) ctx.strokeRect(x, y, w, h);
  };

  const drawCircle = (x: number, y: number, r: number, fill: string, stroke = true) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) ctx.stroke();
  };

  switch (visualType) {
    case 'lever-on-rose': {
      drawCircle(19, 32, 9.5, '#CBD5E1');
      drawCircle(19, 32, 4.5, '#94A3B8');
      drawRect(19, 29, 33, 4.5, metalGrad);
      drawRect(48, 29, 4, 8, metalGrad);
      break;
    }
    case 'lever-on-plate': {
      drawRect(13, 10, 16, 44, metalGrad);
      drawCircle(21, 25, 4, '#94A3B8');
      drawRect(21, 23, 31, 4, metalGrad);
      drawCircle(21, 39, 2.2, '#334155', false);
      break;
    }
    case 'straight-pull': {
      drawRect(20, 17, 14, 4.5, '#94A3B8');
      drawRect(20, 42.5, 14, 4.5, '#94A3B8');
      drawRect(34, 10, 7, 44, metalGrad);
      break;
    }
    case 'cranked-pull': {
      drawCircle(18, 18, 3, '#64748B');
      drawCircle(18, 46, 3, '#64748B');
      ctx.beginPath();
      ctx.moveTo(19, 18);
      ctx.lineTo(36, 14);
      ctx.moveTo(19, 46);
      ctx.lineTo(36, 50);
      ctx.lineWidth = 3.4;
      ctx.stroke();
      ctx.lineWidth = 1.6;
      drawRect(37, 10, 7, 44, metalGrad);
      break;
    }
    case 'flush-pull': {
      drawRect(20, 10, 24, 44, metalGrad);
      drawRect(25, 16, 14, 32, '#475569');
      drawRect(27, 18, 10, 28, '#1E293B', false);
      break;
    }
    case 'pull-on-plate': {
      drawRect(17, 9, 22, 46, metalGrad);
      ctx.beginPath();
      ctx.moveTo(28, 18);
      ctx.lineTo(45, 18);
      ctx.lineTo(45, 46);
      ctx.lineTo(28, 46);
      ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.lineWidth = 1.6;
      break;
    }
    case 'butt-hinge': {
      drawRect(12, 13, 16, 38, metalGrad);
      drawRect(36, 13, 16, 38, metalGrad);
      drawRect(29, 10, 6, 44, '#94A3B8');
      [20, 32, 44].forEach((y) => {
        drawCircle(20, y, 2, '#FFFFFF');
        drawCircle(44, y, 2, '#FFFFFF');
      });
      break;
    }
    case 'concealed-hinge': {
      drawRect(11, 14, 11, 36, metalGrad);
      drawRect(42, 14, 11, 36, metalGrad);
      ctx.beginPath();
      ctx.moveTo(22, 22);
      ctx.lineTo(42, 36);
      ctx.moveTo(22, 42);
      ctx.lineTo(42, 28);
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.lineWidth = 1.6;
      break;
    }
    case 'pivot-set': {
      drawRect(14, 12, 36, 8, metalGrad);
      drawRect(14, 22, 24, 7, '#94A3B8');
      drawRect(14, 36, 24, 7, '#94A3B8');
      drawRect(14, 45, 36, 8, metalGrad);
      drawCircle(22, 21, 2.2, '#475569');
      drawCircle(22, 44, 2.2, '#475569');
      break;
    }
    case 'mortise-lock': {
      drawRect(14, 10, 6, 44, '#94A3B8');
      drawRect(20, 15, 28, 34, metalGrad);
      drawRect(8, 20, 6, 6, '#64748B');
      drawRect(9, 34, 5, 9, '#64748B');
      drawRect(31, 21, 6, 6, '#FFFFFF');
      drawCircle(34, 36, 4, '#FFFFFF');
      break;
    }
    case 'deadbolt': {
      drawRect(15, 14, 6, 36, '#94A3B8');
      drawRect(21, 18, 24, 28, metalGrad);
      drawRect(7, 27, 8, 10, '#475569');
      drawCircle(33, 32, 6, '#FFFFFF');
      drawRect(31.5, 28, 3, 8, '#334155', false);
      break;
    }
    case 'euro-cylinder': {
      drawRect(12, 21, 40, 12, metalGrad);
      drawRect(25, 24, 14, 18, '#94A3B8');
      drawRect(29, 29, 6, 14, '#1E293B');
      break;
    }
    case 'thumbturn': {
      drawCircle(22, 32, 10, '#CBD5E1');
      drawRect(19.5, 24, 5, 16, '#64748B');
      drawCircle(44, 32, 9, '#CBD5E1');
      drawRect(40, 31, 8, 2, '#1E293B', false);
      break;
    }
    case 'flush-bolt': {
      drawRect(29, 8, 6, 11, '#64748B');
      drawRect(24, 19, 16, 36, metalGrad);
      drawRect(28, 25, 8, 22, '#475569');
      drawRect(29, 34, 6, 7, '#E2E8F0');
      break;
    }
    case 'overhead-closer': {
      drawRect(11, 15, 42, 5, '#94A3B8');
      drawRect(13, 33, 34, 13, metalGrad);
      ctx.beginPath();
      ctx.moveTo(28, 33);
      ctx.lineTo(45, 19);
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.lineWidth = 1.6;
      break;
    }
    case 'concealed-closer': {
      drawRect(15, 16, 34, 4, '#94A3B8');
      ctx.setLineDash([3, 2]);
      drawRect(10, 26, 44, 10, metalGrad);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(32, 26);
      ctx.lineTo(42, 20);
      ctx.stroke();
      break;
    }
    case 'floor-spring': {
      drawRect(13, 24, 38, 18, metalGrad);
      drawCircle(23, 33, 4.5, '#475569');
      break;
    }
    case 'panic-bar': {
      drawRect(10, 23, 8, 18, '#475569');
      drawRect(46, 25, 8, 14, '#475569');
      drawRect(18, 27, 28, 10, metalGrad);
      drawRect(22, 29.5, 20, 5, '#16A34A', false);
      break;
    }
    case 'panic-pad': {
      drawRect(14, 18, 36, 28, '#475569');
      drawRect(19, 22, 26, 20, metalGrad);
      drawRect(22, 29, 20, 6, '#16A34A', false);
      break;
    }
    case 'kickplate': {
      drawRect(10, 20, 44, 24, metalGrad);
      drawCircle(14, 24, 1.2, '#475569', false);
      drawCircle(50, 24, 1.2, '#475569', false);
      drawCircle(14, 40, 1.2, '#475569', false);
      drawCircle(50, 40, 1.2, '#475569', false);
      break;
    }
    case 'push-plate': {
      drawRect(21, 11, 22, 42, metalGrad);
      ctx.beginPath();
      ctx.moveTo(26, 28);
      ctx.lineTo(38, 28);
      ctx.moveTo(26, 33);
      ctx.lineTo(38, 33);
      ctx.stroke();
      break;
    }
    case 'vision-frame': {
      drawRect(20, 10, 24, 44, '#94A3B8');
      drawRect(24, 14, 16, 36, '#E0F2FE');
      ctx.strokeStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(26, 26);
      ctx.lineTo(36, 16);
      ctx.moveTo(26, 36);
      ctx.lineTo(38, 24);
      ctx.stroke();
      ctx.strokeStyle = '#334155';
      break;
    }
    case 'drop-seal': {
      drawRect(10, 22, 44, 11, metalGrad);
      drawRect(13, 33, 38, 6, '#1E293B');
      break;
    }
    case 'door-stop': {
      ctx.beginPath();
      ctx.moveTo(12, 44);
      ctx.lineTo(52, 44);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(32, 44, 14, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = metalGrad;
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'electric-strike': {
      drawRect(20, 10, 12, 44, metalGrad);
      drawRect(23, 23, 6, 16, '#1E293B');
      ctx.strokeStyle = '#1D4ED8';
      drawRect(32, 19, 16, 24, '#DBEAFE');
      ctx.strokeStyle = '#334155';
      break;
    }
    case 'maglock': {
      drawRect(10, 18, 44, 14, metalGrad);
      drawRect(16, 22, 24, 5, '#1E293B', false);
      drawRect(13, 36, 38, 8, '#94A3B8');
      break;
    }
    case 'card-reader': {
      drawRect(21, 11, 22, 42, '#1E293B');
      drawRect(26, 16, 12, 3, '#38BDF8', false);
      ctx.strokeStyle = '#94A3B8';
      ctx.beginPath();
      ctx.arc(32, 38, 6, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
      ctx.strokeStyle = '#334155';
      break;
    }
    case 'sliding-hook-lock': {
      drawRect(16, 11, 6, 42, '#94A3B8');
      drawRect(22, 16, 26, 32, metalGrad);
      drawRect(9, 22, 7, 5, '#475569');
      drawCircle(35, 32, 5.5, '#FFFFFF');
      drawRect(33.5, 28.5, 3, 7, '#334155', false);
      break;
    }
    case 'sliding-track-manual': {
      drawRect(8, 15, 48, 9, metalGrad);
      drawCircle(20, 24, 3, '#64748B');
      drawCircle(44, 24, 3, '#64748B');
      drawRect(14, 33, 36, 14, '#E2E8F0');
      drawRect(28, 50, 8, 4, '#475569');
      break;
    }
    case 'sliding-operator-auto': {
      drawRect(8, 12, 48, 15, metalGrad);
      drawRect(12, 15.5, 12, 8, '#1E293B');
      drawCircle(48, 19.5, 3, '#475569');
      drawRect(13, 32, 18, 18, '#E0F2FE');
      drawRect(33, 32, 18, 18, '#E0F2FE');
      break;
    }
    case 'sliding-track-telescopic': {
      drawRect(8, 13, 48, 11, metalGrad);
      drawRect(12, 28, 22, 22, '#CBD5E1');
      drawRect(28, 32, 24, 20, '#E0F2FE');
      break;
    }
    case 'sliding-sensor': {
      drawRect(14, 18, 36, 12, '#1E293B');
      drawCircle(44, 24, 1.5, '#16A34A', false);
      ctx.strokeStyle = '#2563EB';
      ctx.fillStyle = '#DBEAFE';
      ctx.beginPath();
      ctx.moveTo(24, 33);
      ctx.lineTo(16, 49);
      ctx.lineTo(48, 49);
      ctx.lineTo(40, 33);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#334155';
      break;
    }
    case 'sliding-program-switch': {
      drawRect(16, 12, 32, 40, metalGrad);
      drawRect(21, 17, 22, 10, '#1E293B');
      drawRect(23, 20, 18, 4, '#38BDF8', false);
      drawCircle(32, 39, 6.5, '#FFFFFF');
      break;
    }
  }

  const dataUrl = canvas.toDataURL('image/png');
  thumbnailCache.set(visualType, dataUrl);
  return dataUrl;
}
