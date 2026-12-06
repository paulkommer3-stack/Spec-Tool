import React, { useRef, useState } from 'react';
import { RotateCcw, Upload, X } from 'lucide-react';
import { HARDWARE_CATEGORIES } from '../data/catalog';
import {
  HardwareCatalogItem,
  HardwareCategory,
  HardwarePlacement,
  HardwareVisualType,
  MountZone,
} from '../types/spec';
import { getDefaultPlacementForZone } from '../utils/scheduleHelpers';
import { ProductTypeImage } from './ProductTypeImage';

const VISUAL_TYPE_OPTIONS: { value: HardwareVisualType; label: string }[] = [
  { value: 'lever-on-rose', label: 'Lever on Rose' },
  { value: 'lever-on-plate', label: 'Lever on Plate' },
  { value: 'straight-pull', label: 'Straight Pull' },
  { value: 'cranked-pull', label: 'Cranked Pull' },
  { value: 'flush-pull', label: 'Flush Pull' },
  { value: 'pull-on-plate', label: 'Pull on Plate' },
  { value: 'butt-hinge', label: 'Butt Hinge' },
  { value: 'concealed-hinge', label: 'Concealed Hinge' },
  { value: 'pivot-set', label: 'Pivot Set' },
  { value: 'mortise-lock', label: 'Mortise Sashlock' },
  { value: 'deadbolt', label: 'Deadlock' },
  { value: 'euro-cylinder', label: 'Profile Cylinder' },
  { value: 'thumbturn', label: 'Thumbturn' },
  { value: 'flush-bolt', label: 'Flush Bolt' },
  { value: 'sliding-hook-lock', label: 'Sliding Hook Lock' },
  { value: 'overhead-closer', label: 'Overhead Closer' },
  { value: 'concealed-closer', label: 'Concealed Closer' },
  { value: 'floor-spring', label: 'Floor Spring' },
  { value: 'sliding-track-manual', label: 'Manual Sliding Track' },
  { value: 'sliding-operator-auto', label: 'Auto Sliding Operator' },
  { value: 'sliding-track-telescopic', label: 'Telescopic Track' },
  { value: 'sliding-sensor', label: 'Sliding Sensor' },
  { value: 'sliding-program-switch', label: 'Program Switch' },
  { value: 'panic-bar', label: 'Panic Bar' },
  { value: 'panic-pad', label: 'Panic Push Pad' },
  { value: 'push-plate', label: 'Push Plate' },
  { value: 'kickplate', label: 'Kickplate' },
  { value: 'vision-frame', label: 'Vision Panel' },
  { value: 'drop-seal', label: 'Drop-Down Seal' },
  { value: 'door-stop', label: 'Door Stop' },
  { value: 'electric-strike', label: 'Electric Strike' },
  { value: 'maglock', label: 'Maglock' },
  { value: 'card-reader', label: 'Card Reader' },
];

const MOUNT_ZONES: { value: MountZone; label: string }[] = [
  { value: 'lock-stile', label: 'Lock & Latch Stile' },
  { value: 'hinge-stile', label: 'Hinge Jamb' },
  { value: 'top', label: 'Top Rail / Transom' },
  { value: 'middle-rail', label: 'Center Leaf / Vision' },
  { value: 'bottom', label: 'Threshold & Kick Zone' },
  { value: 'frame', label: 'Frame / Access Jamb' },
];

interface ProductEditorModalProps {
  initialItem?: HardwareCatalogItem | null;
  existingCount: number;
  onClose: () => void;
  onSave: (item: HardwareCatalogItem) => void;
}

