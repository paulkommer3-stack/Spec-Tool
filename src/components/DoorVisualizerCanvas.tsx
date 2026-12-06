import React, { useRef, useState } from 'react';
import {
  DoorSpec,
  HardwareCatalogItem,
  HardwarePlacement,
  HardwareSetItem,
  HardwareVisualType,
  MountZone,
} from '../types/spec';
import {
  getCatalogItem,
  getDefaultPlacementForZone,
  getDoorMaterialVisualStyle,
  getFinishMeta,
  isBiPartSlidingType,
  isDoubleActionType,
  isDoubleLeafType,
  isSlidingType,
  isTelescopicSlidingType,
} from '../utils/scheduleHelpers';
import {
  Eye,
  EyeOff,
  Layers,
  Minus,
  Move,
  Pencil,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Trash2,
} from 'lucide-react';

interface DoorVisualizerCanvasProps {
  door: DoorSpec;
  items: HardwareSetItem[];
  catalog: HardwareCatalogItem[];
  draggedCatalogItem: HardwareCatalogItem | null;
  selectedCatalogId: string | null;
  onSelectCatalogItem: (catalogId: string | null) => void;
  onDropHardware: (catalogId: string, zone: MountZone) => void;
  onRemoveHardware: (catalogId: string) => void;
  onUpdateDoorHanding: (handing: DoorSpec['handing']) => void;
  onUpdateItemPlacement: (
    catalogId: string,
    placement: HardwarePlacement | undefined
  ) => void;
  onSavePlacementToProduct: (
    catalogId: string,
    placement: HardwarePlacement
  ) => void;
  onEditProduct: (item: HardwareCatalogItem) => void;
}

const ZONE_LABELS: Record<MountZone, string> = {
  top: 'Top Rail / Transom',
  'hinge-stile': 'Hinge Jamb',
  'lock-stile': 'Lock & Latch Stile',
  'middle-rail': 'Center Leaf / Vision',
  bottom: 'Threshold & Kick Zone',
  frame: 'Frame / Access Jamb',
};

