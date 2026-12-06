import {
  DoorSpec,
  HardwareCatalogItem,
  HardwareSetItem,
  HardwareVisualType,
} from '../types/spec';
import {
  getCatalogItem,
  getDoorMaterialVisualStyle,
  getFinishMeta,
  isBiPartSlidingType,
  isDoubleActionType,
  isDoubleLeafType,
  isSlidingType,
  isTelescopicSlidingType,
} from './scheduleHelpers';

interface CalloutAnchor {
  code: string;
  name: string;
  qty: number;
  tx: number;
  ty: number;
}

/**
 * Picks a representative DoorSpec for previewing or exporting a Hardware Set
 * when no door is currently assigned in the schedule.
 */
export function getRepresentativeDoorForSet(
  setId: string,
  setCode: string,
  setName: string,
  items: HardwareSetItem[],
  doors: DoorSpec[],
  catalog: HardwareCatalogItem[]
): DoorSpec {
  const assigned = doors.find((d) => d.ironmongerySetId === setId);
  if (assigned) return assigned;

  const visuals = items
    .map((i) => getCatalogItem(i.catalogId, catalog)?.visualType)
    .filter((v): v is HardwareVisualType => Boolean(v));

  const hasTelescopic = visuals.includes('sliding-track-telescopic');
  const hasSliding = visuals.some(
    (v) =>
      v === 'sliding-track-manual' ||
      v === 'sliding-operator-auto' ||
      v === 'sliding-track-telescopic' ||
      v === 'sliding-hook-lock' ||
      v === 'sliding-sensor' ||
      v === 'sliding-program-switch'
  );

  if (hasTelescopic || hasSliding) {
    return {
      id: `preview-${setId}`,
      doorNumber: setCode || 'PREVIEW',
      typeMark: 'SET-PREVIEW',
      location: setName,
      level: 'Preview',
      doorType: hasTelescopic
        ? 'Sliding (Telescopic 2 Panel)'
        : 'Sliding (Sgl Panel)',
      handing: 'LH',
      width: hasTelescopic ? 1600 : 1000,
      height: 2200,
      doorMaterial: 'Alu and glass',
      finish: 'Satin Stainless Steel (SSS)',
      ironmongerySetId: setId,
      customItems: null,
    };
  }

  return {
    id: `preview-${setId}`,
    doorNumber: setCode || 'PREVIEW',
    typeMark: 'SET-PREVIEW',
    location: setName,
    level: 'Preview',
    doorType: 'Single',
    handing: 'LH',
    width: 926,
    height: 2100,
    doorMaterial: 'Timber',
    finish: 'Satin Stainless Steel (SSS)',
    ironmongerySetId: setId,
    customItems: null,
  };
}

/**
 * Renders a high-resolution, fully annotated architectural door elevation sheet
 * (dimension lines, material textures, detailed hardware symbols, mirrored double-leaf
 * hardware, and leader-line callout tags) to a PNG data URL.
 */