export const ProductEditorModal: React.FC<ProductEditorModalProps> = ({
  initialItem,
  existingCount,
  onClose,
  onSave,
}) => {
  const isEditing = Boolean(initialItem);

  const [code, setCode] = useState(
    initialItem?.code || `CUS-${String(existingCount + 1).padStart(2, '0')}`
  );
  const [name, setName] = useState(initialItem?.name || '');
  const [category, setCategory] = useState<HardwareCategory>(
    initialItem?.category || 'handles'
  );
  const [mountZone, setMountZone] = useState<MountZone>(
    initialItem?.mountZone || 'lock-stile'
  );
  const [visualType, setVisualType] = useState<HardwareVisualType>(
    initialItem?.visualType || 'lever-on-rose'
  );
  const [unit, setUnit] = useState(initialItem?.unit || 'ea');
  const [defaultQty, setDefaultQty] = useState(initialItem?.defaultQty || 1);
  const [description, setDescription] = useState(initialItem?.description || '');
  const [customImageUrl, setCustomImageUrl] = useState<string | undefined>(
    initialItem?.customImageUrl
  );

  const [useCustomPlacement, setUseCustomPlacement] = useState<boolean>(
    Boolean(initialItem?.placement)
  );
  const [placement, setPlacement] = useState<HardwarePlacement>(
    initialItem?.placement ||
      getDefaultPlacementForZone(initialItem?.mountZone || 'lock-stile', 'LH')
  );

  const previewSvgRef = useRef<SVGSVGElement | null>(null);
  const [isDraggingPin, setIsDraggingPin] = useState(false);

  // Door leaf geometry inside preview SVG viewBox (0 0 220 260)
  const leafX = 56;
  const leafY = 24;
  const leafW = 108;
  const leafH = 212;

  const activePlacement = useCustomPlacement
    ? placement
    : getDefaultPlacementForZone(mountZone, 'LH');

  const pinSvgX = leafX + (activePlacement.anchorX / 100) * leafW;
  const pinSvgY = leafY + (activePlacement.anchorY / 100) * leafH;

  const updatePlacementFromPointer = (clientX: number, clientY: number) => {
    const svg = previewSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const svgX = ((clientX - rect.left) / rect.width) * 220;
    const svgY = ((clientY - rect.top) / rect.height) * 260;

    const anchorX = Math.round(
      Math.max(-20, Math.min(120, ((svgX - leafX) / leafW) * 100))
    );
    const anchorY = Math.round(
      Math.max(-6, Math.min(104, ((svgY - leafY) / leafH) * 100))
    );
    setUseCustomPlacement(true);
    setPlacement((prev) => ({ ...prev, anchorX, anchorY }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;

    const saved: HardwareCatalogItem = {
      id: initialItem?.id || `cus-${Date.now()}`,
      code: code.trim().toUpperCase(),
      name: name.trim(),
      category,
      mountZone,
      defaultQty: Math.max(1, defaultQty),
      unit: unit.trim() || 'ea',
      description:
        description.trim() || `Custom ${name.trim()} hardware specification.`,
      visualType,
      isCustom: initialItem ? initialItem.isCustom : true,
      customImageUrl,
      placement: useCustomPlacement
        ? {
            anchorX: placement.anchorX,
            anchorY: placement.anchorY,
            scale: placement.scale || 1,
          }
        : undefined,
    };

    onSave(saved);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[1px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-editor-title"
        className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0">
          <div>
            <h2
              id="product-editor-title"
              className="text-base font-semibold text-slate-900"
            >
              {isEditing ? `Edit Product — ${initialItem?.code}` : 'Create Custom Hardware Product'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Define product details, placeholder template image, and where the visualizer displays it on the door.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 space-y-5"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Product Metadata & Visual Silhouette */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Product Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="CUS-01"
                    className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Custom Pull Handle"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as HardwareCategory)
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                  >
                    {HARDWARE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Default Qty
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={defaultQty}
                    onChange={(e) =>
                      setDefaultQty(Math.max(1, parseInt(e.target.value, 10) || 1))
                    }
                    className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Unit
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                  >
                    <option value="ea">ea (each)</option>
                    <option value="pr">pr (pair)</option>
                    <option value="set">set</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief architectural specification..."
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              {/* Template Thumbnail / Shape Picker */}
              <div className="border border-slate-200 rounded-xl p-3.5 space-y-3 bg-slate-50/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      Product Image & CAD Silhouette
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Choose a vector shape for the elevation diagram, or upload a custom product thumbnail.
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>Upload Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="sr-only"
                      />
                    </label>
                    {customImageUrl && (
                      <button
                        type="button"
                        onClick={() => setCustomImageUrl(undefined)}
                        className="px-2 py-1 text-[11px] text-red-600 hover:bg-red-50 rounded"
                      >
                        Clear Upload
                      </button>
                    )}
                  </div>
                </div>

                {customImageUrl && (
                  <div className="flex items-center gap-3 p-2 bg-white border border-slate-200 rounded-lg">
                    <ProductTypeImage
                      visualType={visualType}
                      customImageUrl={customImageUrl}
                      size="md"
                    />
                    <div className="text-[11px] text-slate-600">
                      Custom product image uploaded. Select a CAD silhouette below for how it draws on the door elevation.
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5 max-h-44 overflow-y-auto p-0.5">
                  {VISUAL_TYPE_OPTIONS.map((opt) => {
                    const isSelected = visualType === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setVisualType(opt.value)}
                        title={opt.label}
                        className={`flex flex-col items-center p-1.5 rounded-lg border text-center transition-colors ${
                          isSelected
                            ? 'bg-blue-50 border-blue-600 ring-1 ring-blue-600/20'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <ProductTypeImage
                          visualType={opt.value}
                          size="sm"
                          className="w-8 h-8 border-0 bg-transparent"
                        />
                        <span className="text-[9px] text-slate-700 leading-tight mt-1 line-clamp-2">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: Interactive Door Placement Editor */}
            <div className="lg:col-span-5 border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-3">
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Visualizer Door Placement
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  Use <strong>Auto</strong> to follow the door&apos;s Mount Zone &amp; Handing, or switch to <strong>Custom Coordinates</strong> and click/drag on the door below.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Mount Zone (Drag-Drop Target &amp; Auto Rule)
                </label>
                <select
                  value={mountZone}
                  onChange={(e) => {
                    const nextZone = e.target.value as MountZone;
                    setMountZone(nextZone);
                    if (!useCustomPlacement) {
                      setPlacement(getDefaultPlacementForZone(nextZone, 'LH'));
                    }
                  }}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                >
                  {MOUNT_ZONES.map((z) => (
                    <option key={z.value} value={z.value}>
                      {z.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-200/70 rounded-lg">
                <button
                  type="button"
                  onClick={() => setUseCustomPlacement(false)}
                  className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md transition-colors ${
                    !useCustomPlacement
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Auto (Zone + Handing)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!useCustomPlacement) {
                      setPlacement(getDefaultPlacementForZone(mountZone, 'LH'));
                    }
                    setUseCustomPlacement(true);
                  }}
                  className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md transition-colors ${
                    useCustomPlacement
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Custom Coordinates
                </button>
              </div>

              {/* Interactive Mini Door Canvas */}
              <div className="cad-grid-bg border border-slate-200 rounded-lg p-2 flex flex-col items-center">
                <svg
                  ref={previewSvgRef}
                  viewBox="0 0 220 260"
                  className="w-full max-w-[220px] h-auto select-none cursor-crosshair"
                  onPointerDown={(e) => {
                    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
                    setIsDraggingPin(true);
                    updatePlacementFromPointer(e.clientX, e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (isDraggingPin) {
                      updatePlacementFromPointer(e.clientX, e.clientY);
                    }
                  }}
                  onPointerUp={() => setIsDraggingPin(false)}
                >
                  {/* Floor Line */}
                  <line x1="20" y1={leafY + leafH} x2="200" y2={leafY + leafH} stroke="#64748B" strokeWidth="1.2" />
                  {/* Frame */}
                  <rect
                    x={leafX - 7}
                    y={leafY - 7}
                    width={leafW + 14}
                    height={leafH + 7}
                    fill="#E2E8F0"
                    stroke="#475569"
                    strokeWidth="1.2"
                  />
                  {/* Door Leaf */}
                  <rect
                    x={leafX}
                    y={leafY}
                    width={leafW}
                    height={leafH}
                    fill="#F8FAFC"
                    stroke="#334155"
                    strokeWidth="1.2"
                  />
                  {/* Dashed Swing */}
                  <polyline
                    points={`${leafX},${leafY} ${leafX + leafW},${leafY + leafH / 2} ${leafX},${leafY + leafH}`}
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="0.8"
                    strokeDasharray="3 3"
                  />
                  {/* Center Crosshair */}
                  <line
                    x1={pinSvgX}
                    y1={leafY - 12}
                    x2={pinSvgX}
                    y2={leafY + leafH + 6}
                    stroke="#3B82F6"
                    strokeWidth="0.7"
                    strokeDasharray="2 2"
                    opacity="0.6"
                  />
                  <line
                    x1={leafX - 16}
                    y1={pinSvgY}
                    x2={leafX + leafW + 16}
                    y2={pinSvgY}
                    stroke="#3B82F6"
                    strokeWidth="0.7"
                    strokeDasharray="2 2"
                    opacity="0.6"
                  />
                  {/* Placement Marker */}
                  <circle
                    cx={pinSvgX}
                    cy={pinSvgY}
                    r={12}
                    fill="rgba(29, 78, 216, 0.16)"
                    stroke="#1D4ED8"
                    strokeWidth="1.5"
                  />
                  <circle cx={pinSvgX} cy={pinSvgY} r={4.5} fill="#1D4ED8" />
                </svg>
                <span className="text-[10px] text-slate-500 mt-1">
                  Click or drag pin on door to position
                </span>
              </div>

              {/* Numeric X / Y / Scale Controls */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    X Pos (%)
                  </label>
                  <input
                    type="number"
                    min={-20}
                    max={120}
                    value={activePlacement.anchorX}
                    onChange={(e) => {
                      setUseCustomPlacement(true);
                      setPlacement((p) => ({
                        ...p,
                        anchorX: Math.max(-20, Math.min(120, Number(e.target.value) || 0)),
                      }));
                    }}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Y Pos (%)
                  </label>
                  <input
                    type="number"
                    min={-6}
                    max={104}
                    value={activePlacement.anchorY}
                    onChange={(e) => {
                      setUseCustomPlacement(true);
                      setPlacement((p) => ({
                        ...p,
                        anchorY: Math.max(-6, Math.min(104, Number(e.target.value) || 0)),
                      }));
                    }}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Scale
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    max={2}
                    step={0.1}
                    value={activePlacement.scale ?? 1}
                    onChange={(e) => {
                      setUseCustomPlacement(true);
                      setPlacement((p) => ({
                        ...p,
                        scale: Math.max(0.5, Math.min(2, Number(e.target.value) || 1)),
                      }));
                    }}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              {useCustomPlacement && (
                <button
                  type="button"
                  onClick={() => {
                    setUseCustomPlacement(false);
                    setPlacement(getDefaultPlacementForZone(mountZone, 'LH'));
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-600 hover:text-slate-900"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset to Auto ({mountZone})</span>
                </button>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
            >
              {isEditing ? 'Save Product Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