function renderCenteredGlyph(
  visualType: HardwareVisualType,
  finishHex: string,
  finishStroke: string,
  dir: number
): React.ReactNode {
  switch (visualType) {
    case 'lever-on-rose':
      return (
        <g>
          <circle cx={0} cy={0} r={7} fill={finishHex} stroke={finishStroke} strokeWidth="1.2" />
          <path
            d={`M 0 -2 L ${dir * 24} -2 L ${dir * 24} 3 L 0 2 Z`}
            fill={finishHex}
            stroke={finishStroke}
            strokeWidth="1"
          />
        </g>
      );
    case 'lever-on-plate':
      return (
        <g>
          <rect x={-7} y={-22} width={14} height={48} rx="2" fill={finishHex} stroke={finishStroke} strokeWidth="1.1" />
          <circle cx={0} cy={-8} r={3.5} fill={finishStroke} />
          <path
            d={`M 0 -10 L ${dir * 24} -10 L ${dir * 24} -5 L 0 -6 Z`}
            fill={finishHex}
            stroke={finishStroke}
            strokeWidth="1"
          />
        </g>
      );
    case 'straight-pull':
    case 'cranked-pull':
      return (
        <g>
          <rect
            x={-3}
            y={-46}
            width={6}
            height={92}
            rx="3"
            fill={finishHex}
            stroke={finishStroke}
            strokeWidth="1.2"
          />
          {visualType === 'cranked-pull' && (
            <>
              <line x1={-3} y1={-32} x2={dir * -6} y2={-32} stroke={finishStroke} strokeWidth="2.2" />
              <line x1={-3} y1={32} x2={dir * -6} y2={32} stroke={finishStroke} strokeWidth="2.2" />
            </>
          )}
        </g>
      );
    case 'flush-pull':
      return (
        <g>
          <rect x={-6} y={-22} width={12} height={44} rx="2" fill={finishHex} stroke={finishStroke} strokeWidth="1.1" />
          <rect x={-3} y={-16} width={6} height={32} rx="1" fill="#334155" />
        </g>
      );
    case 'pull-on-plate':
      return (
        <g>
          <rect x={-8} y={-36} width={16} height={72} rx="2" fill={finishHex} stroke={finishStroke} strokeWidth="1" />
          <rect x={-3} y={-26} width={6} height={52} rx="3" fill="#E2E8F0" stroke={finishStroke} strokeWidth="1.1" />
        </g>
      );
    case 'push-plate':
      return (
        <rect x={-8} y={-28} width={16} height={56} rx="2" fill={finishHex} stroke={finishStroke} strokeWidth="1" />
      );
    case 'butt-hinge':
    case 'concealed-hinge':
      return (
        <rect
          x={-3}
          y={-9}
          width={6}
          height={18}
          rx={visualType === 'concealed-hinge' ? 1 : 2}
          fill={finishHex}
          stroke={finishStroke}
          strokeWidth="1"
          strokeDasharray={visualType === 'concealed-hinge' ? '2 1' : undefined}
        />
      );
    case 'pivot-set':
      return (
        <rect x={-9} y={-4} width={18} height={8} rx="1.5" fill={finishHex} stroke={finishStroke} strokeWidth="1" />
      );
    case 'mortise-lock':
    case 'deadbolt':
    case 'euro-cylinder':
    case 'thumbturn':
      return (
        <g>
          <rect x={-2} y={-22} width={4} height={44} fill={finishHex} stroke={finishStroke} strokeWidth="0.8" />
          <circle cx={dir * 5} cy={10} r={5} fill={finishHex} stroke={finishStroke} strokeWidth="1" />
          <rect x={dir * 5 - 1} y={8} width={2} height={4} rx="1" fill="#0F172A" />
        </g>
      );
    case 'flush-bolt':
      return (
        <rect x={-2} y={-10} width={4} height={20} rx="1" fill={finishHex} stroke={finishStroke} strokeWidth="0.9" />
      );
    case 'overhead-closer':
    case 'concealed-closer':
      return (
        <g>
          <rect
            x={-29}
            y={-5}
            width={58}
            height={13}
            rx="2"
            fill={visualType === 'concealed-closer' ? 'transparent' : finishHex}
            stroke={finishStroke}
            strokeWidth="1.2"
            strokeDasharray={visualType === 'concealed-closer' ? '3 2' : undefined}
          />
          <rect x={-35} y={-16} width={76} height={5} rx="1" fill={finishHex} stroke={finishStroke} strokeWidth="0.9" />
          <line x1={-1} y1={-5} x2={25} y2={-14} stroke={finishStroke} strokeWidth="2" />
        </g>
      );
    case 'floor-spring':
      return (
        <rect x={-15} y={-3} width={30} height={6} rx="1" fill={finishHex} stroke={finishStroke} strokeWidth="1" />
      );
    case 'panic-bar':
      return (
        <rect x={-46} y={-6} width={92} height={12} rx="2" fill={finishHex} stroke={finishStroke} strokeWidth="1.2" />
      );
    case 'panic-pad':
      return (
        <g>
          <rect x={-11} y={-12} width={22} height={24} rx="2" fill={finishHex} stroke={finishStroke} strokeWidth="1.2" />
          <rect x={-8} y={-5} width={16} height={10} rx="1" fill="#16A34A" />
        </g>
      );
    case 'kickplate':
      return (
        <rect
          x={-48}
          y={-13}
          width={96}
          height={26}
          rx="1"
          fill={finishHex}
          fillOpacity="0.85"
          stroke={finishStroke}
          strokeWidth="1"
        />
      );
    case 'vision-frame':
      return (
        <g>
          <rect x={-14} y={-55} width={28} height={110} rx="2" fill="#E0F2FE" stroke={finishStroke} strokeWidth="2.5" />
          <rect x={-14} y={-55} width={28} height={110} fill="url(#glassHatch)" />
        </g>
      );
    case 'drop-seal':
      return <rect x={-48} y={-2} width={96} height={4} fill="#1E293B" />;
    case 'door-stop':
      return (
        <path
          d="M -7 4 A 7 7 0 0 1 7 4 Z"
          fill={finishHex}
          stroke={finishStroke}
          strokeWidth="1.2"
        />
      );
    case 'electric-strike':
      return (
        <rect x={-2.5} y={-13} width={5} height={26} fill="#2563EB" stroke="#1E3A8A" strokeWidth="0.8" />
      );
    case 'maglock':
      return (
        <g>
          <rect x={-24} y={-10} width={48} height={9} rx="1.5" fill={finishHex} stroke={finishStroke} strokeWidth="1" />
          <rect x={-20} y={2} width={40} height={6} rx="1" fill="#94A3B8" stroke={finishStroke} strokeWidth="0.8" />
        </g>
      );
    case 'card-reader':
      return (
        <g>
          <rect x={-6} y={-16} width={12} height={32} rx="2" fill="#0F172A" stroke="#334155" strokeWidth="1" />
          <rect x={-2} y={-10} width={4} height={3} rx="1" fill="#38BDF8" />
        </g>
      );
    case 'sliding-hook-lock':
      return (
        <g>
          <rect x={-3} y={-20} width={6} height={40} rx="1" fill={finishHex} stroke={finishStroke} strokeWidth="1" />
          <circle cx={dir * 4} cy={8} r={4} fill={finishHex} stroke={finishStroke} strokeWidth="0.9" />
          <path d={`M ${dir * 3} -6 L ${dir * 9} -6 L ${dir * 9} -2`} fill="none" stroke={finishStroke} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'sliding-track-manual':
      return (
        <g>
          <rect x={-48} y={-10} width={96} height={7} rx="1.5" fill={finishHex} stroke={finishStroke} strokeWidth="1.1" />
          <rect x={-32} y={-3} width={12} height={9} rx="1" fill="#CBD5E1" stroke={finishStroke} strokeWidth="0.9" />
          <rect x={20} y={-3} width={12} height={9} rx="1" fill="#CBD5E1" stroke={finishStroke} strokeWidth="0.9" />
        </g>
      );
    case 'sliding-operator-auto':
      return (
        <g>
          <rect x={-52} y={-14} width={104} height={17} rx="2" fill={finishHex} stroke={finishStroke} strokeWidth="1.2" />
          <rect x={-20} y={-10} width={40} height={8} rx="1" fill="#1E293B" />
          <circle cx={38} cy={-5} r={2} fill="#22C55E" />
        </g>
      );
    case 'sliding-track-telescopic':
      return (
        <g>
          <rect x={-52} y={-13} width={104} height={12} rx="1.5" fill={finishHex} stroke={finishStroke} strokeWidth="1.1" />
          <line x1={-50} y1={-7} x2={50} y2={-7} stroke={finishStroke} strokeWidth="1" />
          <rect x={-34} y={-1} width={11} height={8} rx="1" fill="#CBD5E1" stroke={finishStroke} strokeWidth="0.9" />
          <rect x={16} y={-1} width={11} height={8} rx="1" fill="#CBD5E1" stroke={finishStroke} strokeWidth="0.9" />
        </g>
      );
    case 'sliding-sensor':
      return (
        <g>
          <rect x={-22} y={-7} width={44} height={10} rx="2" fill="#0F172A" stroke="#334155" strokeWidth="1" />
          <rect x={-14} y={-3} width={28} height={3} rx="1" fill="#38BDF8" />
        </g>
      );
    case 'sliding-program-switch':
      return (
        <g>
          <rect x={-8} y={-12} width={16} height={24} rx="2" fill="#FFFFFF" stroke="#334155" strokeWidth="1.1" />
          <circle cx={0} cy={-2} r={4.5} fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
          <line x1={0} y1={-2} x2={3} y2={-5} stroke="#1D4ED8" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx={0} cy={7} r={1.5} fill="#22C55E" />
        </g>
      );
  }
}

export const DoorVisualizerCanvas: React.FC<DoorVisualizerCanvasProps> = ({
  door,
  items,
  catalog,
  draggedCatalogItem,
  selectedCatalogId,
  onSelectCatalogItem,
  onDropHardware,
  onRemoveHardware,
  onUpdateDoorHanding,
  onUpdateItemPlacement,
  onSavePlacementToProduct,
  onEditProduct,
}) => {
  const [showCallouts, setShowCallouts] = useState(true);
  const [hoveredZone, setHoveredZone] = useState<MountZone | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [draggingPlacedId, setDraggingPlacedId] = useState<string | null>(null);
  const dragDepthRef = useRef(0);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const finish = getFinishMeta(door.finish);
  const isSliding = isSlidingType(door.doorType);
  const isBiPart = isBiPartSlidingType(door.doorType);
  const isTelescopic = isTelescopicSlidingType(door.doorType);
  const isDouble = isDoubleLeafType(door.doorType) || door.handing === 'Double';
  const isDoubleAction = isDoubleActionType(door.doorType);
  const isOneAndHalf = door.doorType === 'Double (1,5)';
  const hingesLeft = door.handing === 'LH' || door.handing === 'LHR';
  const slidesRight = door.handing === 'LH' || door.handing === 'LHR';

  // Elevation proportional geometry inside SVG viewBox 0 0 680 520
  const maxDrawH = 420;
  const maxDrawW = isSliding && !isBiPart ? 280 : 340;
  const ratio = door.width / Math.max(door.height, 1200);
  const leafDrawH = maxDrawH;
  const leafDrawW = Math.min(maxDrawW, Math.max(120, Math.round(leafDrawH * ratio)));

  const mat = getDoorMaterialVisualStyle(door.doorMaterial);
  const frameThickness = mat.isFrameless ? 0 : 14;
  const pocketRunW = isSliding && !isBiPart ? Math.min(95, Math.round(leafDrawW * 0.45)) : 0;
  const centerX =
    isSliding && !isBiPart
      ? slidesRight
        ? 340 - Math.round(pocketRunW * 0.35)
        : 340 + Math.round(pocketRunW * 0.35)
      : 340;
  const doorLeft = centerX - leafDrawW / 2;
  const doorRight = centerX + leafDrawW / 2;
  const doorTop = 58;
  const doorBottom = doorTop + leafDrawH;

  // Split X for Double / Bi-Part / Telescopic Doors
  const primaryLeafW = isOneAndHalf ? Math.round(leafDrawW * 0.67) : leafDrawW / 2;
  const secondaryLeafW = leafDrawW - primaryLeafW;
  const meetingX = isDouble ? doorLeft + primaryLeafW : centerX;

  // Resolve mounted items with dynamic catalog & effective placement
  const mountedItems = items
    .map((entry) => {
      const cat = getCatalogItem(entry.catalogId, catalog);
      if (!cat) return null;
      const effectivePlacement = entry.placement || cat.placement;
      return {
        ...entry,
        catalog: cat,
        effectivePlacement,
      };
    })
    .filter(
      (
        entry
      ): entry is HardwareSetItem & {
        catalog: HardwareCatalogItem;
        effectivePlacement: HardwarePlacement | undefined;
      } => Boolean(entry)
    );

  // Auto-placed items use contextual door-wide layout; custom-placed items render at exact coordinates
  const autoItems = mountedItems.filter((m) => !m.effectivePlacement);
  const customPlacedItems = mountedItems.filter((m) => Boolean(m.effectivePlacement));

  const hasVisual = (v: HardwareCatalogItem['visualType']) =>
    autoItems.find((m) => m.catalog.visualType === v);

  // Also render any secondary autoItems that share a visualType with an earlier autoItem at offset fallback
  const renderedAutoIds = new Set<string>();
  const claimAutoVisual = (v: HardwareCatalogItem['visualType']) => {
    const found = hasVisual(v);
    if (found) renderedAutoIds.add(found.catalog.id);
    return found;
  };

  const handleZoneDragOver = (e: React.DragEvent, zone: MountZone) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
    setIsDragActive(true);
    if (hoveredZone !== zone) {
      setHoveredZone(zone);
    }
  };

  const handleZoneDrop = (e: React.DragEvent, zone: MountZone) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    const catalogId =
      e.dataTransfer.getData('text/plain') || draggedCatalogItem?.id || '';
    if (catalogId) {
      onDropHardware(catalogId, zone);
    }
    setHoveredZone(null);
    setIsDragActive(false);
  };

  const handleCanvasDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current += 1;
    setIsDragActive(true);
  };

  const handleCanvasDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragActive) {
      setIsDragActive(true);
    }
  };

  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    const catalogId =
      e.dataTransfer.getData('text/plain') || draggedCatalogItem?.id || '';
    const cat = getCatalogItem(catalogId, catalog);
    if (cat) {
      onDropHardware(cat.id, hoveredZone || cat.mountZone);
    }
    setHoveredZone(null);
    setIsDragActive(false);
  };

  const handleCanvasDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setHoveredZone(null);
      setIsDragActive(false);
    }
  };

  // Coordinates helpers for hinges / slide direction & lock side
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
  const leverY = doorTop + leafDrawH * 0.52; // ~1000mm datum from FFL
  const handleDir = isSliding
    ? isBiPart
      ? -1
      : slidesRight
      ? 1
      : -1
    : hingesLeft || isDouble
    ? -1
    : 1;

  const getAutoCenterSvg = (cat: HardwareCatalogItem): { x: number; y: number } => {
    switch (cat.mountZone) {
      case 'top':
        if (
          cat.visualType === 'sliding-track-manual' ||
          cat.visualType === 'sliding-operator-auto' ||
          cat.visualType === 'sliding-track-telescopic'
        ) {
          return { x: centerX, y: doorTop - 10 };
        }
        if (cat.visualType === 'sliding-sensor') {
          return { x: centerX, y: doorTop - 22 };
        }
        return {
          x:
            cat.visualType === 'maglock'
              ? isDouble
                ? meetingX
                : hingesLeft
                ? doorRight - 30
                : doorLeft + 30
              : hingesLeft
              ? doorLeft + 43
              : doorRight - 43,
          y: doorTop + 8,
        };
      case 'hinge-stile':
        return {
          x: isDouble ? doorLeft : hingeX,
          y: doorTop + leafDrawH * 0.28,
        };
      case 'lock-stile':
        return {
          x: isSliding
            ? isBiPart
              ? meetingX - 16
              : slidesRight
              ? doorLeft + 16
              : doorRight - 16
            : isDouble
            ? meetingX - 16
            : hingesLeft
            ? doorRight - 16
            : doorLeft + 16,
          y: leverY,
        };
      case 'middle-rail':
        return {
          x:
            cat.visualType === 'vision-frame'
              ? isDouble
                ? meetingX - 30
                : hingesLeft
                ? doorRight - 36
                : doorLeft + 36
              : centerX,
          y: doorTop + leafDrawH * 0.44,
        };
      case 'bottom':
        return {
          x: centerX,
          y: doorBottom - 14,
        };
      case 'frame':
        if (cat.visualType === 'sliding-program-switch') {
          return {
            x: isBiPart
              ? doorRight + 22
              : slidesRight
              ? doorLeft - 24
              : doorRight + 24,
            y: leverY - 12,
          };
        }
        return {
          x: isSliding
            ? slidesRight
              ? doorLeft - 18
              : doorRight + 18
            : hingesLeft
            ? doorRight + 16
            : doorLeft - 16,
          y: leverY - 8,
        };
    }
  };

  const getEffectiveSvgPoint = (entry: {
    catalog: HardwareCatalogItem;
    effectivePlacement?: HardwarePlacement;
  }): { x: number; y: number; scale: number } => {
    if (entry.effectivePlacement) {
      return {
        x: doorLeft + (entry.effectivePlacement.anchorX / 100) * leafDrawW,
        y: doorTop + (entry.effectivePlacement.anchorY / 100) * leafDrawH,
        scale: entry.effectivePlacement.scale || 1,
      };
    }
    const autoPt = getAutoCenterSvg(entry.catalog);
    return { x: autoPt.x, y: autoPt.y, scale: 1 };
  };

  // Mirrors an SVG X coordinate across the two leaves of a double door (supports both EQ and 1,5 splits)
  const getMirroredDoubleX = (x: number): number => {
    if (x <= meetingX) {
      const frac = (x - doorLeft) / Math.max(1, primaryLeafW);
      return doorRight - frac * secondaryLeafW;
    }
    const fracFromRight = (doorRight - x) / Math.max(1, secondaryLeafW);
    return doorLeft + fracFromRight * primaryLeafW;
  };

  const updatePlacedFromPointer = (clientX: number, clientY: number) => {
    if (!draggingPlacedId || !svgRef.current) return;
    const entry = mountedItems.find((m) => m.catalog.id === draggingPlacedId);
    if (!entry) return;

    const rect = svgRef.current.getBoundingClientRect();
    const svgX = ((clientX - rect.left) / rect.width) * 680;
    const svgY = ((clientY - rect.top) / rect.height) * 520;

    const anchorX = Math.round(
      Math.max(-20, Math.min(120, ((svgX - doorLeft) / leafDrawW) * 100))
    );
    const anchorY = Math.round(
      Math.max(-6, Math.min(104, ((svgY - doorTop) / leafDrawH) * 100))
    );

    onUpdateItemPlacement(draggingPlacedId, {
      anchorX,
      anchorY,
      scale: entry.effectivePlacement?.scale || 1,
    });
  };

  // Drop zone rectangles in SVG coordinate space
  const dropZones: {
    zone: MountZone;
    x: number;
    y: number;
    w: number;
    h: number;
  }[] = [
    {
      zone: 'top',
      x: doorLeft - frameThickness,
      y: doorTop - frameThickness - 14,
      w: leafDrawW + frameThickness * 2,
      h: 48,
    },
    {
      zone: 'hinge-stile',
      x: isDouble ? doorLeft - 18 : hingeX - 20,
      y: doorTop + 34,
      w: 40,
      h: leafDrawH - 70,
    },
    {
      zone: 'lock-stile',
      x: isDouble ? meetingX - 24 : lockX - 22,
      y: doorTop + 60,
      w: 44,
      h: leafDrawH - 120,
    },
    {
      zone: 'middle-rail',
      x: doorLeft + 30,
      y: doorTop + 55,
      w: Math.max(40, leafDrawW - 60),
      h: leafDrawH - 115,
    },
    {
      zone: 'bottom',
      x: doorLeft - 6,
      y: doorBottom - 44,
      w: leafDrawW + 12,
      h: 52,
    },
    {
      zone: 'frame',
      x: isDouble
        ? doorRight + frameThickness + 2
        : (hingesLeft ? doorRight : doorLeft - 36) +
          (hingesLeft ? frameThickness : -frameThickness),
      y: doorTop + 70,
      w: 36,
      h: 130,
    },
  ];

  const cycleHanding = () => {
    const order: DoorSpec['handing'][] = isDouble
      ? ['Double']
      : isSliding
      ? ['LH', 'RH']
      : ['LH', 'RH', 'LHR', 'RHR'];
    const idx = order.indexOf(door.handing);
    onUpdateDoorHanding(order[(idx + 1) % order.length]);
  };

  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Visualizer Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-200 bg-slate-50/70">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono text-xs font-semibold text-slate-900 bg-white border border-slate-200 px-2 py-1 rounded">
            {door.doorNumber}
          </span>
          <div className="text-xs text-slate-600 truncate">
            <span className="font-medium text-slate-900">{door.location}</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span>{door.doorType}</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span className="font-mono tabular-nums">
              {door.width}×{door.height}mm
            </span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span>{door.handing}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isDouble && (
            <button
              type="button"
              onClick={cycleHanding}
              title={
                isSliding
                  ? 'Flip sliding panel travel direction (LH / RH)'
                  : 'Cycle single-leaf door handing (LH / RH / LHR / RHR)'
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCw className="w-3.5 h-3.5 text-slate-500" />
              <span>{isSliding ? 'Flip Slide Dir' : 'Flip Handing'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowCallouts((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              showCallouts
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {showCallouts ? (
              <Eye className="w-3.5 h-3.5" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" />
            )}
            <span>Tags</span>
          </button>
        </div>
      </div>

      {/* Main CAD Drawing Area */}
      <div
        className="relative flex-1 cad-grid-bg overflow-auto flex items-center justify-center p-4 min-h-[420px]"
        onDragEnter={handleCanvasDragEnter}
        onDragOver={handleCanvasDragOver}
        onDrop={handleCanvasDrop}
        onDragLeave={handleCanvasDragLeave}
      >
        {/* Drag Hint Banner */}
        {(isDragActive || draggedCatalogItem) && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-medium shadow-md flex items-center gap-2 whitespace-nowrap">
            <Layers className="w-3.5 h-3.5" />
            <span>
              {hoveredZone
                ? `Drop to mount on ${ZONE_LABELS[hoveredZone]}`
                : draggedCatalogItem
                ? `Drop "${draggedCatalogItem.name}" onto a highlighted zone or anywhere on the door`
                : 'Drop hardware onto the door diagram'}
            </span>
          </div>
        )}

        <div className="relative w-full max-w-[680px] aspect-[680/520] max-h-[600px]">
          <svg
            ref={svgRef}
            viewBox="0 0 680 520"
            className={`w-full h-full select-none ${
              isDragActive || draggedCatalogItem ? 'pointer-events-none' : ''
            }`}
            role="img"
            aria-label={`Architectural elevation diagram of door ${door.doorNumber}`}
            onPointerMove={(e) => {
              if (draggingPlacedId) {
                updatePlacedFromPointer(e.clientX, e.clientY);
              }
            }}
            onPointerUp={() => setDraggingPlacedId(null)}
            onPointerCancel={() => setDraggingPlacedId(null)}
          >
            <defs>
            <pattern
              id="timberGrain"
              width="12"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <line
                x1="3"
                y1="0"
                x2="3"
                y2="40"
                stroke={mat.grain}
                strokeWidth="0.7"
                opacity="0.45"
              />
              <line
                x1="9"
                y1="0"
                x2="9"
                y2="40"
                stroke={mat.grain}
                strokeWidth="0.5"
                opacity="0.3"
              />
            </pattern>
            <pattern
              id="glassHatch"
              width="14"
              height="14"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="14"
                stroke="#7DD3FC"
                strokeWidth="1"
                opacity="0.35"
              />
            </pattern>
          </defs>

          {/* ================= ELEVATION VIEW ================= */}
          <g>
              {/* Section Heading Label */}
              <text
                x={24}
                y={24}
                className="fill-slate-400 font-mono"
                fontSize="10"
                fontWeight="600"
              >
                FRONT ELEVATION · SCALE PROPORTIONAL ({door.width} × {door.height} MM)
              </text>

              {/* Finished Floor Line (FFL) */}
              <line
                x1={80}
                y1={doorBottom}
                x2={600}
                y2={doorBottom}
                stroke="#64748B"
                strokeWidth="1.5"
              />
              <text
                x={84}
                y={doorBottom + 13}
                className="fill-slate-500 font-mono"
                fontSize="9"
              >
                FFL ±0.000
              </text>

              {/* Top Width Dimension Line */}
              <g className="stroke-slate-400 fill-slate-600 font-mono" fontSize="10">
                <line x1={doorLeft} y1={34} x2={doorLeft} y2={48} strokeWidth="1" />
                <line x1={doorRight} y1={34} x2={doorRight} y2={48} strokeWidth="1" />
                <line x1={doorLeft} y1={41} x2={doorRight} y2={41} strokeWidth="1" />
                <rect
                  x={centerX - 30}
                  y={32}
                  width={60}
                  height={16}
                  fill="#FBFCFD"
                  stroke="none"
                />
                <text x={centerX} y={44} textAnchor="middle" stroke="none">
                  {door.width} mm
                </text>
              </g>

              {/* Left Height Dimension Line */}
              <g className="stroke-slate-400 fill-slate-600 font-mono" fontSize="10">
                <line
                  x1={doorLeft - 42}
                  y1={doorTop}
                  x2={doorLeft - 24}
                  y2={doorTop}
                  strokeWidth="1"
                />
                <line
                  x1={doorLeft - 42}
                  y1={doorBottom}
                  x2={doorLeft - 24}
                  y2={doorBottom}
                  strokeWidth="1"
                />
                <line
                  x1={doorLeft - 33}
                  y1={doorTop}
                  x2={doorLeft - 33}
                  y2={doorBottom}
                  strokeWidth="1"
                />
                <text
                  x={doorLeft - 40}
                  y={doorTop + leafDrawH / 2}
                  textAnchor="middle"
                  stroke="none"
                  transform={`rotate(-90 ${doorLeft - 40} ${doorTop + leafDrawH / 2})`}
                >
                  {door.height} mm
                </text>
              </g>

              {/* Outer Door Frame / Sliding Header & Pocket */}
              {isSliding ? (
                <g>
                  {/* Structural opening outline when framed */}
                  {!mat.isFrameless && (
                    <rect
                      x={doorLeft - frameThickness}
                      y={doorTop - frameThickness}
                      width={leafDrawW + frameThickness * 2}
                      height={leafDrawH + frameThickness}
                      fill={mat.frame}
                      stroke={mat.frameStroke}
                      strokeWidth="1.5"
                    />
                  )}
                  {/* Overhead continuous sliding track rail */}
                  <rect
                    x={
                      isBiPart
                        ? doorLeft - 52
                        : slidesRight
                        ? doorLeft - 14
                        : doorLeft - pocketRunW - 10
                    }
                    y={doorTop - 18}
                    width={
                      isBiPart
                        ? leafDrawW + 104
                        : leafDrawW + pocketRunW + 24
                    }
                    height={14}
                    rx="2"
                    fill="#CBD5E1"
                    stroke="#334155"
                    strokeWidth="1.3"
                  />
                  {isTelescopic && (
                    <line
                      x1={slidesRight ? doorLeft - 10 : doorLeft - pocketRunW - 6}
                      y1={doorTop - 11}
                      x2={slidesRight ? doorRight + pocketRunW + 6 : doorRight + 10}
                      y2={doorTop - 11}
                      stroke="#475569"
                      strokeWidth="1"
                    />
                  )}
                  {/* Dashed side pocket / slide run-off outline */}
                  {!isBiPart && (
                    <rect
                      x={slidesRight ? doorRight + 4 : doorLeft - pocketRunW - 4}
                      y={doorTop}
                      width={pocketRunW}
                      height={leafDrawH}
                      fill="rgba(226, 232, 240, 0.25)"
                      stroke="#94A3B8"
                      strokeWidth="1"
                      strokeDasharray="4 3"
                    />
                  )}
                </g>
              ) : !mat.isFrameless ? (
                <rect
                  x={doorLeft - frameThickness}
                  y={doorTop - frameThickness}
                  width={leafDrawW + frameThickness * 2}
                  height={leafDrawH + frameThickness}
                  fill={mat.frame}
                  stroke={mat.frameStroke}
                  strokeWidth="1.5"
                />
              ) : (
                <line
                  x1={doorLeft - 8}
                  y1={doorTop - 2}
                  x2={doorRight + 8}
                  y2={doorTop - 2}
                  stroke="#475569"
                  strokeWidth="3"
                />
              )}

              {/* Door Leaf(s) rendered by Construction Material & Door Type */}
              {(() => {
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

                return leaves.map((leaf, idx) => {
                  const ly = doorTop + leaf.yOffset;
                  const lh = leafDrawH - leaf.yOffset;

                  if (door.doorMaterial === 'Alu and glass') {
                    const stile = Math.max(14, Math.min(22, leaf.w * 0.14));
                    return (
                      <g key={idx}>
                        <rect
                          x={leaf.x}
                          y={ly}
                          width={leaf.w}
                          height={lh}
                          fill="#64748B"
                          stroke="#1E293B"
                          strokeWidth="1.5"
                        />
                        <rect
                          x={leaf.x + stile}
                          y={ly + 20}
                          width={Math.max(14, leaf.w - stile * 2)}
                          height={lh - 52}
                          fill="#E0F2FE"
                          stroke="#334155"
                          strokeWidth="1"
                        />
                        <rect
                          x={leaf.x + stile}
                          y={ly + 20}
                          width={Math.max(14, leaf.w - stile * 2)}
                          height={lh - 52}
                          fill="url(#glassHatch)"
                        />
                      </g>
                    );
                  }

                  if (door.doorMaterial === 'Frameless Glass') {
                    return (
                      <g key={idx}>
                        <rect
                          x={leaf.x}
                          y={ly}
                          width={leaf.w}
                          height={lh}
                          fill="#ECFEFF"
                          fillOpacity="0.88"
                          stroke="#0E7490"
                          strokeWidth="1.5"
                        />
                        <rect
                          x={leaf.x}
                          y={ly}
                          width={leaf.w}
                          height={lh}
                          fill="url(#glassHatch)"
                        />
                        {/* Patch fittings for frameless glass */}
                        {!isSliding && (
                          <>
                            <rect
                              x={idx === 0 ? leaf.x + 3 : leaf.x + leaf.w - 31}
                              y={ly + 2}
                              width={28}
                              height={12}
                              rx="1.5"
                              fill={finish.hex}
                              stroke={finish.stroke}
                              strokeWidth="1"
                            />
                            <rect
                              x={idx === 0 ? leaf.x + 3 : leaf.x + leaf.w - 31}
                              y={doorBottom - 14}
                              width={28}
                              height={12}
                              rx="1.5"
                              fill={finish.hex}
                              stroke={finish.stroke}
                              strokeWidth="1"
                            />
                          </>
                        )}
                      </g>
                    );
                  }

                  if (door.doorMaterial === 'UPVC') {
                    const stile = Math.max(14, Math.min(20, leaf.w * 0.16));
                    return (
                      <g key={idx}>
                        <rect
                          x={leaf.x}
                          y={ly}
                          width={leaf.w}
                          height={lh}
                          fill="#FFFFFF"
                          stroke="#334155"
                          strokeWidth="1.5"
                        />
                        <rect
                          x={leaf.x + stile}
                          y={ly + 18}
                          width={Math.max(12, leaf.w - stile * 2)}
                          height={lh * 0.44}
                          fill="#E0F2FE"
                          stroke="#64748B"
                          strokeWidth="1"
                        />
                        <rect
                          x={leaf.x + stile}
                          y={ly + 18}
                          width={Math.max(12, leaf.w - stile * 2)}
                          height={lh * 0.44}
                          fill="url(#glassHatch)"
                        />
                        <rect
                          x={leaf.x + stile}
                          y={ly + 28 + lh * 0.44}
                          width={Math.max(12, leaf.w - stile * 2)}
                          height={lh * 0.34}
                          fill="#F1F5F9"
                          stroke="#94A3B8"
                          strokeWidth="1"
                        />
                      </g>
                    );
                  }

                  // Timber, Fire, Acoustic
                  return (
                    <g key={idx}>
                      <rect
                        x={leaf.x}
                        y={ly}
                        width={leaf.w}
                        height={lh}
                        fill={mat.leaf}
                        stroke={mat.stroke}
                        strokeWidth="1.5"
                      />
                      <rect
                        x={leaf.x}
                        y={ly}
                        width={leaf.w}
                        height={lh}
                        fill="url(#timberGrain)"
                      />
                      {mat.hasFireCore && (
                        <rect
                          x={leaf.x + 4}
                          y={ly + 4}
                          width={leaf.w - 8}
                          height={lh - 8}
                          fill="none"
                          stroke="#B45309"
                          strokeWidth="0.9"
                          strokeDasharray="4 3"
                          opacity="0.7"
                        />
                      )}
                      {mat.hasAcousticSeal && (
                        <>
                          <rect
                            x={leaf.x + 4}
                            y={ly + 4}
                            width={leaf.w - 8}
                            height={lh - 8}
                            fill="none"
                            stroke="#334155"
                            strokeWidth="1.1"
                          />
                          <rect
                            x={leaf.x + 2}
                            y={doorBottom - 6}
                            width={leaf.w - 4}
                            height={5}
                            fill="#1E293B"
                          />
                        </>
                      )}
                    </g>
                  );
                });
              })()}

              {/* Sliding Direction Arrows vs. Swing Triangles */}
              {isSliding ? (
                (() => {
                  const drawArrow = (ax: number, ay: number, dir: 'left' | 'right', len = 48) => {
                    const half = len / 2;
                    const tipX = dir === 'right' ? ax + half : ax - half;
                    const wingX = dir === 'right' ? tipX - 8 : tipX + 8;
                    return (
                      <g>
                        <line
                          x1={ax - half}
                          y1={ay}
                          x2={ax + half}
                          y2={ay}
                          stroke="#1D4ED8"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                        <polyline
                          points={`${wingX},${ay - 6} ${tipX},${ay} ${wingX},${ay + 6}`}
                          fill="none"
                          stroke="#1D4ED8"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </g>
                    );
                  };

                  if (isBiPart) {
                    return (
                      <g>
                        <line
                          x1={meetingX}
                          y1={doorTop}
                          x2={meetingX}
                          y2={doorBottom}
                          stroke="#334155"
                          strokeWidth="1.6"
                        />
                        {drawArrow(doorLeft + primaryLeafW / 2, doorTop + leafDrawH / 2, 'left', 44)}
                        {drawArrow(meetingX + secondaryLeafW / 2, doorTop + leafDrawH / 2, 'right', 44)}
                      </g>
                    );
                  }

                  if (isTelescopic) {
                    const dir = slidesRight ? 'right' : 'left';
                    const interlockX = slidesRight
                      ? doorLeft + Math.round(leafDrawW * 0.44)
                      : doorLeft + Math.round(leafDrawW * 0.56);
                    return (
                      <g>
                        <line
                          x1={interlockX}
                          y1={doorTop}
                          x2={interlockX}
                          y2={doorBottom}
                          stroke="#1E293B"
                          strokeWidth="1.5"
                        />
                        {drawArrow(doorLeft + leafDrawW * 0.25, doorTop + leafDrawH * 0.46, dir, 38)}
                        {drawArrow(doorLeft + leafDrawW * 0.74, doorTop + leafDrawH * 0.54, dir, 42)}
                      </g>
                    );
                  }

                  return drawArrow(centerX, doorTop + leafDrawH / 2, slidesRight ? 'right' : 'left', 54);
                })()
              ) : isDouble ? (
                <g>
                  <line
                    x1={meetingX}
                    y1={doorTop}
                    x2={meetingX}
                    y2={doorBottom}
                    stroke="#334155"
                    strokeWidth="1.5"
                  />
                  {/* Architectural Swing Lines */}
                  <polyline
                    points={`${doorLeft},${doorTop} ${meetingX},${doorTop + leafDrawH / 2} ${doorLeft},${doorBottom}`}
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="0.9"
                    strokeDasharray="4 4"
                  />
                  <polyline
                    points={`${doorRight},${doorTop} ${meetingX},${doorTop + leafDrawH / 2} ${doorRight},${doorBottom}`}
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="0.9"
                    strokeDasharray="4 4"
                  />
                  {isOneAndHalf && (
                    /* Flush bolts on secondary half-leaf */
                    <g>
                      <rect
                        x={meetingX + 6}
                        y={doorTop + 6}
                        width={4}
                        height={14}
                        rx="1"
                        fill={finish.hex}
                        stroke={finish.stroke}
                        strokeWidth="0.8"
                      />
                      <rect
                        x={meetingX + 6}
                        y={doorBottom - 20}
                        width={4}
                        height={14}
                        rx="1"
                        fill={finish.hex}
                        stroke={finish.stroke}
                        strokeWidth="0.8"
                      />
                    </g>
                  )}
                </g>
              ) : (
                <polyline
                  points={`${hingeX},${doorTop} ${lockX},${doorTop + leafDrawH / 2} ${hingeX},${doorBottom}`}
                  fill="none"
                  stroke="#94A3B8"
                  strokeWidth="0.9"
                  strokeDasharray="4 4"
                />
              )}

              {/* Double-Action Pivot & Bidirectional Swing Indicators */}
              {isDoubleAction && (
                <g>
                  {(isDouble
                    ? [doorLeft + primaryLeafW / 2, meetingX + secondaryLeafW / 2]
                    : [centerX]
                  ).map((ax, i) => (
                    <g key={i} transform={`translate(${ax}, ${doorBottom + 16})`}>
                      <line
                        x1="-18"
                        y1="0"
                        x2="18"
                        y2="0"
                        stroke="#1D4ED8"
                        strokeWidth="1.4"
                      />
                      <polyline
                        points="-12,-4 -18,0 -12,4"
                        fill="none"
                        stroke="#1D4ED8"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <polyline
                        points="12,-4 18,0 12,4"
                        fill="none"
                        stroke="#1D4ED8"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  ))}
                  <text
                    x={centerX}
                    y={doorBottom + 32}
                    textAnchor="middle"
                    className="fill-blue-700 font-mono"
                    fontSize="9"
                    fontWeight="600"
                  >
                    DOUBLE ACTION (SWING-THROUGH PIVOT)
                  </text>
                </g>
              )}

              {/* ================= RENDERED HARDWARE ITEMS ================= */}

              {/* 1. Vision Panel */}
              {(() => {
                const vision = claimAutoVisual('vision-frame');
                if (!vision) return null;
                const vpW = Math.min(34, (isDouble ? primaryLeafW : leafDrawW) * 0.24);
                const vpH = leafDrawH * 0.56;
                const vpX = isDouble
                  ? meetingX - vpW - 18
                  : hingesLeft
                  ? doorRight - vpW - 22
                  : doorLeft + 22;
                const vpY = doorTop + 36;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(vision.catalog.id)}
                  >
                    <rect
                      x={vpX}
                      y={vpY}
                      width={vpW}
                      height={vpH}
                      rx="2"
                      fill="#E0F2FE"
                      stroke={finish.stroke}
                      strokeWidth="2.5"
                    />
                    <rect
                      x={vpX}
                      y={vpY}
                      width={vpW}
                      height={vpH}
                      fill="url(#glassHatch)"
                    />
                    {isDouble && vision.quantity >= 2 && secondaryLeafW >= vpW + 24 && (
                      <g>
                        <rect
                          x={meetingX + 18}
                          y={vpY}
                          width={vpW}
                          height={vpH}
                          rx="2"
                          fill="#E0F2FE"
                          stroke={finish.stroke}
                          strokeWidth="2.5"
                        />
                        <rect
                          x={meetingX + 18}
                          y={vpY}
                          width={vpW}
                          height={vpH}
                          fill="url(#glassHatch)"
                        />
                      </g>
                    )}
                  </g>
                );
              })()}

              {/* 2. Hinges & Pivot Sets */}
              {(() => {
                const hingeEntry =
                  claimAutoVisual('butt-hinge') ||
                  claimAutoVisual('concealed-hinge') ||
                  claimAutoVisual('pivot-set');
                if (!hingeEntry) return null;

                if (hingeEntry.catalog.visualType === 'pivot-set') {
                  const renderPivotPair = (xPos: number, side: 'left' | 'right') => (
                    <g
                      key={side}
                      className="cursor-pointer"
                      onClick={() => onSelectCatalogItem(hingeEntry.catalog.id)}
                    >
                      <rect
                        x={side === 'left' ? xPos + 2 : xPos - 20}
                        y={doorTop + 2}
                        width={18}
                        height={8}
                        rx="1.5"
                        fill={finish.hex}
                        stroke={finish.stroke}
                        strokeWidth="1"
                      />
                      <rect
                        x={side === 'left' ? xPos + 2 : xPos - 20}
                        y={doorBottom - 10}
                        width={18}
                        height={8}
                        rx="1.5"
                        fill={finish.hex}
                        stroke={finish.stroke}
                        strokeWidth="1"
                      />
                    </g>
                  );
                  return (
                    <g>
                      {isDouble ? (
                        <>
                          {renderPivotPair(doorLeft, 'left')}
                          {renderPivotPair(doorRight, 'right')}
                        </>
                      ) : (
                        renderPivotPair(hingeX, hingesLeft ? 'left' : 'right')
                      )}
                    </g>
                  );
                }

                const isConcealed = hingeEntry.catalog.visualType === 'concealed-hinge';
                const rawPerLeaf =
                  isDouble && hingeEntry.quantity >= 4
                    ? Math.round(hingeEntry.quantity / 2)
                    : hingeEntry.quantity;
                const count = Math.min(4, Math.max(2, rawPerLeaf));
                const positions =
                  count === 2
                    ? [0.1, 0.88]
                    : count === 3
                    ? [0.09, 0.48, 0.88]
                    : [0.08, 0.22, 0.52, 0.88];

                const renderHingeStack = (xPos: number, side: 'left' | 'right') =>
                  positions.map((pct, idx) => {
                    const hy = doorTop + leafDrawH * pct - 9;
                    return (
                      <g
                        key={`${side}-${idx}`}
                        className="cursor-pointer"
                        onClick={() => onSelectCatalogItem(hingeEntry.catalog.id)}
                      >
                        <rect
                          x={side === 'left' ? xPos - 4 : xPos - 2}
                          y={hy}
                          width={6}
                          height={18}
                          rx={isConcealed ? 1 : 2}
                          fill={finish.hex}
                          stroke={finish.stroke}
                          strokeWidth="1"
                          strokeDasharray={isConcealed ? '2 1' : undefined}
                        />
                      </g>
                    );
                  });

                return (
                  <g>
                    {isDouble ? (
                      <>
                        {renderHingeStack(doorLeft, 'left')}
                        {renderHingeStack(doorRight, 'right')}
                      </>
                    ) : (
                      renderHingeStack(hingeX, hingesLeft ? 'left' : 'right')
                    )}
                  </g>
                );
              })()}

              {/* 3. Overhead Closer, Concealed Closer, Maglock */}
              {(() => {
                const closer =
                  claimAutoVisual('overhead-closer') || claimAutoVisual('concealed-closer');
                if (!closer) return null;
                const concealed = closer.catalog.visualType === 'concealed-closer';
                const closerW = isDouble ? Math.min(58, Math.max(32, primaryLeafW - 24)) : 58;
                const closerX = isDouble
                  ? doorLeft + 14
                  : hingesLeft
                  ? doorLeft + 14
                  : doorRight - 14 - closerW;
                const mirrorSecW = Math.min(58, Math.max(32, secondaryLeafW - 24));
                const mirrorCloserX = doorRight - 14 - mirrorSecW;

                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(closer.catalog.id)}
                  >
                    {/* Primary leaf closer */}
                    <rect
                      x={closerX}
                      y={doorTop + 4}
                      width={closerW}
                      height={13}
                      rx="2"
                      fill={concealed ? 'transparent' : finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="1.2"
                      strokeDasharray={concealed ? '3 2' : undefined}
                    />
                    <rect
                      x={closerX - 6}
                      y={doorTop - 9}
                      width={closerW + 18}
                      height={5}
                      rx="1"
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="0.9"
                    />
                    <line
                      x1={closerX + closerW * 0.48}
                      y1={doorTop + 4}
                      x2={closerX + closerW * 0.93}
                      y2={doorTop - 6}
                      stroke={finish.stroke}
                      strokeWidth="2"
                    />

                    {/* Mirrored closer on secondary leaf when qty >= 2 */}
                    {isDouble && closer.quantity >= 2 && (
                      <g>
                        <rect
                          x={mirrorCloserX}
                          y={doorTop + 4}
                          width={mirrorSecW}
                          height={13}
                          rx="2"
                          fill={concealed ? 'transparent' : finish.hex}
                          stroke={finish.stroke}
                          strokeWidth="1.2"
                          strokeDasharray={concealed ? '3 2' : undefined}
                        />
                        <rect
                          x={mirrorCloserX - 12}
                          y={doorTop - 9}
                          width={mirrorSecW + 18}
                          height={5}
                          rx="1"
                          fill={finish.hex}
                          stroke={finish.stroke}
                          strokeWidth="0.9"
                        />
                        <line
                          x1={mirrorCloserX + mirrorSecW * 0.52}
                          y1={doorTop + 4}
                          x2={mirrorCloserX + mirrorSecW * 0.07}
                          y2={doorTop - 6}
                          stroke={finish.stroke}
                          strokeWidth="2"
                        />
                      </g>
                    )}
                  </g>
                );
              })()}

              {(() => {
                const maglock = claimAutoVisual('maglock');
                if (!maglock) return null;
                if (isDouble && maglock.quantity >= 2) {
                  const mw = Math.min(44, Math.max(26, secondaryLeafW - 14));
                  const leftMx = meetingX - mw - 6;
                  const rightMx = meetingX + 6;
                  return (
                    <g
                      className="cursor-pointer"
                      onClick={() => onSelectCatalogItem(maglock.catalog.id)}
                    >
                      {[leftMx, rightMx].map((mx, i) => (
                        <g key={i}>
                          <rect
                            x={mx}
                            y={doorTop - 11}
                            width={mw}
                            height={9}
                            rx="1.5"
                            fill={finish.hex}
                            stroke={finish.stroke}
                            strokeWidth="1"
                          />
                          <rect
                            x={mx + 4}
                            y={doorTop + 2}
                            width={mw - 8}
                            height={6}
                            rx="1"
                            fill="#94A3B8"
                            stroke={finish.stroke}
                            strokeWidth="0.8"
                          />
                        </g>
                      ))}
                    </g>
                  );
                }

                const mx = isDouble
                  ? meetingX - 24
                  : hingesLeft
                  ? doorRight - 54
                  : doorLeft + 6;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(maglock.catalog.id)}
                  >
                    <rect
                      x={mx}
                      y={doorTop - 11}
                      width={48}
                      height={9}
                      rx="1.5"
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="1"
                    />
                    <rect
                      x={mx + 4}
                      y={doorTop + 2}
                      width={40}
                      height={6}
                      rx="1"
                      fill="#94A3B8"
                      stroke={finish.stroke}
                      strokeWidth="0.8"
                    />
                  </g>
                );
              })()}

              {/* 4. Kickplate */}
              {(() => {
                const kick = claimAutoVisual('kickplate');
                if (!kick) return null;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(kick.catalog.id)}
                  >
                    <rect
                      x={doorLeft + 4}
                      y={doorBottom - 30}
                      width={isDouble ? Math.max(16, primaryLeafW - 8) : leafDrawW - 8}
                      height={26}
                      rx="1"
                      fill={finish.hex}
                      fillOpacity="0.85"
                      stroke={finish.stroke}
                      strokeWidth="1"
                    />
                    {isDouble && kick.quantity >= 2 && (
                      <rect
                        x={meetingX + 4}
                        y={doorBottom - 30}
                        width={Math.max(16, secondaryLeafW - 8)}
                        height={26}
                        rx="1"
                        fill={finish.hex}
                        fillOpacity="0.85"
                        stroke={finish.stroke}
                        strokeWidth="1"
                      />
                    )}
                  </g>
                );
              })()}

              {/* 5. Drop-Down Seal & Floor Spring */}
              {(() => {
                const seal = claimAutoVisual('drop-seal');
                if (!seal) return null;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(seal.catalog.id)}
                  >
                    <rect
                      x={doorLeft + 2}
                      y={doorBottom - 4}
                      width={isDouble ? Math.max(16, primaryLeafW - 4) : leafDrawW - 4}
                      height={4}
                      fill="#1E293B"
                    />
                    {isDouble && seal.quantity >= 2 && (
                      <rect
                        x={meetingX + 2}
                        y={doorBottom - 4}
                        width={Math.max(16, secondaryLeafW - 4)}
                        height={4}
                        fill="#1E293B"
                      />
                    )}
                  </g>
                );
              })()}

              {(() => {
                const floorSpring = claimAutoVisual('floor-spring');
                if (!floorSpring) return null;
                const fx = isDouble
                  ? doorLeft + 6
                  : hingesLeft
                  ? doorLeft + 6
                  : doorRight - 36;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(floorSpring.catalog.id)}
                  >
                    <rect
                      x={fx}
                      y={doorBottom + 1}
                      width={30}
                      height={6}
                      rx="1"
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="1"
                    />
                    {isDouble && floorSpring.quantity >= 2 && (
                      <rect
                        x={doorRight - 36}
                        y={doorBottom + 1}
                        width={30}
                        height={6}
                        rx="1"
                        fill={finish.hex}
                        stroke={finish.stroke}
                        strokeWidth="1"
                      />
                    )}
                  </g>
                );
              })()}

              {/* 6. Mortise Lock / Deadbolt / Cylinder / Thumbturn / Hook Lock / Flush Bolt */}
              {(() => {
                const lockItem =
                  claimAutoVisual('mortise-lock') ||
                  claimAutoVisual('deadbolt') ||
                  claimAutoVisual('euro-cylinder') ||
                  claimAutoVisual('thumbturn') ||
                  claimAutoVisual('sliding-hook-lock');
                if (!lockItem) return null;
                const lockOnLeftEdge = isSliding ? slidesRight && !isDouble : !hingesLeft && !isDouble;
                const lx = isDouble
                  ? meetingX - 10
                  : lockOnLeftEdge
                  ? doorLeft + 6
                  : doorRight - 14;
                const plateX = isDouble ? meetingX - 3 : lockOnLeftEdge ? doorLeft : doorRight - 4;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(lockItem.catalog.id)}
                  >
                    <rect
                      x={plateX}
                      y={leverY - 14}
                      width={4}
                      height={46}
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="0.8"
                    />
                    <circle
                      cx={lx + 4}
                      cy={leverY + 21}
                      r={5}
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="1"
                    />
                    <rect
                      x={lx + 3}
                      y={leverY + 19}
                      width={2}
                      height={4}
                      rx="1"
                      fill="#0F172A"
                    />

                    {/* Mirrored lock/cylinder on secondary leaf when qty >= 2 */}
                    {isDouble && lockItem.quantity >= 2 && (
                      <g>
                        <rect
                          x={meetingX}
                          y={leverY - 14}
                          width={4}
                          height={46}
                          fill={finish.hex}
                          stroke={finish.stroke}
                          strokeWidth="0.8"
                        />
                        <circle
                          cx={meetingX + 6}
                          cy={leverY + 21}
                          r={5}
                          fill={finish.hex}
                          stroke={finish.stroke}
                          strokeWidth="1"
                        />
                        <rect
                          x={meetingX + 5}
                          y={leverY + 19}
                          width={2}
                          height={4}
                          rx="1"
                          fill="#0F172A"
                        />
                      </g>
                    )}
                  </g>
                );
              })()}

              {(() => {
                const flushBolt = claimAutoVisual('flush-bolt');
                if (!flushBolt) return null;
                const bx = isDouble ? meetingX + 5 : lockX - 4;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(flushBolt.catalog.id)}
                  >
                    <rect
                      x={bx}
                      y={doorTop + 6}
                      width={4}
                      height={16}
                      rx="1"
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="0.9"
                    />
                    <rect
                      x={bx}
                      y={doorBottom - 22}
                      width={4}
                      height={16}
                      rx="1"
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="0.9"
                    />
                  </g>
                );
              })()}

              {/* 7. Handles: Lever on Rose, Lever on Plate, Straight/Cranked/Flush Pull, Pull on Plate, Push Plate */}
              {(() => {
                const leverRose = claimAutoVisual('lever-on-rose');
                if (!leverRose) return null;
                const lockOnRightEdge = isSliding ? !slidesRight : hingesLeft;
                const hx = isDouble
                  ? meetingX - 14
                  : lockOnRightEdge
                  ? doorRight - 14
                  : doorLeft + 14;
                const dir = isDouble ? -1 : lockOnRightEdge ? -1 : 1;
                const mirrorHx = meetingX + 14;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(leverRose.catalog.id)}
                  >
                    <circle
                      cx={hx}
                      cy={leverY}
                      r={7}
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="1.2"
                    />
                    <path
                      d={`M ${hx} ${leverY - 2} L ${hx + dir * 24} ${leverY - 2} L ${
                        hx + dir * 24
                      } ${leverY + 3} L ${hx} ${leverY + 2} Z`}
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="1"
                    />
                    {isDouble && leverRose.quantity >= 2 && (
                      <g>
                        <circle
                          cx={mirrorHx}
                          cy={leverY}
                          r={7}
                          fill={finish.hex}
                          stroke={finish.stroke}
                          strokeWidth="1.2"
                        />
                        <path
                          d={`M ${mirrorHx} ${leverY - 2} L ${mirrorHx + 24} ${
                            leverY - 2
                          } L ${mirrorHx + 24} ${leverY + 3} L ${mirrorHx} ${
                            leverY + 2
                          } Z`}
                          fill={finish.hex}
                          stroke={finish.stroke}
                          strokeWidth="1"
                        />
                      </g>
                    )}
                  </g>
                );
              })()}

              {(() => {
                const leverPlate = claimAutoVisual('lever-on-plate');
                if (!leverPlate) return null;
                const px = isDouble
                  ? meetingX - 21
                  : hingesLeft
                  ? doorRight - 21
                  : doorLeft + 7;
                const hx = px + 7;
                const dir = hingesLeft || isDouble ? -1 : 1;
                const mirrorPx = meetingX + 7;
                const mirrorHx = mirrorPx + 7;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(leverPlate.catalog.id)}
                  >
                    <rect
                      x={px}
                      y={leverY - 16}
                      width={14}
                      height={48}
                      rx="2"
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="1.1"
                    />
                    <circle cx={hx} cy={leverY - 3} r={3.5} fill={finish.stroke} />
                    <path
                      d={`M ${hx} ${leverY - 5} L ${hx + dir * 24} ${leverY - 5} L ${
                        hx + dir * 24
                      } ${leverY} L ${hx} ${leverY - 1} Z`}
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="1"
                    />
                    {isDouble && leverPlate.quantity >= 2 && (
                      <g>
                        <rect
                          x={mirrorPx}
                          y={leverY - 16}
                          width={14}
                          height={48}
                          rx="2"
                          fill={finish.hex}
                          stroke={finish.stroke}
                          strokeWidth="1.1"
                        />
                        <circle
                          cx={mirrorHx}
                          cy={leverY - 3}
                          r={3.5}
                          fill={finish.stroke}
                        />
                        <path
                          d={`M ${mirrorHx} ${leverY - 5} L ${mirrorHx + 24} ${
                            leverY - 5
                          } L ${mirrorHx + 24} ${leverY} L ${mirrorHx} ${
                            leverY - 1
                          } Z`}
                          fill={finish.hex}
                          stroke={finish.stroke}
                          strokeWidth="1"
                        />
                      </g>
                    )}
                  </g>
                );
              })()}

              {(() => {
                const pullEntry =
                  claimAutoVisual('straight-pull') || claimAutoVisual('cranked-pull');
                if (!pullEntry) return null;
                const isCranked = pullEntry.catalog.visualType === 'cranked-pull';
                const lockOnRightEdge = isSliding ? !slidesRight : hingesLeft;
                const px = isDouble
                  ? meetingX - 18
                  : lockOnRightEdge
                  ? doorRight - 18
                  : doorLeft + 14;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(pullEntry.catalog.id)}
                  >
                    <rect
                      x={px + (isCranked ? -2 : 0)}
                      y={leverY - 46}
                      width={6}
                      height={92}
                      rx="3"
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="1.2"
                    />
                    {isCranked && (
                      <>
                        <line x1={px - 2} y1={leverY - 32} x2={px + 4} y2={leverY - 32} stroke={finish.stroke} strokeWidth="2" />
                        <line x1={px - 2} y1={leverY + 32} x2={px + 4} y2={leverY + 32} stroke={finish.stroke} strokeWidth="2" />
                      </>
                    )}
                    {isDouble && pullEntry.quantity >= 2 && (
                      <g>
                        <rect
                          x={meetingX + 12 + (isCranked ? 2 : 0)}
                          y={leverY - 46}
                          width={6}
                          height={92}
                          rx="3"
                          fill={finish.hex}
                          stroke={finish.stroke}
                          strokeWidth="1.2"
                        />
                        {isCranked && (
                          <>
                            <line x1={meetingX + 14} y1={leverY - 32} x2={meetingX + 8} y2={leverY - 32} stroke={finish.stroke} strokeWidth="2" />
                            <line x1={meetingX + 14} y1={leverY + 32} x2={meetingX + 8} y2={leverY + 32} stroke={finish.stroke} strokeWidth="2" />
                          </>
                        )}
                      </g>
                    )}
                  </g>
                );
              })()}

              {(() => {
                const flushPull = claimAutoVisual('flush-pull');
                if (!flushPull) return null;
                const lockOnRightEdge = isSliding ? !slidesRight : hingesLeft;
                const px = isDouble
                  ? meetingX - 20
                  : lockOnRightEdge
                  ? doorRight - 20
                  : doorLeft + 8;
                const mirrorPx = meetingX + 8;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(flushPull.catalog.id)}
                  >
                    <rect
                      x={px}
                      y={leverY - 22}
                      width={12}
                      height={44}
                      rx="2"
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="1.1"
                    />
                    <rect
                      x={px + 3}
                      y={leverY - 16}
                      width={6}
                      height={32}
                      rx="1"
                      fill="#334155"
                    />
                    {isDouble && flushPull.quantity >= 2 && (
                      <g>
                        <rect
                          x={mirrorPx}
                          y={leverY - 22}
                          width={12}
                          height={44}
                          rx="2"
                          fill={finish.hex}
                          stroke={finish.stroke}
                          strokeWidth="1.1"
                        />
                        <rect
                          x={mirrorPx + 3}
                          y={leverY - 16}
                          width={6}
                          height={32}
                          rx="1"
                          fill="#334155"
                        />
                      </g>
                    )}
                  </g>
                );
              })()}

              {(() => {
                const pullPlate = claimAutoVisual('pull-on-plate');
                if (!pullPlate) return null;
                const px = isDouble
                  ? meetingX - 24
                  : hingesLeft
                  ? doorRight - 24
                  : doorLeft + 8;
                const mirrorPx = meetingX + 8;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(pullPlate.catalog.id)}
                  >
                    <rect
                      x={px}
                      y={leverY - 36}
                      width={16}
                      height={72}
                      rx="2"
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="1"
                    />
                    <rect
                      x={px + 5}
                      y={leverY - 26}
                      width={6}
                      height={52}
                      rx="3"
                      fill="#E2E8F0"
                      stroke={finish.stroke}
                      strokeWidth="1.1"
                    />
                    {isDouble && pullPlate.quantity >= 2 && (
                      <g>
                        <rect
                          x={mirrorPx}
                          y={leverY - 36}
                          width={16}
                          height={72}
                          rx="2"
                          fill={finish.hex}
                          stroke={finish.stroke}
                          strokeWidth="1"
                        />
                        <rect
                          x={mirrorPx + 5}
                          y={leverY - 26}
                          width={6}
                          height={52}
                          rx="3"
                          fill="#E2E8F0"
                          stroke={finish.stroke}
                          strokeWidth="1.1"
                        />
                      </g>
                    )}
                  </g>
                );
              })()}

              {(() => {
                const pushPlate = claimAutoVisual('push-plate');
                if (!pushPlate) return null;
                const px = isDouble
                  ? meetingX - 24
                  : hingesLeft
                  ? doorRight - 24
                  : doorLeft + 8;
                const mirrorPx = meetingX + 8;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(pushPlate.catalog.id)}
                  >
                    <rect
                      x={px}
                      y={leverY - 28}
                      width={16}
                      height={56}
                      rx="2"
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="1"
                    />
                    {isDouble && pushPlate.quantity >= 2 && (
                      <rect
                        x={mirrorPx}
                        y={leverY - 28}
                        width={16}
                        height={56}
                        rx="2"
                        fill={finish.hex}
                        stroke={finish.stroke}
                        strokeWidth="1"
                      />
                    )}
                  </g>
                );
              })()}

              {/* 8. Panic Exit Bar & Panic Push Pad */}
              {(() => {
                const panicBar = claimAutoVisual('panic-bar');
                if (!panicBar) return null;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(panicBar.catalog.id)}
                  >
                    {isDouble ? (
                      <>
                        <rect
                          x={doorLeft + 14}
                          y={leverY - 6}
                          width={Math.max(20, primaryLeafW - 22)}
                          height={12}
                          rx="2"
                          fill={finish.hex}
                          stroke={finish.stroke}
                          strokeWidth="1.2"
                        />
                        {panicBar.quantity >= 2 && (
                          <rect
                            x={meetingX + 8}
                            y={leverY - 6}
                            width={Math.max(16, secondaryLeafW - 22)}
                            height={12}
                            rx="2"
                            fill={finish.hex}
                            stroke={finish.stroke}
                            strokeWidth="1.2"
                          />
                        )}
                      </>
                    ) : (
                      <rect
                        x={doorLeft + 16}
                        y={leverY - 6}
                        width={leafDrawW - 32}
                        height={12}
                        rx="2"
                        fill={finish.hex}
                        stroke={finish.stroke}
                        strokeWidth="1.2"
                      />
                    )}
                  </g>
                );
              })()}

              {(() => {
                const panicPad = claimAutoVisual('panic-pad');
                if (!panicPad) return null;
                const px = isDouble
                  ? meetingX - 30
                  : hingesLeft
                  ? doorRight - 30
                  : doorLeft + 8;
                const mirrorPx = meetingX + 8;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(panicPad.catalog.id)}
                  >
                    <rect
                      x={px}
                      y={leverY - 12}
                      width={22}
                      height={24}
                      rx="2"
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="1.2"
                    />
                    <rect
                      x={px + 3}
                      y={leverY - 5}
                      width={16}
                      height={10}
                      rx="1"
                      fill="#16A34A"
                    />
                    {isDouble && panicPad.quantity >= 2 && (
                      <g>
                        <rect
                          x={mirrorPx}
                          y={leverY - 12}
                          width={22}
                          height={24}
                          rx="2"
                          fill={finish.hex}
                          stroke={finish.stroke}
                          strokeWidth="1.2"
                        />
                        <rect
                          x={mirrorPx + 3}
                          y={leverY - 5}
                          width={16}
                          height={10}
                          rx="1"
                          fill="#16A34A"
                        />
                      </g>
                    )}
                  </g>
                );
              })()}

              {/* 9. Electric Strike & Card Reader on Frame */}
              {(() => {
                const strike = claimAutoVisual('electric-strike');
                if (!strike) return null;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(strike.catalog.id)}
                  >
                    <rect
                      x={hingesLeft ? doorRight + 1 : doorLeft - 6}
                      y={leverY - 12}
                      width={5}
                      height={26}
                      fill="#2563EB"
                      stroke="#1E3A8A"
                      strokeWidth="0.8"
                    />
                    {isDouble && strike.quantity >= 2 && (
                      <rect
                        x={doorLeft - 6}
                        y={leverY - 12}
                        width={5}
                        height={26}
                        fill="#2563EB"
                        stroke="#1E3A8A"
                        strokeWidth="0.8"
                      />
                    )}
                  </g>
                );
              })()}

              {(() => {
                const reader = claimAutoVisual('card-reader');
                if (!reader) return null;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(reader.catalog.id)}
                  >
                    <rect
                      x={hingesLeft ? doorRight + 18 : doorLeft - 30}
                      y={leverY - 24}
                      width={12}
                      height={32}
                      rx="2"
                      fill="#0F172A"
                      stroke="#334155"
                      strokeWidth="1"
                    />
                    <rect
                      x={hingesLeft ? doorRight + 22 : doorLeft - 26}
                      y={leverY - 18}
                      width={4}
                      height={3}
                      rx="1"
                      fill="#38BDF8"
                    />
                    {isDouble && reader.quantity >= 2 && (
                      <g>
                        <rect
                          x={doorLeft - 30}
                          y={leverY - 24}
                          width={12}
                          height={32}
                          rx="2"
                          fill="#0F172A"
                          stroke="#334155"
                          strokeWidth="1"
                        />
                        <rect
                          x={doorLeft - 26}
                          y={leverY - 18}
                          width={4}
                          height={3}
                          rx="1"
                          fill="#38BDF8"
                        />
                      </g>
                    )}
                  </g>
                );
              })()}

              {/* 10. Floor Door Stop */}
              {(() => {
                const stop = claimAutoVisual('door-stop');
                if (!stop) return null;
                const sx1 = isDouble
                  ? meetingX - 24
                  : lockX + (hingesLeft ? 18 : -32);
                const sx2 = meetingX + 10;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(stop.catalog.id)}
                  >
                    <path
                      d={`M ${sx1} ${doorBottom} A 7 7 0 0 1 ${sx1 + 14} ${doorBottom} Z`}
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="1.2"
                    />
                    {isDouble && stop.quantity >= 2 && (
                      <path
                        d={`M ${sx2} ${doorBottom} A 7 7 0 0 1 ${sx2 + 14} ${doorBottom} Z`}
                        fill={finish.hex}
                        stroke={finish.stroke}
                        strokeWidth="1.2"
                      />
                    )}
                  </g>
                );
              })()}

              {/* 10b. Manual & Automatic Sliding Door Systems */}
              {(() => {
                const autoOp = claimAutoVisual('sliding-operator-auto');
                const telTrack = claimAutoVisual('sliding-track-telescopic');
                const manualTrack = claimAutoVisual('sliding-track-manual');
                const systemItem = autoOp || telTrack || manualTrack;
                if (!systemItem) return null;

                const trackX = isBiPart
                  ? doorLeft - 52
                  : slidesRight
                  ? doorLeft - 14
                  : doorLeft - pocketRunW - 10;
                const trackW = isBiPart
                  ? leafDrawW + 104
                  : leafDrawW + pocketRunW + 24;

                if (autoOp) {
                  return (
                    <g
                      className="cursor-pointer"
                      onClick={() => onSelectCatalogItem(autoOp.catalog.id)}
                    >
                      <rect
                        x={trackX}
                        y={doorTop - 22}
                        width={trackW}
                        height={19}
                        rx="2"
                        fill={finish.hex}
                        stroke={finish.stroke}
                        strokeWidth="1.3"
                      />
                      <rect
                        x={centerX - 34}
                        y={doorTop - 18}
                        width={68}
                        height={11}
                        rx="1.5"
                        fill="#1E293B"
                      />
                      <circle cx={centerX + 42} cy={doorTop - 12} r={2.5} fill="#22C55E" />
                    </g>
                  );
                }

                const isTelSys = Boolean(telTrack);
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(systemItem.catalog.id)}
                  >
                    <rect
                      x={trackX}
                      y={doorTop - (isTelSys ? 19 : 16)}
                      width={trackW}
                      height={isTelSys ? 14 : 10}
                      rx="2"
                      fill={finish.hex}
                      stroke={finish.stroke}
                      strokeWidth="1.2"
                    />
                    {isTelSys && (
                      <line
                        x1={trackX + 4}
                        y1={doorTop - 12}
                        x2={trackX + trackW - 4}
                        y2={doorTop - 12}
                        stroke={finish.stroke}
                        strokeWidth="1"
                      />
                    )}
                    {/* Roller Hangers */}
                    <rect
                      x={doorLeft + 18}
                      y={doorTop - 6}
                      width={16}
                      height={12}
                      rx="1"
                      fill="#E2E8F0"
                      stroke={finish.stroke}
                      strokeWidth="1"
                    />
                    <rect
                      x={doorRight - 34}
                      y={doorTop - 6}
                      width={16}
                      height={12}
                      rx="1"
                      fill="#E2E8F0"
                      stroke={finish.stroke}
                      strokeWidth="1"
                    />
                    {(isDouble || isTelSys) && (
                      <rect
                        x={meetingX - 8}
                        y={doorTop - 6}
                        width={16}
                        height={12}
                        rx="1"
                        fill="#E2E8F0"
                        stroke={finish.stroke}
                        strokeWidth="1"
                      />
                    )}
                  </g>
                );
              })()}

              {(() => {
                const sensor = claimAutoVisual('sliding-sensor');
                if (!sensor) return null;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(sensor.catalog.id)}
                  >
                    <rect
                      x={centerX - 24}
                      y={doorTop - 30}
                      width={48}
                      height={10}
                      rx="2"
                      fill="#0F172A"
                      stroke="#334155"
                      strokeWidth="1"
                    />
                    <rect
                      x={centerX - 15}
                      y={doorTop - 26}
                      width={30}
                      height={3}
                      rx="1"
                      fill="#38BDF8"
                    />
                  </g>
                );
              })()}

              {(() => {
                const progSwitch = claimAutoVisual('sliding-program-switch');
                if (!progSwitch) return null;
                const sx = isBiPart
                  ? doorRight + 16
                  : slidesRight
                  ? doorLeft - 32
                  : doorRight + 16;
                return (
                  <g
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(progSwitch.catalog.id)}
                  >
                    <rect
                      x={sx}
                      y={leverY - 24}
                      width={16}
                      height={24}
                      rx="2"
                      fill="#FFFFFF"
                      stroke="#334155"
                      strokeWidth="1.1"
                    />
                    <circle
                      cx={sx + 8}
                      cy={leverY - 14}
                      r={4.5}
                      fill="#E2E8F0"
                      stroke="#475569"
                      strokeWidth="1"
                    />
                    <line
                      x1={sx + 8}
                      y1={leverY - 14}
                      x2={sx + 11}
                      y2={leverY - 17}
                      stroke="#1D4ED8"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                    <circle cx={sx + 8} cy={leverY - 5} r={1.5} fill="#22C55E" />
                  </g>
                );
              })()}

              {/* 11. Any Additional Auto-Placed Custom Products Sharing a Visual Type */}
              {autoItems
                .filter((entry) => !renderedAutoIds.has(entry.catalog.id))
                .map((entry, idx) => {
                  const pt = getAutoCenterSvg(entry.catalog);
                  const offsetY = (idx + 1) * 26;
                  const mirrorX = getMirroredDoubleX(pt.x);
                  return (
                    <g
                      key={entry.catalog.id}
                      className="cursor-pointer"
                      onClick={() => onSelectCatalogItem(entry.catalog.id)}
                    >
                      <g transform={`translate(${pt.x}, ${pt.y + offsetY})`}>
                        {renderCenteredGlyph(
                          entry.catalog.visualType,
                          finish.hex,
                          finish.stroke,
                          handleDir
                        )}
                      </g>
                      {isDouble && entry.quantity >= 2 && (
                        <g
                          transform={`translate(${mirrorX}, ${pt.y + offsetY}) scale(-1, 1)`}
                        >
                          {renderCenteredGlyph(
                            entry.catalog.visualType,
                            finish.hex,
                            finish.stroke,
                            handleDir
                          )}
                        </g>
                      )}
                    </g>
                  );
                })}

              {/* 12. Custom Coordinate-Placed Hardware Items (Product or Door Override) */}
              {customPlacedItems.map((entry) => {
                const pt = getEffectiveSvgPoint(entry);
                const mirrorX = getMirroredDoubleX(pt.x);
                return (
                  <g
                    key={entry.catalog.id}
                    className="cursor-pointer"
                    onClick={() => onSelectCatalogItem(entry.catalog.id)}
                  >
                    <g transform={`translate(${pt.x}, ${pt.y}) scale(${pt.scale})`}>
                      {renderCenteredGlyph(
                        entry.catalog.visualType,
                        finish.hex,
                        finish.stroke,
                        handleDir
                      )}
                    </g>
                    {isDouble && entry.quantity >= 2 && (
                      <g
                        transform={`translate(${mirrorX}, ${pt.y}) scale(${-pt.scale}, ${pt.scale})`}
                      >
                        {renderCenteredGlyph(
                          entry.catalog.visualType,
                          finish.hex,
                          finish.stroke,
                          handleDir
                        )}
                      </g>
                    )}
                  </g>
                );
              })}

              {/* ================= INTERACTIVE SELECTION & DRAG HANDLE ================= */}
              {selectedCatalogId &&
                (() => {
                  const selectedEntry = mountedItems.find(
                    (m) => m.catalog.id === selectedCatalogId
                  );
                  if (!selectedEntry) return null;
                  const pt = getEffectiveSvgPoint(selectedEntry);
                  return (
                    <g>
                      <line
                        x1={pt.x}
                        y1={doorTop - 16}
                        x2={pt.x}
                        y2={doorBottom + 12}
                        stroke="#2563EB"
                        strokeWidth="0.8"
                        strokeDasharray="3 3"
                        opacity="0.55"
                        pointerEvents="none"
                      />
                      <line
                        x1={doorLeft - 24}
                        y1={pt.y}
                        x2={doorRight + 24}
                        y2={pt.y}
                        stroke="#2563EB"
                        strokeWidth="0.8"
                        strokeDasharray="3 3"
                        opacity="0.55"
                        pointerEvents="none"
                      />
                      <g
                        transform={`translate(${pt.x}, ${pt.y})`}
                        className="cursor-move"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          svgRef.current?.setPointerCapture?.(e.pointerId);
                          setDraggingPlacedId(selectedEntry.catalog.id);
                        }}
                      >
                        <circle
                          cx={0}
                          cy={0}
                          r={14}
                          fill="rgba(37, 99, 235, 0.14)"
                          stroke="#1D4ED8"
                          strokeWidth="1.5"
                          strokeDasharray="3 2"
                        />
                        <circle
                          cx={0}
                          cy={0}
                          r={4.5}
                          fill="#1D4ED8"
                          stroke="#FFFFFF"
                          strokeWidth="1.2"
                        />
                      </g>
                    </g>
                  );
                })()}

              {/* ================= ARCHITECTURAL CALLOUT TAGS ================= */}
              {showCallouts && (
                <g className="font-mono" fontSize="9.5">
                  {mountedItems.slice(0, 8).map((entry, idx) => {
                    const isLeft = idx % 2 === 0;
                    const tagX = isLeft ? 28 : 550;
                    const tagY = 74 + Math.floor(idx / 2) * 58;
                    const isSelected = selectedCatalogId === entry.catalog.id;

                    const target = getEffectiveSvgPoint(entry);

                    return (
                      <g
                        key={entry.catalog.id}
                        className="cursor-pointer"
                        onClick={() => onSelectCatalogItem(entry.catalog.id)}
                      >
                        <polyline
                          points={`${isLeft ? tagX + 94 : tagX},${tagY + 10} ${
                            isLeft ? tagX + 112 : tagX - 18
                          },${tagY + 10} ${target.x},${target.y}`}
                          fill="none"
                          stroke={isSelected ? '#1D4ED8' : '#94A3B8'}
                          strokeWidth={isSelected ? '1.4' : '0.8'}
                          strokeDasharray={isSelected ? undefined : '2 2'}
                        />
                        <circle
                          cx={target.x}
                          cy={target.y}
                          r={isSelected ? 3.5 : 2.5}
                          fill={isSelected ? '#1D4ED8' : '#475569'}
                        />
                        <rect
                          x={tagX}
                          y={tagY}
                          width={96}
                          height={22}
                          rx="4"
                          fill={isSelected ? '#EFF6FF' : '#FFFFFF'}
                          stroke={isSelected ? '#1D4ED8' : '#CBD5E1'}
                          strokeWidth={isSelected ? '1.4' : '1'}
                        />
                        <text
                          x={tagX + 6}
                          y={tagY + 14}
                          fill={isSelected ? '#1D4ED8' : '#0F172A'}
                          fontWeight="600"
                        >
                          {entry.quantity}× {entry.catalog.code}
                        </text>
                      </g>
                    );
                  })}
                </g>
              )}

            </g>
          </svg>

          {/* Reliable HTML Overlay Drop Targets Aligned to SVG ViewBox */}
          {(isDragActive || draggedCatalogItem) && (
            <div className="absolute inset-0 z-10">
              {dropZones.map((dz) => {
                const isHovered = hoveredZone === dz.zone;
                const isRecommended = draggedCatalogItem?.mountZone === dz.zone;
                return (
                  <div
                    key={dz.zone}
                    onDragEnter={(e) => handleZoneDragOver(e, dz.zone)}
                    onDragOver={(e) => handleZoneDragOver(e, dz.zone)}
                    onDragLeave={() => {
                      if (hoveredZone === dz.zone) setHoveredZone(null);
                    }}
                    onDrop={(e) => handleZoneDrop(e, dz.zone)}
                    style={{
                      left: `${(dz.x / 680) * 100}%`,
                      top: `${(dz.y / 520) * 100}%`,
                      width: `${(dz.w / 680) * 100}%`,
                      height: `${(dz.h / 520) * 100}%`,
                    }}
                    className={`absolute rounded-lg border-2 border-dashed flex items-center justify-center p-1 transition-colors ${
                      isHovered
                        ? 'bg-blue-600/20 border-blue-700'
                        : isRecommended
                        ? 'bg-blue-500/12 border-blue-500'
                        : 'bg-slate-400/10 border-slate-400/80'
                    }`}
                  >
                    {(isHovered || isRecommended) && (
                      <span
                        className={`pointer-events-none px-1.5 py-0.5 rounded text-[10px] font-medium whitespace-nowrap ${
                          isHovered
                            ? 'bg-blue-700 text-white'
                            : 'bg-white/95 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {ZONE_LABELS[dz.zone]}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Selected Item Placement & Action Bar at Bottom of Canvas */}
        {selectedCatalogId && (
          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-3 px-3.5 py-2 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg shadow-sm z-20">
            {(() => {
              const entry = mountedItems.find(
                (m) => m.catalog.id === selectedCatalogId
              );
              if (!entry) return null;
              const currentPlacement =
                entry.effectivePlacement ||
                getDefaultPlacementForZone(entry.catalog.mountZone, door.handing);
              const currentScale = currentPlacement.scale || 1;
              const hasCustomPos = Boolean(entry.effectivePlacement);

              return (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-xs font-semibold text-blue-700">
                      {entry.catalog.code}
                    </span>
                    <span className="text-xs font-medium text-slate-900 truncate">
                      {entry.catalog.name}
                    </span>
                    <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-mono text-slate-500">
                      <Move className="w-3 h-3 text-blue-600" />
                      <span>
                        {hasCustomPos
                          ? `X:${currentPlacement.anchorX}% Y:${currentPlacement.anchorY}% · ${currentScale.toFixed(1)}×`
                          : `Auto (${entry.catalog.mountZone}) — drag blue pin to move`}
                      </span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {/* Scale Controls */}
                    <div className="inline-flex items-center border border-slate-200 rounded-md bg-white">
                      <button
                        type="button"
                        title="Decrease scale on drawing"
                        onClick={() =>
                          onUpdateItemPlacement(entry.catalog.id, {
                            ...currentPlacement,
                            scale: Math.max(0.5, Number((currentScale - 0.1).toFixed(1))),
                          })
                        }
                        className="p-1 text-slate-600 hover:bg-slate-100 rounded-l"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-1.5 text-[11px] font-mono text-slate-700">
                        {currentScale.toFixed(1)}×
                      </span>
                      <button
                        type="button"
                        title="Increase scale on drawing"
                        onClick={() =>
                          onUpdateItemPlacement(entry.catalog.id, {
                            ...currentPlacement,
                            scale: Math.min(2, Number((currentScale + 0.1).toFixed(1))),
                          })
                        }
                        className="p-1 text-slate-600 hover:bg-slate-100 rounded-r"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    {hasCustomPos && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onSavePlacementToProduct(entry.catalog.id, currentPlacement)
                          }
                          title="Save this placement as default for this product"
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                        >
                          <Save className="w-3 h-3" />
                          <span>Save to Product</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateItemPlacement(entry.catalog.id, undefined)}
                          title="Reset to automatic zone + handing placement"
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Auto</span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => onEditProduct(entry.catalog)}
                      title="Edit product properties & image"
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveHardware(entry.catalog.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectCatalogItem(null)}
                      className="px-2 py-1 text-[11px] text-slate-500 hover:text-slate-900"
                    >
                      Done
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>

      {/* Bottom Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 border-t border-slate-200 bg-slate-50 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium text-slate-800">{door.doorType}</span>
          <span className="text-slate-300">·</span>
          <span>Material: {door.doorMaterial}</span>
          <span className="text-slate-300">·</span>
          <div className="flex items-center gap-1.5">
            <span
              className="w-3 h-3 rounded-xs border border-slate-400 inline-block"
              style={{ backgroundColor: finish.hex }}
            />
            <span>{door.finish}</span>
          </div>
        </div>
        <div className="font-mono tabular-nums text-slate-500">
          {mountedItems.reduce((s, i) => s + i.quantity, 0)} total hardware units mounted
        </div>
      </div>
    </div>
  );
};