export function renderDoorElevationDataUrl(
  door: DoorSpec,
  items: HardwareSetItem[],
  catalog: HardwareCatalogItem[]
): string {
  if (typeof document === 'undefined') return '';

  const w = 640;
  const h = 390;
  const scale = 3; // 1920x1170 px (~300 DPI for A4 Portrait PDF & crisp retina web preview)
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.scale(scale, scale);

  // 1. Drafting Sheet Background & Subtle CAD Grid
  ctx.fillStyle = '#FBFCFD';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#E8EEF5';
  ctx.lineWidth = 0.6;
  for (let gx = 20; gx < w; gx += 20) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 20; gy < h; gy += 20) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  // Outer sheet border
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);

  const finish = getFinishMeta(door.finish);
  const mat = getDoorMaterialVisualStyle(door.doorMaterial);
  const isSliding = isSlidingType(door.doorType);
  const isBiPart = isBiPartSlidingType(door.doorType);
  const isTelescopic = isTelescopicSlidingType(door.doorType);
  const isDouble = isDoubleLeafType(door.doorType) || door.handing === 'Double';
  const isDoubleAction = isDoubleActionType(door.doorType);
  const isOneAndHalf = door.doorType === 'Double (1,5)';
  const hingesLeft = door.handing === 'LH' || door.handing === 'LHR';
  const slidesRight = door.handing === 'LH' || door.handing === 'LHR';

  // Top Architectural Header Strip
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(1, 1, w - 2, 22);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, 23);
  ctx.lineTo(w, 23);
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.font = '700 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    `FRONT ELEVATION · ${door.doorNumber} · ${door.doorType.toUpperCase()} (${door.handing})`,
    12,
    14.5
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#475569';
  ctx.fillText(
    `${door.width} × ${door.height} MM · ${door.doorMaterial.toUpperCase()}`,
    w - 12,
    14.5
  );

  // Proportional Door Geometry centered between left/right callout columns (162..478)
  const leafDrawH = 260;
  const ratio = door.width / Math.max(door.height, 1200);
  const maxDrawW = isSliding && !isBiPart ? 186 : 228;
  const leafDrawW = Math.min(maxDrawW, Math.max(90, Math.round(leafDrawH * ratio)));
  const pocketRunW = isSliding && !isBiPart ? Math.min(64, Math.round(leafDrawW * 0.44)) : 0;
  const centerX =
    isSliding && !isBiPart
      ? slidesRight
        ? 320 - Math.round(pocketRunW * 0.35)
        : 320 + Math.round(pocketRunW * 0.35)
      : 320;
  const doorLeft = centerX - leafDrawW / 2;
  const doorRight = centerX + leafDrawW / 2;
  const doorTop = 68;
  const doorBottom = doorTop + leafDrawH;
  const frameT = mat.isFrameless ? 0 : 10;

  const primaryLeafW = isOneAndHalf ? Math.round(leafDrawW * 0.67) : leafDrawW / 2;
  const secondaryLeafW = leafDrawW - primaryLeafW;
  const meetingX = isDouble ? doorLeft + primaryLeafW : centerX;

  // 2. Dimension Lines & Finished Floor Line (FFL)
  // Top Width Dimension
  const dimTopY = 39;
  ctx.save();
  ctx.strokeStyle = '#94A3B8';
  ctx.fillStyle = '#334155';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(doorLeft, dimTopY - 4);
  ctx.lineTo(doorLeft, doorTop - frameT - 4);
  ctx.moveTo(doorRight, dimTopY - 4);
  ctx.lineTo(doorRight, doorTop - frameT - 4);
  ctx.moveTo(doorLeft, dimTopY);
  ctx.lineTo(doorRight, dimTopY);
  // End ticks
  ctx.moveTo(doorLeft - 2.5, dimTopY + 2.5);
  ctx.lineTo(doorLeft + 2.5, dimTopY - 2.5);
  ctx.moveTo(doorRight - 2.5, dimTopY + 2.5);
  ctx.lineTo(doorRight + 2.5, dimTopY - 2.5);
  ctx.stroke();

  ctx.fillStyle = '#FBFCFD';
  ctx.fillRect(centerX - 24, dimTopY - 6, 48, 12);
  ctx.fillStyle = '#334155';
  ctx.font = '600 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${door.width} mm`, centerX, dimTopY + 3);
  ctx.restore();

  // Left Height Dimension
  const dimLeftX =
    doorLeft - (isSliding && !isBiPart && !slidesRight ? pocketRunW + 22 : frameT + 20);
  ctx.save();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(dimLeftX - 4, doorTop);
  ctx.lineTo(doorLeft - frameT - 4, doorTop);
  ctx.moveTo(dimLeftX - 4, doorBottom);
  ctx.lineTo(doorLeft - frameT - 4, doorBottom);
  ctx.moveTo(dimLeftX, doorTop);
  ctx.lineTo(dimLeftX, doorBottom);
  ctx.moveTo(dimLeftX - 2.5, doorTop + 2.5);
  ctx.lineTo(dimLeftX + 2.5, doorTop - 2.5);
  ctx.moveTo(dimLeftX - 2.5, doorBottom + 2.5);
  ctx.lineTo(dimLeftX + 2.5, doorBottom - 2.5);
  ctx.stroke();

  ctx.translate(dimLeftX - 6, doorTop + leafDrawH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#334155';
  ctx.font = '600 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${door.height} mm`, 0, 0);
  ctx.restore();

  // Finished Floor Line (FFL) + ground hatch
  const fflLeft = Math.min(doorLeft - 36, dimLeftX - 10);
  const fflRight = Math.max(doorRight + 36, isSliding && !isBiPart && slidesRight ? doorRight + pocketRunW + 24 : doorRight + 36);
  ctx.save();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(fflLeft, doorBottom);
  ctx.lineTo(fflRight, doorBottom);
  ctx.stroke();

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 0.7;
  for (let hx = fflLeft + 6; hx < fflRight - 4; hx += 10) {
    ctx.beginPath();
    ctx.moveTo(hx, doorBottom);
    ctx.lineTo(hx - 4, doorBottom + 5);
    ctx.stroke();
  }
  ctx.fillStyle = '#64748B';
  ctx.font = '600 7.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('FFL ±0.000', fflLeft, doorBottom + 13);
  ctx.restore();

  // 3. Outer Frame / Sliding Track & Travel Pocket
  if (isSliding) {
    if (!mat.isFrameless) {
      ctx.fillStyle = mat.frame;
      ctx.strokeStyle = mat.frameStroke;
      ctx.lineWidth = 1.3;
      ctx.fillRect(
        doorLeft - frameT,
        doorTop - frameT,
        leafDrawW + frameT * 2,
        leafDrawH + frameT
      );
      ctx.strokeRect(
        doorLeft - frameT,
        doorTop - frameT,
        leafDrawW + frameT * 2,
        leafDrawH + frameT
      );
    }

    const trackX = isBiPart
      ? doorLeft - 36
      : slidesRight
      ? doorLeft - 10
      : doorLeft - pocketRunW - 8;
    const trackW = isBiPart ? leafDrawW + 72 : leafDrawW + pocketRunW + 18;
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.1;
    ctx.fillRect(trackX, doorTop - 13, trackW, 10);
    ctx.strokeRect(trackX, doorTop - 13, trackW, 10);

    if (isTelescopic) {
      ctx.beginPath();
      ctx.moveTo(trackX + 3, doorTop - 8);
      ctx.lineTo(trackX + trackW - 3, doorTop - 8);
      ctx.stroke();
    }

    if (!isBiPart) {
      ctx.save();
      ctx.fillStyle = 'rgba(226, 232, 240, 0.30)';
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 0.9;
      ctx.setLineDash([4, 3]);
      const px = slidesRight ? doorRight + 4 : doorLeft - pocketRunW - 4;
      ctx.fillRect(px, doorTop, pocketRunW, leafDrawH);
      ctx.strokeRect(px, doorTop, pocketRunW, leafDrawH);
      ctx.restore();
    }
  } else if (!mat.isFrameless) {
    ctx.fillStyle = mat.frame;
    ctx.strokeStyle = mat.frameStroke;
    ctx.lineWidth = 1.3;
    ctx.fillRect(
      doorLeft - frameT,
      doorTop - frameT,
      leafDrawW + frameT * 2,
      leafDrawH + frameT
    );
    ctx.strokeRect(
      doorLeft - frameT,
      doorTop - frameT,
      leafDrawW + frameT * 2,
      leafDrawH + frameT
    );
    // Architrave corner mitre lines
    ctx.strokeStyle = mat.frameStroke;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(doorLeft - frameT, doorTop - frameT);
    ctx.lineTo(doorLeft, doorTop);
    ctx.moveTo(doorRight + frameT, doorTop - frameT);
    ctx.lineTo(doorRight, doorTop);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(doorLeft - 8, doorTop - 2);
    ctx.lineTo(doorRight + 8, doorTop - 2);
    ctx.stroke();
  }

  // Helper to clip & draw diagonal glass reflection hatching
  const drawGlassHatch = (gx: number, gy: number, gw: number, gh: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(gx, gy, gw, gh);
    ctx.clip();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
    ctx.lineWidth = 0.9;
    const step = 12;
    for (let d = -gh; d < gw + gh; d += step) {
      ctx.beginPath();
      ctx.moveTo(gx + d, gy);
      ctx.lineTo(gx + d - gh, gy + gh);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Helper to clip & draw subtle timber wood grain lines
  const drawTimberGrain = (tx: number, ty: number, tw: number, th: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(tx + 2, ty + 2, tw - 4, th - 4);
    ctx.clip();
    ctx.strokeStyle = mat.grain;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 0.65;
    for (let x = tx + 6; x < tx + tw - 4; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, ty + 2);
      ctx.lineTo(x, ty + th - 2);
      ctx.stroke();
    }
    ctx.restore();
  };

  // 4. Door Leaf(s)
  const leaves = isTelescopic
    ? slidesRight
      ? [
          { x: doorLeft, w: Math.round(leafDrawW * 0.54), yOffset: 0 },
          {
            x: doorLeft + Math.round(leafDrawW * 0.44),
            w: leafDrawW - Math.round(leafDrawW * 0.44),
            yOffset: 2,
          },
        ]
      : [
          {
            x: doorLeft + Math.round(leafDrawW * 0.46),
            w: leafDrawW - Math.round(leafDrawW * 0.46),
            yOffset: 0,
          },
          { x: doorLeft, w: Math.round(leafDrawW * 0.56), yOffset: 2 },
        ]
    : isDouble
    ? [
        { x: doorLeft, w: primaryLeafW, yOffset: 0 },
        { x: meetingX, w: secondaryLeafW, yOffset: 0 },
      ]
    : [{ x: doorLeft, w: leafDrawW, yOffset: 0 }];

  leaves.forEach((leaf, idx) => {
    const ly = doorTop + leaf.yOffset;
    const lh = leafDrawH - leaf.yOffset;
    if (door.doorMaterial === 'Alu and glass') {
      const stile = Math.max(10, Math.min(16, leaf.w * 0.14));
      ctx.fillStyle = '#64748B';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.3;
      ctx.fillRect(leaf.x, ly, leaf.w, lh);
      ctx.strokeRect(leaf.x, ly, leaf.w, lh);

      const gx = leaf.x + stile;
      const gy = ly + 13;
      const gw = Math.max(10, leaf.w - stile * 2);
      const gh = lh - 34;
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(gx, gy, gw, gh);
      drawGlassHatch(gx, gy, gw, gh);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(gx, gy, gw, gh);
    } else if (door.doorMaterial === 'Frameless Glass') {
      ctx.fillStyle = 'rgba(236, 254, 255, 0.88)';
      ctx.fillRect(leaf.x, ly, leaf.w, lh);
      drawGlassHatch(leaf.x, ly, leaf.w, lh);
      ctx.strokeStyle = '#0E7490';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(leaf.x, ly, leaf.w, lh);
      if (!isSliding) {
        const px = idx === 0 ? leaf.x + 3 : leaf.x + leaf.w - 21;
        ctx.fillStyle = finish.hex;
        ctx.strokeStyle = finish.stroke;
        ctx.lineWidth = 0.9;
        ctx.fillRect(px, ly + 2, 18, 8);
        ctx.strokeRect(px, ly + 2, 18, 8);
        ctx.fillRect(px, doorBottom - 10, 18, 8);
        ctx.strokeRect(px, doorBottom - 10, 18, 8);
      }
    } else if (door.doorMaterial === 'UPVC') {
      const stile = Math.max(10, Math.min(15, leaf.w * 0.16));
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.3;
      ctx.fillRect(leaf.x, ly, leaf.w, lh);
      ctx.strokeRect(leaf.x, ly, leaf.w, lh);

      const gx = leaf.x + stile;
      const gy = ly + 12;
      const gw = Math.max(10, leaf.w - stile * 2);
      const gh = lh * 0.44;
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(gx, gy, gw, gh);
      drawGlassHatch(gx, gy, gw, gh);
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(gx, gy, gw, gh);

      ctx.fillStyle = '#F1F5F9';
      ctx.fillRect(gx, ly + 20 + gh, gw, lh * 0.34);
      ctx.strokeStyle = '#94A3B8';
      ctx.strokeRect(gx, ly + 20 + gh, gw, lh * 0.34);
    } else {
      // Timber, Fire, Acoustic
      ctx.fillStyle = mat.leaf;
      ctx.strokeStyle = mat.stroke;
      ctx.lineWidth = 1.3;
      ctx.fillRect(leaf.x, ly, leaf.w, lh);
      drawTimberGrain(leaf.x, ly, leaf.w, lh);
      ctx.strokeRect(leaf.x, ly, leaf.w, lh);

      if (mat.hasFireCore) {
        ctx.save();
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 0.85;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(leaf.x + 3.5, ly + 3.5, leaf.w - 7, lh - 7);
        ctx.restore();
      }
      if (mat.hasAcousticSeal) {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.strokeRect(leaf.x + 3.5, ly + 3.5, leaf.w - 7, lh - 7);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(leaf.x + 2, doorBottom - 4.5, leaf.w - 4, 4);
      }
    }
  });

  // 5. Swing Triangles OR Sliding Direction Arrows
  const hingeX = hingesLeft ? doorLeft : doorRight;
  const lockX = isSliding
    ? isBiPart
      ? meetingX
      : slidesRight
      ? doorLeft
      : doorRight
    : hingesLeft
    ? doorRight
    : doorLeft;

  if (isSliding) {
    const drawArrow = (ax: number, ay: number, dir: 'left' | 'right', len = 34) => {
      const half = len / 2;
      const tipX = dir === 'right' ? ax + half : ax - half;
      const wingX = dir === 'right' ? tipX - 6 : tipX + 6;
      ctx.save();
      ctx.strokeStyle = '#1D4ED8';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(ax - half, ay);
      ctx.lineTo(ax + half, ay);
      ctx.moveTo(wingX, ay - 4.5);
      ctx.lineTo(tipX, ay);
      ctx.lineTo(wingX, ay + 4.5);
      ctx.stroke();
      ctx.restore();
    };

    if (isBiPart) {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(meetingX, doorTop);
      ctx.lineTo(meetingX, doorBottom);
      ctx.stroke();
      drawArrow(doorLeft + primaryLeafW / 2, doorTop + leafDrawH / 2, 'left', 32);
      drawArrow(meetingX + secondaryLeafW / 2, doorTop + leafDrawH / 2, 'right', 32);
    } else if (isTelescopic) {
      const dir = slidesRight ? 'right' : 'left';
      const interlockX = slidesRight
        ? doorLeft + Math.round(leafDrawW * 0.44)
        : doorLeft + Math.round(leafDrawW * 0.56);
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(interlockX, doorTop);
      ctx.lineTo(interlockX, doorBottom);
      ctx.stroke();
      drawArrow(doorLeft + leafDrawW * 0.25, doorTop + leafDrawH * 0.46, dir, 28);
      drawArrow(doorLeft + leafDrawW * 0.74, doorTop + leafDrawH * 0.54, dir, 30);
    } else {
      drawArrow(centerX, doorTop + leafDrawH / 2, slidesRight ? 'right' : 'left', 38);
    }
  } else {
    ctx.save();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 0.85;
    ctx.setLineDash([4, 3]);
    if (isDouble) {
      ctx.strokeStyle = '#334155';
      ctx.setLineDash([]);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(meetingX, doorTop);
      ctx.lineTo(meetingX, doorBottom);
      ctx.stroke();

      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 0.85;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(doorLeft, doorTop);
      ctx.lineTo(meetingX, doorTop + leafDrawH / 2);
      ctx.lineTo(doorLeft, doorBottom);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(doorRight, doorTop);
      ctx.lineTo(meetingX, doorTop + leafDrawH / 2);
      ctx.lineTo(doorRight, doorBottom);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(hingeX, doorTop);
      ctx.lineTo(lockX, doorTop + leafDrawH / 2);
      ctx.lineTo(hingeX, doorBottom);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (isDoubleAction) {
    ctx.save();
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineWidth = 1.3;
    const pivots = isDouble
      ? [doorLeft + primaryLeafW / 2, meetingX + secondaryLeafW / 2]
      : [centerX];
    pivots.forEach((ax) => {
      const py = doorBottom + 11;
      ctx.beginPath();
      ctx.moveTo(ax - 12, py);
      ctx.lineTo(ax + 12, py);
      ctx.moveTo(ax - 8, py - 3);
      ctx.lineTo(ax - 12, py);
      ctx.lineTo(ax - 8, py + 3);
      ctx.moveTo(ax + 8, py - 3);
      ctx.lineTo(ax + 12, py);
      ctx.lineTo(ax + 8, py + 3);
      ctx.stroke();
    });
    ctx.fillStyle = '#1D4ED8';
    ctx.font = '700 7px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DOUBLE ACTION PIVOT', centerX, doorBottom + 23);
    ctx.restore();
  }

  // 6. Detailed Hardware Drawing + Callout Anchor Recording
  const leverY = doorTop + leafDrawH * 0.52;
  const handleDir = isSliding
    ? isBiPart
      ? -1
      : slidesRight
      ? 1
      : -1
    : hingesLeft || isDouble
    ? -1
    : 1;

  const fillStrokeRect = (
    x: number,
    y: number,
    rw: number,
    rh: number,
    fill = finish.hex,
    stroke = finish.stroke,
    radius = 0
  ) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.95;
    if (radius > 0 && typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(x, y, rw, rh, radius);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillRect(x, y, rw, rh);
      ctx.strokeRect(x, y, rw, rh);
    }
  };

  const drawCustomSymbolAt = (
    visualType: HardwareVisualType,
    px: number,
    py: number,
    dirSign: number,
    itemScale = 1
  ) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(itemScale, itemScale);
    switch (visualType) {
      case 'lever-on-rose':
        ctx.fillStyle = finish.hex;
        ctx.strokeStyle = finish.stroke;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        fillStrokeRect(0, -1.8, dirSign * 16, 3.6, finish.hex, finish.stroke, 1);
        break;
      case 'lever-on-plate':
        fillStrokeRect(-5, -14, 10, 32, finish.hex, finish.stroke, 1.5);
        ctx.fillStyle = finish.stroke;
        ctx.beginPath();
        ctx.arc(0, -4, 2.5, 0, Math.PI * 2);
        ctx.fill();
        fillStrokeRect(0, -5.5, dirSign * 16, 3.5, finish.hex, finish.stroke, 1);
        break;
      case 'straight-pull':
      case 'cranked-pull':
        fillStrokeRect(-2.5, -28, 5, 56, finish.hex, finish.stroke, 2.5);
        if (visualType === 'cranked-pull') {
          ctx.strokeStyle = finish.stroke;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-2.5, -20);
          ctx.lineTo(dirSign * -6, -20);
          ctx.moveTo(-2.5, 20);
          ctx.lineTo(dirSign * -6, 20);
          ctx.stroke();
        }
        break;
      case 'flush-pull':
        fillStrokeRect(-4.5, -14, 9, 28, finish.hex, finish.stroke, 1.5);
        fillStrokeRect(-2.5, -10, 5, 20, '#334155', '#334155', 1);
        break;
      case 'pull-on-plate':
        fillStrokeRect(-5.5, -22, 11, 44, finish.hex, finish.stroke, 1.5);
        fillStrokeRect(-2, -16, 4, 32, '#E2E8F0', finish.stroke, 2);
        break;
      case 'push-plate':
        fillStrokeRect(-5.5, -18, 11, 36, finish.hex, finish.stroke, 1.5);
        break;
      case 'butt-hinge':
      case 'concealed-hinge':
        fillStrokeRect(-2.5, -7, 5, 14, finish.hex, finish.stroke, 1);
        break;
      case 'pivot-set':
        fillStrokeRect(-7, -3, 14, 6, finish.hex, finish.stroke, 1);
        break;
      case 'mortise-lock':
      case 'deadbolt':
      case 'euro-cylinder':
      case 'thumbturn':
      case 'sliding-hook-lock':
        fillStrokeRect(-2, -14, 4, 28, finish.hex, finish.stroke);
        ctx.fillStyle = finish.hex;
        ctx.strokeStyle = finish.stroke;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(dirSign * 4, 7, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      case 'flush-bolt':
        fillStrokeRect(-2, -7, 4, 14, finish.hex, finish.stroke);
        break;
      case 'overhead-closer':
      case 'concealed-closer':
        fillStrokeRect(-20, -4, 40, 9, finish.hex, finish.stroke, 1.5);
        fillStrokeRect(-24, -10, 48, 3.5, finish.hex, finish.stroke, 1);
        ctx.strokeStyle = finish.stroke;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(16, -9);
        ctx.stroke();
        break;
      case 'floor-spring':
        fillStrokeRect(-11, -2.5, 22, 5, finish.hex, finish.stroke, 1);
        break;
      case 'panic-bar':
        fillStrokeRect(-32, -4, 64, 8, finish.hex, finish.stroke, 1.5);
        break;
      case 'panic-pad':
        fillStrokeRect(-8, -8, 16, 16, finish.hex, finish.stroke, 1.5);
        fillStrokeRect(-5.5, -3.5, 11, 7, '#16A34A', '#16A34A', 1);
        break;
      case 'kickplate':
        fillStrokeRect(-32, -9, 64, 18, finish.hex, finish.stroke, 1);
        break;
      case 'vision-frame':
        fillStrokeRect(-10, -34, 20, 68, '#E0F2FE', finish.stroke, 1.5);
        drawGlassHatch(-9, -33, 18, 66);
        break;
      case 'drop-seal':
        fillStrokeRect(-32, -1.5, 64, 3, '#1E293B', '#1E293B');
        break;
      case 'door-stop':
        ctx.fillStyle = finish.hex;
        ctx.strokeStyle = finish.stroke;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 2, 5.5, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      case 'electric-strike':
        fillStrokeRect(-2, -9, 4, 18, '#2563EB', '#1E3A8A');
        break;
      case 'maglock':
        fillStrokeRect(-16, -6, 32, 6, finish.hex, finish.stroke, 1);
        fillStrokeRect(-13, 1, 26, 4.5, '#94A3B8', finish.stroke, 1);
        break;
      case 'card-reader':
        fillStrokeRect(-4.5, -11, 9, 22, '#0F172A', '#334155', 1.5);
        fillStrokeRect(-2, -7, 4, 2.5, '#38BDF8', '#38BDF8');
        break;
      case 'sliding-track-manual':
        fillStrokeRect(-36, -5, 72, 6, finish.hex, finish.stroke, 1);
        break;
      case 'sliding-operator-auto':
        fillStrokeRect(-40, -9, 80, 12, finish.hex, finish.stroke, 1.5);
        fillStrokeRect(-16, -6, 32, 6, '#1E293B', '#1E293B', 1);
        break;
      case 'sliding-track-telescopic':
        fillStrokeRect(-40, -7, 80, 9, finish.hex, finish.stroke, 1);
        break;
      case 'sliding-sensor':
        fillStrokeRect(-16, -4, 32, 7, '#0F172A', '#334155', 1.5);
        fillStrokeRect(-10, -2, 20, 2.5, '#38BDF8', '#38BDF8');
        break;
      case 'sliding-program-switch':
        fillStrokeRect(-6, -9, 12, 18, '#FFFFFF', '#334155', 1.5);
        ctx.beginPath();
        ctx.arc(0, -1, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.stroke();
        break;
    }
    ctx.restore();
  };

  const callouts: CalloutAnchor[] = [];
  const pushCallout = (cat: HardwareCatalogItem, qty: number, tx: number, ty: number) => {
    callouts.push({ code: cat.code, name: cat.name, qty, tx, ty });
  };

  for (const entry of items) {
    const cat = getCatalogItem(entry.catalogId, catalog);
    if (!cat) continue;
    const customPos = entry.placement || cat.placement;
    const mirror = isDouble && entry.quantity >= 2;

    if (customPos) {
      const cx = doorLeft + (customPos.anchorX / 100) * leafDrawW;
      const cy = doorTop + (customPos.anchorY / 100) * leafDrawH;
      const sc = customPos.scale || 1;
      drawCustomSymbolAt(cat.visualType, cx, cy, handleDir, sc);
      if (mirror) {
        const frac =
          cx <= meetingX
            ? (cx - doorLeft) / Math.max(1, primaryLeafW)
            : (doorRight - cx) / Math.max(1, secondaryLeafW);
        const mx =
          cx <= meetingX
            ? doorRight - frac * secondaryLeafW
            : doorLeft + frac * primaryLeafW;
        drawCustomSymbolAt(cat.visualType, mx, cy, -handleDir, sc);
      }
      pushCallout(cat, entry.quantity, cx, cy);
      continue;
    }

    switch (cat.visualType) {
      case 'butt-hinge':
      case 'concealed-hinge': {
        const rawPerLeaf =
          isDouble && entry.quantity >= 4
            ? Math.round(entry.quantity / 2)
            : entry.quantity;
        const count = Math.min(4, Math.max(2, rawPerLeaf));
        const pcts =
          count === 2
            ? [0.1, 0.88]
            : count === 3
            ? [0.09, 0.48, 0.88]
            : [0.08, 0.22, 0.52, 0.88];
        const xs = isDouble ? [doorLeft - 2.5, doorRight - 2.5] : [hingeX - 2.5];
        const isConcealed = cat.visualType === 'concealed-hinge';
        xs.forEach((hx) => {
          pcts.forEach((p) => {
            const hy = doorTop + leafDrawH * p - 6;
            ctx.save();
            if (isConcealed) ctx.setLineDash([2, 1]);
            fillStrokeRect(hx, hy, 5, 12, finish.hex, finish.stroke, 1);
            if (!isConcealed) {
              ctx.strokeStyle = finish.stroke;
              ctx.lineWidth = 0.7;
              ctx.beginPath();
              ctx.moveTo(hx, hy + 4);
              ctx.lineTo(hx + 5, hy + 4);
              ctx.moveTo(hx, hy + 8);
              ctx.lineTo(hx + 5, hy + 8);
              ctx.stroke();
            }
            ctx.restore();
          });
        });
        pushCallout(cat, entry.quantity, xs[0] + 2.5, doorTop + leafDrawH * pcts[0]);
        break;
      }
      case 'pivot-set': {
        const pairs = isDouble
          ? [doorLeft + 2, doorRight - 14]
          : [hingesLeft ? doorLeft + 2 : doorRight - 14];
        pairs.forEach((px) => {
          fillStrokeRect(px, doorTop + 2, 12, 6, finish.hex, finish.stroke, 1);
          fillStrokeRect(px, doorBottom - 8, 12, 6, finish.hex, finish.stroke, 1);
        });
        pushCallout(cat, entry.quantity, pairs[0] + 6, doorTop + 5);
        break;
      }
      case 'overhead-closer':
      case 'concealed-closer': {
        const concealed = cat.visualType === 'concealed-closer';
        const cw = isDouble ? Math.min(42, Math.max(24, primaryLeafW - 18)) : 42;
        const cx = isDouble ? doorLeft + 10 : hingesLeft ? doorLeft + 10 : doorRight - 10 - cw;
        ctx.save();
        if (concealed) ctx.setLineDash([3, 2]);
        fillStrokeRect(
          cx,
          doorTop + 4,
          cw,
          9,
          concealed ? 'transparent' : finish.hex,
          finish.stroke,
          1.5
        );
        ctx.restore();
        fillStrokeRect(cx - 4, doorTop - 6, cw + 12, 4, finish.hex, finish.stroke, 1);
        // Articulated closer arm
        ctx.strokeStyle = finish.stroke;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx + cw * 0.46, doorTop + 4);
        ctx.lineTo(cx + cw * 0.92, doorTop - 4);
        ctx.stroke();

        if (mirror) {
          const mcw = Math.min(42, Math.max(24, secondaryLeafW - 18));
          const mcx = doorRight - 10 - mcw;
          ctx.save();
          if (concealed) ctx.setLineDash([3, 2]);
          fillStrokeRect(
            mcx,
            doorTop + 4,
            mcw,
            9,
            concealed ? 'transparent' : finish.hex,
            finish.stroke,
            1.5
          );
          ctx.restore();
          fillStrokeRect(mcx - 8, doorTop - 6, mcw + 12, 4, finish.hex, finish.stroke, 1);
          ctx.strokeStyle = finish.stroke;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(mcx + mcw * 0.54, doorTop + 4);
          ctx.lineTo(mcx + mcw * 0.08, doorTop - 4);
          ctx.stroke();
        }
        pushCallout(cat, entry.quantity, cx + cw / 2, doorTop + 8);
        break;
      }
      case 'maglock': {
        let tx = centerX;
        if (mirror) {
          const mw = Math.min(32, Math.max(18, secondaryLeafW - 12));
          fillStrokeRect(meetingX - mw - 5, doorTop - 8, mw, 6, finish.hex, finish.stroke, 1);
          fillStrokeRect(meetingX - mw - 2, doorTop + 2, mw - 6, 4.5, '#94A3B8', finish.stroke, 1);
          fillStrokeRect(meetingX + 5, doorTop - 8, mw, 6, finish.hex, finish.stroke, 1);
          fillStrokeRect(meetingX + 8, doorTop + 2, mw - 6, 4.5, '#94A3B8', finish.stroke, 1);
          tx = meetingX - mw / 2 - 5;
        } else {
          const mx = isDouble ? meetingX - 18 : hingesLeft ? doorRight - 40 : doorLeft + 4;
          fillStrokeRect(mx, doorTop - 8, 36, 6, finish.hex, finish.stroke, 1);
          fillStrokeRect(mx + 3, doorTop + 2, 30, 4.5, '#94A3B8', finish.stroke, 1);
          tx = mx + 18;
        }
        pushCallout(cat, entry.quantity, tx, doorTop - 5);
        break;
      }
      case 'vision-frame': {
        const vpW = Math.min(24, (isDouble ? primaryLeafW : leafDrawW) * 0.24);
        const vpH = leafDrawH * 0.55;
        const vpX = isDouble
          ? meetingX - vpW - 12
          : hingesLeft
          ? doorRight - vpW - 15
          : doorLeft + 15;
        const vpY = doorTop + 22;
        fillStrokeRect(vpX, vpY, vpW, vpH, '#E0F2FE', finish.stroke, 1.5);
        drawGlassHatch(vpX + 1, vpY + 1, vpW - 2, vpH - 2);
        if (mirror && secondaryLeafW >= vpW + 18) {
          fillStrokeRect(meetingX + 12, vpY, vpW, vpH, '#E0F2FE', finish.stroke, 1.5);
          drawGlassHatch(meetingX + 13, vpY + 1, vpW - 2, vpH - 2);
        }
        pushCallout(cat, entry.quantity, vpX + vpW / 2, vpY + vpH * 0.35);
        break;
      }
      case 'kickplate': {
        const kw1 = isDouble ? Math.max(14, primaryLeafW - 6) : leafDrawW - 6;
        fillStrokeRect(doorLeft + 3, doorBottom - 20, kw1, 17, finish.hex, finish.stroke, 1);
        if (mirror) {
          fillStrokeRect(
            meetingX + 3,
            doorBottom - 20,
            Math.max(14, secondaryLeafW - 6),
            17,
            finish.hex,
            finish.stroke,
            1
          );
        }
        pushCallout(cat, entry.quantity, doorLeft + 3 + kw1 / 2, doorBottom - 11);
        break;
      }
      case 'drop-seal': {
        const sw1 = isDouble ? Math.max(14, primaryLeafW - 4) : leafDrawW - 4;
        fillStrokeRect(doorLeft + 2, doorBottom - 3.5, sw1, 3.5, '#1E293B', '#1E293B');
        if (mirror) {
          fillStrokeRect(
            meetingX + 2,
            doorBottom - 3.5,
            Math.max(14, secondaryLeafW - 4),
            3.5,
            '#1E293B',
            '#1E293B'
          );
        }
        pushCallout(cat, entry.quantity, doorLeft + 2 + sw1 / 2, doorBottom - 2);
        break;
      }
      case 'floor-spring': {
        const fx = isDouble || hingesLeft ? doorLeft + 5 : doorRight - 27;
        fillStrokeRect(fx, doorBottom + 1, 22, 5, finish.hex, finish.stroke, 1);
        if (mirror) {
          fillStrokeRect(doorRight - 27, doorBottom + 1, 22, 5, finish.hex, finish.stroke, 1);
        }
        pushCallout(cat, entry.quantity, fx + 11, doorBottom + 3.5);
        break;
      }
      case 'mortise-lock':
      case 'deadbolt':
      case 'euro-cylinder':
      case 'thumbturn':
      case 'sliding-hook-lock': {
        const lockOnLeft = isSliding ? slidesRight && !isDouble : !hingesLeft && !isDouble;
        const lx = isDouble ? meetingX - 8 : lockOnLeft ? doorLeft + 5 : doorRight - 10;
        const plateX = isDouble ? meetingX - 2.5 : lockOnLeft ? doorLeft : doorRight - 3.5;
        fillStrokeRect(plateX, leverY - 10, 3.5, 30, finish.hex, finish.stroke);
        ctx.fillStyle = finish.hex;
        ctx.strokeStyle = finish.stroke;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(lx + 2.5, leverY + 13, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Keyhole slot
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(lx + 1.8, leverY + 11.5, 1.4, 3);
        if (mirror) {
          fillStrokeRect(meetingX, leverY - 10, 3.5, 30, finish.hex, finish.stroke);
          ctx.fillStyle = finish.hex;
          ctx.beginPath();
          ctx.arc(meetingX + 5.5, leverY + 13, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(meetingX + 4.8, leverY + 11.5, 1.4, 3);
        }
        pushCallout(cat, entry.quantity, lx + 2.5, leverY + 13);
        break;
      }
      case 'flush-bolt': {
        const bx = isDouble ? meetingX + 4 : lockX - 3.5;
        fillStrokeRect(bx, doorTop + 5, 3.5, 11, finish.hex, finish.stroke, 1);
        fillStrokeRect(bx, doorBottom - 16, 3.5, 11, finish.hex, finish.stroke, 1);
        pushCallout(cat, entry.quantity, bx + 1.8, doorTop + 10);
        break;
      }
      case 'lever-on-rose': {
        const lockOnRight = isSliding ? !slidesRight : hingesLeft;
        const hx = isDouble ? meetingX - 10 : lockOnRight ? doorRight - 10 : doorLeft + 10;
        ctx.fillStyle = finish.hex;
        ctx.strokeStyle = finish.stroke;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(hx, leverY, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        fillStrokeRect(hx, leverY - 1.8, handleDir * 16, 3.6, finish.hex, finish.stroke, 1);
        if (mirror) {
          const mhx = meetingX + 10;
          ctx.beginPath();
          ctx.arc(mhx, leverY, 4.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          fillStrokeRect(mhx, leverY - 1.8, 16, 3.6, finish.hex, finish.stroke, 1);
        }
        pushCallout(cat, entry.quantity, hx, leverY);
        break;
      }
      case 'lever-on-plate': {
        const lockOnRight = isSliding ? !slidesRight : hingesLeft;
        const px = isDouble ? meetingX - 15 : lockOnRight ? doorRight - 15 : doorLeft + 5;
        fillStrokeRect(px, leverY - 11, 10, 32, finish.hex, finish.stroke, 1.5);
        ctx.fillStyle = finish.stroke;
        ctx.beginPath();
        ctx.arc(px + 5, leverY - 2, 2.4, 0, Math.PI * 2);
        ctx.fill();
        fillStrokeRect(px + 5, leverY - 3.6, handleDir * 16, 3.6, finish.hex, finish.stroke, 1);
        if (mirror) {
          const mpx = meetingX + 5;
          fillStrokeRect(mpx, leverY - 11, 10, 32, finish.hex, finish.stroke, 1.5);
          ctx.fillStyle = finish.stroke;
          ctx.beginPath();
          ctx.arc(mpx + 5, leverY - 2, 2.4, 0, Math.PI * 2);
          ctx.fill();
          fillStrokeRect(mpx + 5, leverY - 3.6, 16, 3.6, finish.hex, finish.stroke, 1);
        }
        pushCallout(cat, entry.quantity, px + 5, leverY);
        break;
      }
      case 'straight-pull':
      case 'cranked-pull': {
        const isCranked = cat.visualType === 'cranked-pull';
        const lockOnRight = isSliding ? !slidesRight : hingesLeft;
        const px = isDouble ? meetingX - 13 : lockOnRight ? doorRight - 13 : doorLeft + 8;
        fillStrokeRect(px + (isCranked ? -1.5 : 0), leverY - 30, 4.5, 60, finish.hex, finish.stroke, 2.2);
        if (isCranked) {
          ctx.strokeStyle = finish.stroke;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(px - 1.5, leverY - 21);
          ctx.lineTo(px + 3, leverY - 21);
          ctx.moveTo(px - 1.5, leverY + 21);
          ctx.lineTo(px + 3, leverY + 21);
          ctx.stroke();
        }
        if (mirror) {
          fillStrokeRect(
            meetingX + 8.5 + (isCranked ? 1.5 : 0),
            leverY - 30,
            4.5,
            60,
            finish.hex,
            finish.stroke,
            2.2
          );
        }
        pushCallout(cat, entry.quantity, px + 2.2, leverY);
        break;
      }
      case 'flush-pull': {
        const lockOnRight = isSliding ? !slidesRight : hingesLeft;
        const px = isDouble ? meetingX - 15 : lockOnRight ? doorRight - 15 : doorLeft + 5;
        fillStrokeRect(px, leverY - 14, 9, 28, finish.hex, finish.stroke, 1.5);
        fillStrokeRect(px + 2, leverY - 10, 5, 20, '#334155', '#334155', 1);
        if (mirror) {
          fillStrokeRect(meetingX + 6, leverY - 14, 9, 28, finish.hex, finish.stroke, 1.5);
          fillStrokeRect(meetingX + 8, leverY - 10, 5, 20, '#334155', '#334155', 1);
        }
        pushCallout(cat, entry.quantity, px + 4.5, leverY);
        break;
      }
      case 'pull-on-plate': {
        const lockOnRight = isSliding ? !slidesRight : hingesLeft;
        const px = isDouble ? meetingX - 17 : lockOnRight ? doorRight - 17 : doorLeft + 5;
        fillStrokeRect(px, leverY - 23, 11, 46, finish.hex, finish.stroke, 1.5);
        fillStrokeRect(px + 3.5, leverY - 16, 4, 32, '#E2E8F0', finish.stroke, 2);
        if (mirror) {
          fillStrokeRect(meetingX + 6, leverY - 23, 11, 46, finish.hex, finish.stroke, 1.5);
          fillStrokeRect(meetingX + 9.5, leverY - 16, 4, 32, '#E2E8F0', finish.stroke, 2);
        }
        pushCallout(cat, entry.quantity, px + 5.5, leverY);
        break;
      }
      case 'push-plate': {
        const lockOnRight = isSliding ? !slidesRight : hingesLeft;
        const px = isDouble ? meetingX - 17 : lockOnRight ? doorRight - 17 : doorLeft + 5;
        fillStrokeRect(px, leverY - 20, 11, 40, finish.hex, finish.stroke, 1.5);
        if (mirror) {
          fillStrokeRect(meetingX + 6, leverY - 20, 11, 40, finish.hex, finish.stroke, 1.5);
        }
        pushCallout(cat, entry.quantity, px + 5.5, leverY);
        break;
      }
      case 'panic-bar': {
        if (isDouble) {
          const bw = Math.max(16, primaryLeafW - 18);
          fillStrokeRect(doorLeft + 10, leverY - 4, bw, 8, finish.hex, finish.stroke, 1.5);
          fillStrokeRect(doorLeft + 10, leverY - 6, 7, 12, finish.stroke, finish.stroke, 1);
          fillStrokeRect(doorLeft + 10 + bw - 7, leverY - 6, 7, 12, finish.stroke, finish.stroke, 1);
          if (mirror) {
            const bw2 = Math.max(14, secondaryLeafW - 18);
            fillStrokeRect(meetingX + 8, leverY - 4, bw2, 8, finish.hex, finish.stroke, 1.5);
          }
          pushCallout(cat, entry.quantity, doorLeft + 10 + bw / 2, leverY);
        } else {
          const bw = leafDrawW - 22;
          fillStrokeRect(doorLeft + 11, leverY - 4, bw, 8, finish.hex, finish.stroke, 1.5);
          fillStrokeRect(doorLeft + 11, leverY - 6, 7, 12, finish.stroke, finish.stroke, 1);
          fillStrokeRect(doorLeft + 11 + bw - 7, leverY - 6, 7, 12, finish.stroke, finish.stroke, 1);
          pushCallout(cat, entry.quantity, centerX, leverY);
        }
        break;
      }
      case 'panic-pad': {
        const px = isDouble ? meetingX - 20 : hingesLeft ? doorRight - 20 : doorLeft + 5;
        fillStrokeRect(px, leverY - 8, 15, 16, finish.hex, finish.stroke, 1.5);
        fillStrokeRect(px + 2.5, leverY - 3.5, 10, 7, '#16A34A', '#16A34A', 1);
        if (mirror) {
          fillStrokeRect(meetingX + 5, leverY - 8, 15, 16, finish.hex, finish.stroke, 1.5);
          fillStrokeRect(meetingX + 7.5, leverY - 3.5, 10, 7, '#16A34A', '#16A34A', 1);
        }
        pushCallout(cat, entry.quantity, px + 7.5, leverY);
        break;
      }
      case 'electric-strike': {
        const ex = hingesLeft ? doorRight + 1 : doorLeft - 5;
        fillStrokeRect(ex, leverY - 9, 4, 18, '#2563EB', '#1E3A8A', 0.8);
        if (mirror) {
          fillStrokeRect(doorLeft - 5, leverY - 9, 4, 18, '#2563EB', '#1E3A8A', 0.8);
        }
        pushCallout(cat, entry.quantity, ex + 2, leverY);
        break;
      }
      case 'card-reader': {
        const rx = hingesLeft ? doorRight + 13 : doorLeft - 22;
        fillStrokeRect(rx, leverY - 18, 9, 22, '#0F172A', '#334155', 1.5);
        fillStrokeRect(rx + 2.5, leverY - 14, 4, 2.5, '#38BDF8', '#38BDF8');
        if (mirror) {
          fillStrokeRect(doorLeft - 22, leverY - 18, 9, 22, '#0F172A', '#334155', 1.5);
          fillStrokeRect(doorLeft - 19.5, leverY - 14, 4, 2.5, '#38BDF8', '#38BDF8');
        }
        pushCallout(cat, entry.quantity, rx + 4.5, leverY - 7);
        break;
      }
      case 'door-stop': {
        const sx1 = isDouble ? meetingX - 18 : lockX + (hingesLeft ? 12 : -22);
        ctx.fillStyle = finish.hex;
        ctx.strokeStyle = finish.stroke;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sx1 + 5, doorBottom, 5, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (mirror) {
          ctx.beginPath();
          ctx.arc(meetingX + 13, doorBottom, 5, Math.PI, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        pushCallout(cat, entry.quantity, sx1 + 5, doorBottom - 3);
        break;
      }
      case 'sliding-operator-auto': {
        const trackX = isBiPart
          ? doorLeft - 36
          : slidesRight
          ? doorLeft - 10
          : doorLeft - pocketRunW - 8;
        const trackW = isBiPart ? leafDrawW + 72 : leafDrawW + pocketRunW + 18;
        fillStrokeRect(trackX, doorTop - 16, trackW, 14, finish.hex, finish.stroke, 1.5);
        fillStrokeRect(centerX - 24, doorTop - 13, 48, 8, '#1E293B', '#1E293B', 1);
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.arc(centerX + 30, doorTop - 9, 2, 0, Math.PI * 2);
        ctx.fill();
        pushCallout(cat, entry.quantity, centerX, doorTop - 9);
        break;
      }
      case 'sliding-track-manual':
      case 'sliding-track-telescopic': {
        const isTel = cat.visualType === 'sliding-track-telescopic';
        const trackX = isBiPart
          ? doorLeft - 36
          : slidesRight
          ? doorLeft - 10
          : doorLeft - pocketRunW - 8;
        const trackW = isBiPart ? leafDrawW + 72 : leafDrawW + pocketRunW + 18;
        fillStrokeRect(
          trackX,
          doorTop - (isTel ? 14 : 12),
          trackW,
          isTel ? 11 : 8,
          finish.hex,
          finish.stroke,
          1.5
        );
        if (isTel) {
          ctx.strokeStyle = finish.stroke;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(trackX + 3, doorTop - 8.5);
          ctx.lineTo(trackX + trackW - 3, doorTop - 8.5);
          ctx.stroke();
        }
        fillStrokeRect(doorLeft + 12, doorTop - 4, 11, 8, '#E2E8F0', finish.stroke, 1);
        fillStrokeRect(doorRight - 23, doorTop - 4, 11, 8, '#E2E8F0', finish.stroke, 1);
        pushCallout(cat, entry.quantity, centerX, doorTop - 8);
        break;
      }
      case 'sliding-sensor': {
        fillStrokeRect(centerX - 16, doorTop - 22, 32, 7, '#0F172A', '#334155', 1.5);
        fillStrokeRect(centerX - 10, doorTop - 19.5, 20, 2.5, '#38BDF8', '#38BDF8');
        // Subtle dashed detection zone cone
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 0.8;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(centerX - 10, doorTop - 15);
        ctx.lineTo(centerX - 24, doorTop + 16);
        ctx.moveTo(centerX + 10, doorTop - 15);
        ctx.lineTo(centerX + 24, doorTop + 16);
        ctx.stroke();
        ctx.restore();
        pushCallout(cat, entry.quantity, centerX, doorTop - 18.5);
        break;
      }
      case 'sliding-program-switch': {
        const sx = isBiPart ? doorRight + 14 : slidesRight ? doorLeft - 24 : doorRight + 14;
        fillStrokeRect(sx, leverY - 18, 12, 18, '#FFFFFF', '#334155', 1.5);
        ctx.fillStyle = '#E2E8F0';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(sx + 6, leverY - 10, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.arc(sx + 6, leverY - 3.5, 1.3, 0, Math.PI * 2);
        ctx.fill();
        pushCallout(cat, entry.quantity, sx + 6, leverY - 9);
        break;
      }
    }
  }

  // 7. Architectural Callout Tags & Leader Lines (Left & Right Margin Columns)
  const visibleCallouts = callouts.slice(0, 10);
  const leftSide: CalloutAnchor[] = [];
  const rightSide: CalloutAnchor[] = [];

  visibleCallouts.forEach((c) => {
    if (c.tx < centerX - 4 && leftSide.length < 5) {
      leftSide.push(c);
    } else if (c.tx > centerX + 4 && rightSide.length < 5) {
      rightSide.push(c);
    } else if (leftSide.length <= rightSide.length && leftSide.length < 5) {
      leftSide.push(c);
    } else if (rightSide.length < 5) {
      rightSide.push(c);
    } else {
      leftSide.push(c);
    }
  });

  leftSide.sort((a, b) => a.ty - b.ty);
  rightSide.sort((a, b) => a.ty - b.ty);

  const drawCalloutColumn = (list: CalloutAnchor[], side: 'left' | 'right') => {
    const tagW = 140;
    const tagH = 26;
    const tagX = side === 'left' ? 12 : w - 12 - tagW;
    const startY = 58;
    const stepY = list.length > 4 ? 54 : 62;

    list.forEach((c, idx) => {
      const tagY = startY + idx * stepY;
      const anchorEdgeX = side === 'left' ? tagX + tagW : tagX;
      const elbowX = side === 'left' ? anchorEdgeX + 12 : anchorEdgeX - 12;
      const anchorY = tagY + tagH / 2;

      // Leader line
      ctx.save();
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 0.85;
      ctx.setLineDash([2.5, 2]);
      ctx.beginPath();
      ctx.moveTo(anchorEdgeX, anchorY);
      ctx.lineTo(elbowX, anchorY);
      ctx.lineTo(c.tx, c.ty);
      ctx.stroke();
      ctx.restore();

      // Target dot on hardware
      ctx.fillStyle = '#1D4ED8';
      ctx.beginPath();
      ctx.arc(c.tx, c.ty, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Callout card
      fillStrokeRect(tagX, tagY, tagW, tagH, '#FFFFFF', '#CBD5E1', 3);
      // Blue accent stripe
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(tagX, tagY + 1, 2.8, tagH - 2);

      // Quantity + Code
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${c.qty}× ${c.code}`, tagX + 7, tagY + 11);

      // Truncated Component Name
      ctx.fillStyle = '#475569';
      ctx.font = '500 7.8px ui-sans-serif, system-ui, -apple-system, sans-serif';
      const maxChars = 23;
      const label =
        c.name.length > maxChars ? `${c.name.slice(0, maxChars - 1)}…` : c.name;
      ctx.fillText(label, tagX + 7, tagY + 21);
    });
  };

  drawCalloutColumn(leftSide, 'left');
  drawCalloutColumn(rightSide, 'right');

  // 8. Bottom Specification Footer Strip
  const totalUnits = items.reduce((s, i) => s + i.quantity, 0);
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(1, h - 24, w - 2, 23);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, h - 24);
  ctx.lineTo(w, h - 24);
  ctx.stroke();

  // Finish swatch
  fillStrokeRect(12, h - 16.5, 9, 9, finish.hex, finish.stroke, 1.5);
  ctx.fillStyle = '#334155';
  ctx.font = '600 8.5px ui-sans-serif, system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Finish: ${door.finish}`, 26, h - 9);

  ctx.textAlign = 'right';
  ctx.font = '600 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = '#475569';
  ctx.fillText(
    `${items.length} COMPONENT${items.length === 1 ? '' : 'S'} · ${totalUnits} TOTAL UNITS`,
    w - 12,
    h - 9
  );

  return canvas.toDataURL('image/png');
}
