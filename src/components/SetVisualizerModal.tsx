import React, { useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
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
  HardwarePlacement,
  IronmongerySet,
} from '../types/spec';
import {
  getAllowedMaterialsForDoorType,
  getCatalogItem,
  getDoorTypeMeta,
  isDoubleLeafType,
  isSlidingType,
} from '../utils/scheduleHelpers';
import { DoorVisualizerCanvas } from './DoorVisualizerCanvas';

interface SetVisualizerModalProps {
  set: IronmongerySet;
  doors: DoorSpec[];
  catalog: HardwareCatalogItem[];
  onClose: () => void;
  onUpdateSet: (setId: string, patch: Partial<IronmongerySet>) => void;
  onSavePlacementToProduct: (
    catalogId: string,
    placement: HardwarePlacement
  ) => void;
  onEditProduct: (item: HardwareCatalogItem) => void;
  onOpenDoorInConfigurator?: (doorId: string) => void;
}

export const SetVisualizerModal: React.FC<SetVisualizerModalProps> = ({
  set,
  doors,
  catalog,
  onClose,
  onUpdateSet,
  onSavePlacementToProduct,
  onEditProduct,
  onOpenDoorInConfigurator,
}) => {
  const assignedDoors = useMemo(
    () => doors.filter((d) => d.ironmongerySetId === set.id),
    [doors, set.id]
  );

  const [selectedDoorId, setSelectedDoorId] = useState<string>(
    assignedDoors[0]?.id || ''
  );

  const baseDoor = useMemo<DoorSpec>(() => {
    const matched = assignedDoors.find((d) => d.id === selectedDoorId);
    if (matched) return matched;
    return {
      id: 'set-preview-door',
      doorNumber: set.code || 'PREVIEW',
      typeMark: 'SET-PREVIEW',
      location: set.name,
      level: 'Preview',
      doorType: 'Single',
      handing: 'LH',
      width: 926,
      height: 2100,
      doorMaterial: 'Timber',
      finish: 'Satin Stainless Steel (SSS)',
      ironmongerySetId: set.id,
      customItems: null,
    };
  }, [assignedDoors, selectedDoorId, set.id, set.code, set.name]);

  const [previewDoor, setPreviewDoor] = useState<DoorSpec>(baseDoor);
  const [selectedCatalogId, setSelectedCatalogId] = useState<string | null>(null);

  const handleSelectAssignedDoor = (doorId: string) => {
    setSelectedDoorId(doorId);
    const matched = assignedDoors.find((d) => d.id === doorId);
    if (matched) {
      setPreviewDoor(matched);
    }
  };

  const handleDoorTypeChange = (nextType: DoorType) => {
    const meta = getDoorTypeMeta(nextType);
    const nextIsDouble = isDoubleLeafType(nextType);
    const nextIsSliding = isSlidingType(nextType);
    const allowedMats = getAllowedMaterialsForDoorType(nextType);
    setPreviewDoor((prev) => ({
      ...prev,
      doorType: nextType,
      width: meta.defaultWidth,
      height: meta.defaultHeight,
      doorMaterial: allowedMats.includes(prev.doorMaterial)
        ? prev.doorMaterial
        : allowedMats[0],
      handing: nextIsDouble
        ? 'Double'
        : nextIsSliding && (prev.handing === 'LHR' || prev.handing === 'RHR' || prev.handing === 'Double')
        ? 'LH'
        : prev.handing === 'Double'
        ? 'LH'
        : prev.handing,
    }));
  };

  const handleDropHardware = (catalogId: string) => {
    const cat = getCatalogItem(catalogId, catalog);
    if (!cat) return;
    const exists = set.items.find((i) => i.catalogId === catalogId);
    const nextItems = exists
      ? set.items.map((i) =>
          i.catalogId === catalogId ? { ...i, quantity: i.quantity + 1 } : i
        )
      : [...set.items, { catalogId: cat.id, quantity: cat.defaultQty }];
    onUpdateSet(set.id, { items: nextItems });
    setSelectedCatalogId(cat.id);
  };

  const handleRemoveHardware = (catalogId: string) => {
    onUpdateSet(set.id, {
      items: set.items.filter((i) => i.catalogId !== catalogId),
    });
    if (selectedCatalogId === catalogId) {
      setSelectedCatalogId(null);
    }
  };

  const handleUpdateItemPlacement = (
    catalogId: string,
    placement: HardwarePlacement | undefined
  ) => {
    onUpdateSet(set.id, {
      items: set.items.map((i) =>
        i.catalogId === catalogId ? { ...i, placement } : i
      ),
    });
  };

  const isDouble = isDoubleLeafType(previewDoor.doorType);
  const isSliding = isSlidingType(previewDoor.doorType);
  const allowedMaterials = getAllowedMaterialsForDoorType(previewDoor.doorType);
  const swingDoorTypes = DOOR_TYPES.filter((t) => t.category === 'Swing');
  const slidingDoorTypes = DOOR_TYPES.filter((t) => t.category === 'Sliding');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[1px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="set-visualizer-title"
        className="w-full max-w-5xl h-[88vh] max-h-[820px] flex flex-col bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                {set.code}
              </span>
              <h2
                id="set-visualizer-title"
                className="text-base font-semibold text-slate-900 truncate"
              >
                {set.name} — Door Elevation Visualizer
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Previewing {set.items.length} specified hardware component
              {set.items.length === 1 ? '' : 's'} ({set.items.reduce((s, i) => s + i.quantity, 0)} total units)
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {assignedDoors.some((d) => d.id === selectedDoorId) &&
              onOpenDoorInConfigurator && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDoorInConfigurator(selectedDoorId);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Open in Configurator</span>
                </button>
              )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close door visualizer"
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Door Configuration Preview Strip */}
        <div className="flex flex-wrap items-center gap-2.5 px-5 py-2.5 border-b border-slate-200 bg-slate-50 text-xs shrink-0">
          {assignedDoors.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Assigned Door:</span>
              <select
                aria-label="Select assigned door to preview"
                value={selectedDoorId}
                onChange={(e) => handleSelectAssignedDoor(e.target.value)}
                className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
              >
                {assignedDoors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.doorNumber} — {d.location}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Door Type:</span>
            <select
              aria-label="Preview door type"
              value={previewDoor.doorType}
              onChange={(e) => handleDoorTypeChange(e.target.value as DoorType)}
              className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
            >
              <optgroup label="Swing Doors">
                {swingDoorTypes.map((dt) => (
                  <option key={dt.value} value={dt.value}>
                    {dt.value}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Sliding Doors">
                {slidingDoorTypes.map((dt) => (
                  <option key={dt.value} value={dt.value}>
                    {dt.value}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Material:</span>
            <select
              aria-label="Preview door material"
              value={previewDoor.doorMaterial}
              onChange={(e) =>
                setPreviewDoor((prev) => ({
                  ...prev,
                  doorMaterial: e.target.value as DoorMaterial,
                }))
              }
              className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
            >
              {allowedMaterials.map((mat) => (
                <option key={mat} value={mat}>
                  {mat}
                </option>
              ))}
            </select>
          </div>

          {!isDouble && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">
                {isSliding ? 'Slide Dir:' : 'Handing:'}
              </span>
              <select
                aria-label="Preview handing"
                value={previewDoor.handing}
                onChange={(e) =>
                  setPreviewDoor((prev) => ({
                    ...prev,
                    handing: e.target.value as DoorHanding,
                  }))
                }
                className="px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
              >
                {DOOR_HANDINGS.filter((h) =>
                  isSliding ? h.value === 'LH' || h.value === 'RH' : h.value !== 'Double'
                ).map((h) => (
                  <option key={h.value} value={h.value}>
                    {h.value}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Finish:</span>
            <select
              aria-label="Preview hardware finish"
              value={previewDoor.finish}
              onChange={(e) =>
                setPreviewDoor((prev) => ({
                  ...prev,
                  finish: e.target.value as HardwareFinish,
                }))
              }
              className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600 max-w-[200px]"
            >
              {HARDWARE_FINISHES.map((fin) => (
                <option key={fin.value} value={fin.value}>
                  {fin.value}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Interactive Elevation Visualizer */}
        <div className="flex-1 min-h-0 p-4 bg-slate-50">
          <DoorVisualizerCanvas
            door={previewDoor}
            items={set.items}
            catalog={catalog}
            draggedCatalogItem={null}
            selectedCatalogId={selectedCatalogId}
            onSelectCatalogItem={setSelectedCatalogId}
            onDropHardware={handleDropHardware}
            onRemoveHardware={handleRemoveHardware}
            onUpdateDoorHanding={(handing) =>
              setPreviewDoor((prev) => ({ ...prev, handing }))
            }
            onUpdateItemPlacement={handleUpdateItemPlacement}
            onSavePlacementToProduct={onSavePlacementToProduct}
            onEditProduct={onEditProduct}
          />
        </div>
      </div>
    </div>
  );
};
