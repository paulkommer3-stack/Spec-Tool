import React, { useState } from 'react';
import {
  DOOR_HANDINGS,
  DOOR_TYPES,
  HARDWARE_FINISHES,
} from '../data/catalog';
import {
  DoorHanding,
  DoorMaterial,
  DoorSpec,
  DoorType,
  HardwareCatalogItem,
  HardwareFinish,
  HardwareSetItem,
  IronmongerySet,
} from '../types/spec';
import {
  getAllowedMaterialsForDoorType,
  getCatalogItem,
  getDoorTypeMeta,
  getIronmongerySet,
  isDoubleLeafType,
  isSlidingType,
} from '../utils/scheduleHelpers';
import { Minus, Pencil, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { ProductTypeImage } from './ProductTypeImage';

interface DoorInspectorPanelProps {
  door: DoorSpec;
  sets: IronmongerySet[];
  catalog: HardwareCatalogItem[];
  resolvedItems: HardwareSetItem[];
  selectedCatalogId: string | null;
  onSelectCatalogItem: (catalogId: string | null) => void;
  onUpdateDoor: (patch: Partial<DoorSpec>) => void;
  onUpdateItemQty: (catalogId: string, delta: number) => void;
  onUpdateItemNotes: (catalogId: string, notes: string) => void;
  onRemoveItem: (catalogId: string) => void;
  onResetCustomToSet: () => void;
  onApplyCustomToSet: () => void;
  onSaveCustomAsNewSet: (setName: string) => void;
  onEditProduct?: (item: HardwareCatalogItem) => void;
}

export const DoorInspectorPanel: React.FC<DoorInspectorPanelProps> = ({
  door,
  sets,
  catalog,
  resolvedItems,
  selectedCatalogId,
  onSelectCatalogItem,
  onUpdateDoor,
  onUpdateItemQty,
  onUpdateItemNotes,
  onRemoveItem,
  onResetCustomToSet,
  onApplyCustomToSet,
  onSaveCustomAsNewSet,
  onEditProduct,
}) => {
  const [tab, setTab] = useState<'hardware' | 'properties'>('hardware');
  const [newSetName, setNewSetName] = useState('');
  const [showNewSetInput, setShowNewSetInput] = useState(false);

  const assignedSet = getIronmongerySet(door.ironmongerySetId, sets);
  const isCustomized = Boolean(door.customItems && door.customItems.length > 0);
  const allowedMaterials = getAllowedMaterialsForDoorType(door.doorType);
  const swingDoorTypes = DOOR_TYPES.filter((t) => t.category === 'Swing');
  const slidingDoorTypes = DOOR_TYPES.filter((t) => t.category === 'Sliding');
  const handingOptions = isDoubleLeafType(door.doorType)
    ? DOOR_HANDINGS.filter((h) => h.value === 'Double')
    : isSlidingType(door.doorType)
    ? DOOR_HANDINGS.filter((h) => h.value === 'LH' || h.value === 'RH')
    : DOOR_HANDINGS.filter((h) => h.value !== 'Double');

  const handleSaveNewSet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSetName.trim()) return;
    onSaveCustomAsNewSet(newSetName.trim());
    setNewSetName('');
    setShowNewSetInput(false);
  };

  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Inspector Tab Switcher */}
      <div className="px-3 py-2.5 border-b border-slate-200 bg-slate-50/70">
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('properties')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'properties'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Door Properties
          </button>
          <button
            type="button"
            onClick={() => setTab('hardware')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'hardware'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mounted Items ({resolvedItems.length})
          </button>
        </div>
      </div>

      {/* Inspector Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'properties' ? (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Door Number
                </label>
                <input
                  type="text"
                  value={door.doorNumber}
                  onChange={(e) => onUpdateDoor({ doorNumber: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Type Mark
                </label>
                <input
                  type="text"
                  value={door.typeMark}
                  onChange={(e) => onUpdateDoor({ typeMark: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Location
                </label>
                <input
                  type="text"
                  value={door.location}
                  onChange={(e) => onUpdateDoor({ location: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Level
                </label>
                <input
                  type="text"
                  value={door.level}
                  onChange={(e) => onUpdateDoor({ level: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {isSlidingType(door.doorType) ? 'Slide Dir.' : 'Handing'}
                </label>
                <select
                  value={door.handing}
                  onChange={(e) =>
                    onUpdateDoor({ handing: e.target.value as DoorHanding })
                  }
                  className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  {handingOptions.map((h) => (
                    <option key={h.value} value={h.value}>
                      {h.value}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Width (mm)
                </label>
                <input
                  type="number"
                  min={500}
                  max={3000}
                  step={10}
                  value={door.width}
                  onChange={(e) =>
                    onUpdateDoor({
                      width: Math.max(400, parseInt(e.target.value, 10) || 900),
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Height (mm)
                </label>
                <input
                  type="number"
                  min={1500}
                  max={3600}
                  step={10}
                  value={door.height}
                  onChange={(e) =>
                    onUpdateDoor({
                      height: Math.max(1500, parseInt(e.target.value, 10) || 2100),
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Door Type
                </label>
                <select
                  value={door.doorType}
                  onChange={(e) => {
                    const nextType = e.target.value as DoorType;
                    const meta = getDoorTypeMeta(nextType);
                    const nextIsDouble = isDoubleLeafType(nextType);
                    const nextIsSliding = isSlidingType(nextType);
                    const nextAllowedMats = getAllowedMaterialsForDoorType(nextType);
                    const patch: Partial<DoorSpec> = {
                      doorType: nextType,
                      doorMaterial: nextAllowedMats.includes(door.doorMaterial)
                        ? door.doorMaterial
                        : nextAllowedMats[0],
                      handing: nextIsDouble
                        ? 'Double'
                        : nextIsSliding && (door.handing === 'LHR' || door.handing === 'RHR' || door.handing === 'Double')
                        ? 'LH'
                        : door.handing === 'Double'
                        ? 'LH'
                        : door.handing,
                    };
                    if (isDoubleLeafType(door.doorType) !== nextIsDouble || isSlidingType(door.doorType) !== nextIsSliding) {
                      patch.width = meta.defaultWidth;
                      patch.height = meta.defaultHeight;
                    }
                    onUpdateDoor(patch);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  <optgroup label="Swing Doors">
                    {swingDoorTypes.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.value}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Sliding Doors">
                    {slidingDoorTypes.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.value}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Construction Material
                </label>
                <select
                  value={door.doorMaterial}
                  onChange={(e) =>
                    onUpdateDoor({ doorMaterial: e.target.value as DoorMaterial })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  {allowedMaterials.map((mat) => (
                    <option key={mat} value={mat}>
                      {mat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Hardware Finish
              </label>
              <select
                value={door.finish}
                onChange={(e) =>
                  onUpdateDoor({ finish: e.target.value as HardwareFinish })
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {HARDWARE_FINISHES.map((fin) => (
                  <option key={fin.value} value={fin.value}>
                    {fin.value}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ironmongery Set
              </label>
              <select
                value={door.ironmongerySetId}
                onChange={(e) =>
                  onUpdateDoor({
                    ironmongerySetId: e.target.value,
                    customItems: null,
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                <option value="">— Unassigned —</option>
                {sets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
              {isCustomized && (
                <p className="mt-1.5 text-[11px] text-amber-700">
                  Custom hardware overrides active for this door. Open Mounted Items to sync or reset.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Specification Notes
              </label>
              <textarea
                rows={3}
                value={door.notes || ''}
                onChange={(e) => onUpdateDoor({ notes: e.target.value })}
                placeholder="Fire seals, access wiring, threshold details..."
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-none"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Set Header Summary */}
            <div className="pb-3 border-b border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-900 truncate">
                  {assignedSet ? `${assignedSet.code} · ${assignedSet.name}` : 'Custom Specification'}
                </div>
                {isCustomized && (
                  <span className="text-[11px] font-medium text-amber-700 shrink-0">
                    Modified
                  </span>
                )}
              </div>

              {isCustomized && (
                <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                  {assignedSet && (
                    <button
                      type="button"
                      onClick={onApplyCustomToSet}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-md transition-colors"
                    >
                      <Save className="w-3 h-3" />
                      <span>Update {assignedSet.code}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowNewSetInput((v) => !v)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-md transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Save New Set</span>
                  </button>
                  {assignedSet && (
                    <button
                      type="button"
                      onClick={onResetCustomToSet}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              )}

              {showNewSetInput && (
                <form onSubmit={handleSaveNewSet} className="mt-2.5 flex gap-1.5">
                  <input
                    type="text"
                    value={newSetName}
                    onChange={(e) => setNewSetName(e.target.value)}
                    placeholder="New set title..."
                    className="flex-1 px-2.5 py-1 text-xs border border-slate-200 rounded-md focus:outline-none focus:border-blue-600"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 text-xs font-medium bg-blue-700 text-white rounded-md hover:bg-blue-800"
                  >
                    Create
                  </button>
                </form>
              )}
            </div>

            {/* Mounted Items List */}
            {resolvedItems.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                No hardware mounted yet. Drag components from the Hardware Catalog onto the door drawing.
              </div>
            ) : (
              <div className="space-y-2">
                {resolvedItems.map((entry) => {
                  const cat = getCatalogItem(entry.catalogId, catalog);
                  if (!cat) return null;
                  const isSelected = selectedCatalogId === cat.id;
                  const effectivePlacement = entry.placement || cat.placement;

                  return (
                    <div
                      key={cat.id}
                      onClick={() => onSelectCatalogItem(cat.id)}
                      className={`p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50/40'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <ProductTypeImage
                          visualType={cat.visualType}
                          customImageUrl={cat.customImageUrl}
                          label={cat.name}
                          size="sm"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold text-slate-700">
                              {cat.code}
                            </span>
                            <span className="text-[11px] text-slate-400 truncate">
                              {effectivePlacement
                                ? `Pos ${effectivePlacement.anchorX}%,${effectivePlacement.anchorY}%`
                                : cat.mountZone}
                            </span>
                          </div>
                          <div className="text-xs font-medium text-slate-900 mt-0.5 leading-snug">
                            {cat.name}
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          {onEditProduct && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditProduct(cat);
                              }}
                              title="Edit product & placement"
                              className="p-1 text-slate-400 hover:text-blue-700 rounded transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveItem(cat.id);
                            }}
                            title="Remove item"
                            className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-100">
                        <input
                          type="text"
                          value={entry.notes || ''}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => onUpdateItemNotes(cat.id, e.target.value)}
                          placeholder="Add fixing note..."
                          className="flex-1 min-w-0 px-2 py-1 text-[11px] text-slate-700 bg-slate-50 border border-slate-200 rounded focus:outline-none focus:bg-white focus:border-blue-500"
                        />

                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => onUpdateItemQty(cat.id, -1)}
                            className="w-6 h-6 inline-flex items-center justify-center rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-8 text-center font-mono tabular-nums text-xs font-semibold text-slate-900">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateItemQty(cat.id, 1)}
                            className="w-6 h-6 inline-flex items-center justify-center rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
