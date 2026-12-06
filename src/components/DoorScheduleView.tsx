import React, { useMemo, useState } from 'react';
import {
  Copy,
  FileSpreadsheet,
  FileText,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  DOOR_HANDINGS,
  DOOR_MATERIALS,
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
  IronmongerySet,
  ProjectInfo,
} from '../types/spec';
import {
  createNewDoor,
  getAllowedMaterialsForDoorType,
  getCatalogItem,
  getDoorTypeMeta,
  getIronmongerySet,
  isDoubleLeafType,
  isSlidingType,
  resolveDoorItems,
} from '../utils/scheduleHelpers';

interface DoorScheduleViewProps {
  project: ProjectInfo;
  doors: DoorSpec[];
  sets: IronmongerySet[];
  catalog: HardwareCatalogItem[];
  onOpenDoorInConfigurator: (doorId: string) => void;
  onUpdateDoor: (doorId: string, patch: Partial<DoorSpec>) => void;
  onAddDoor: (door: DoorSpec) => void;
  onDuplicateDoor: (doorId: string) => void;
  onDeleteDoor: (doorId: string) => void;
  onOpenCreateModal: () => void;
  onUpdateDoorSet: (doorId: string, setId: string) => void;
  onExportPdf: () => void;
  onExportExcel: () => void;
}

export const DoorScheduleView: React.FC<DoorScheduleViewProps> = ({
  project,
  doors,
  sets,
  catalog,
  onOpenDoorInConfigurator,
  onUpdateDoor,
  onAddDoor,
  onDuplicateDoor,
  onDeleteDoor,
  onOpenCreateModal,
  onUpdateDoorSet,
  onExportPdf,
  onExportExcel,
}) => {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [materialFilter, setMaterialFilter] = useState('all');
  const [setFilter, setSetFilter] = useState('all');

  // Inline quick-entry state for schedule-driven door type allocation
  const [quickDraft, setQuickDraft] = useState<DoorSpec>(() =>
    createNewDoor(doors, sets)
  );

  const levels = useMemo(() => {
    const unique = Array.from(new Set(doors.map((d) => d.level).filter(Boolean)));
    return unique.sort();
  }, [doors]);

  const filteredDoors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doors.filter((door) => {
      const matchesLevel = levelFilter === 'all' || door.level === levelFilter;
      const matchesType = typeFilter === 'all' || door.doorType === typeFilter;
      const matchesMat =
        materialFilter === 'all' || door.doorMaterial === materialFilter;
      const matchesSet = setFilter === 'all' || door.ironmongerySetId === setFilter;
      const matchesQuery =
        !q ||
        door.doorNumber.toLowerCase().includes(q) ||
        door.typeMark.toLowerCase().includes(q) ||
        door.location.toLowerCase().includes(q) ||
        door.doorType.toLowerCase().includes(q) ||
        door.doorMaterial.toLowerCase().includes(q);
      return (
        matchesLevel && matchesType && matchesMat && matchesSet && matchesQuery
      );
    });
  }, [doors, search, levelFilter, typeFilter, materialFilter, setFilter]);

  const totalHardwareUnits = useMemo(
    () =>
      doors.reduce(
        (sum, d) =>
          sum + resolveDoorItems(d, sets).reduce((s, item) => s + item.quantity, 0),
        0
      ),
    [doors, sets]
  );

  const handleRowDoorTypeChange = (door: DoorSpec, nextType: DoorType) => {
    const meta = getDoorTypeMeta(nextType);
    const wasDouble = isDoubleLeafType(door.doorType);
    const willBeDouble = isDoubleLeafType(nextType);
    const willBeSliding = isSlidingType(nextType);
    const allowedMats = getAllowedMaterialsForDoorType(nextType);
    const nextHanding: DoorHanding = willBeDouble
      ? 'Double'
      : willBeSliding && (door.handing === 'LHR' || door.handing === 'RHR' || door.handing === 'Double')
      ? 'LH'
      : door.handing === 'Double'
      ? 'LH'
      : door.handing;

    const patch: Partial<DoorSpec> = {
      doorType: nextType,
      handing: nextHanding,
      doorMaterial: allowedMats.includes(door.doorMaterial)
        ? door.doorMaterial
        : allowedMats[0],
    };
    if (wasDouble !== willBeDouble || isSlidingType(door.doorType) !== willBeSliding) {
      patch.width = meta.defaultWidth;
      patch.height = meta.defaultHeight;
    }
    onUpdateDoor(door.id, patch);
  };

  const handleQuickDoorTypeChange = (nextType: DoorType) => {
    const meta = getDoorTypeMeta(nextType);
    const nextIsDouble = isDoubleLeafType(nextType);
    const nextIsSliding = isSlidingType(nextType);
    const allowedMats = getAllowedMaterialsForDoorType(nextType);
    setQuickDraft((prev) => ({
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

  const swingDoorTypes = DOOR_TYPES.filter((t) => t.category === 'Swing');
  const slidingDoorTypes = DOOR_TYPES.filter((t) => t.category === 'Sliding');
  const quickAllowedMaterials = getAllowedMaterialsForDoorType(quickDraft.doorType);

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickDraft.doorNumber.trim()) return;
    const newDoor: DoorSpec = {
      ...quickDraft,
      id: `door-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      doorNumber: quickDraft.doorNumber.trim(),
      typeMark: quickDraft.typeMark.trim() || 'TM-STD',
      location: quickDraft.location.trim() || 'Unspecified Location',
      level: quickDraft.level.trim() || 'Ground',
    };
    onAddDoor(newDoor);
    setQuickDraft(createNewDoor([...doors, newDoor], sets));
  };

  return (
    <div className="space-y-5">
      {/* Schedule Header & Export Strip */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="text-xs text-slate-500">
            <span>{project.projectReference || 'Project Reference'}</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span>Rev {project.revisionDate}</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span>{project.architectName}</span>
          </div>
          <h1 className="text-xl font-semibold text-slate-900 mt-1">
            Door Hardware Schedule
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5 text-slate-500" />
            <span>Download PDF</span>
          </button>
          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
            <span>Download Excel</span>
          </button>
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Door</span>
          </button>
        </div>
      </div>

      {/* Summary Figures Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
          <div className="text-xs text-slate-500">Scheduled Doors</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
            {doors.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
          <div className="text-xs text-slate-500">Hardware Units</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
            {totalHardwareUnits}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
          <div className="text-xs text-slate-500">Ironmongery Sets</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
            {sets.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
          <div className="text-xs text-slate-500">Estimated Supply Date</div>
          <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-1.5">
            {project.estimatedSupplyDate || 'Not set'}
          </div>
        </div>
      </div>

      {/* Quick Inline Schedule Entry */}
      <form
        onSubmit={handleQuickAddSubmit}
        className="bg-white border border-slate-200 rounded-xl p-3.5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-9 gap-2.5 items-end"
      >
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Door No. *
          </label>
          <input
            type="text"
            required
            value={quickDraft.doorNumber}
            onChange={(e) =>
              setQuickDraft({ ...quickDraft, doorNumber: e.target.value })
            }
            className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Type Mark
          </label>
          <input
            type="text"
            value={quickDraft.typeMark}
            onChange={(e) =>
              setQuickDraft({ ...quickDraft, typeMark: e.target.value })
            }
            className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Level
          </label>
          <input
            type="text"
            value={quickDraft.level}
            onChange={(e) =>
              setQuickDraft({ ...quickDraft, level: e.target.value })
            }
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
          />
        </div>
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Location
          </label>
          <input
            type="text"
            value={quickDraft.location}
            onChange={(e) =>
              setQuickDraft({ ...quickDraft, location: e.target.value })
            }
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Door Type
          </label>
          <select
            value={quickDraft.doorType}
            onChange={(e) =>
              handleQuickDoorTypeChange(e.target.value as DoorType)
            }
            className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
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
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Material
          </label>
          <select
            value={quickDraft.doorMaterial}
            onChange={(e) =>
              setQuickDraft({
                ...quickDraft,
                doorMaterial: e.target.value as DoorMaterial,
              })
            }
            className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
          >
            {quickAllowedMaterials.map((mat) => (
              <option key={mat} value={mat}>
                {mat}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Hardware Set
          </label>
          <select
            value={quickDraft.ironmongerySetId}
            onChange={(e) =>
              setQuickDraft({
                ...quickDraft,
                ironmongerySetId: e.target.value,
              })
            }
            className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
          >
            <option value="">Unassigned</option>
            {sets.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add to Schedule</span>
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search door number, type mark, location..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <select
          aria-label="Filter by level"
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-600"
        >
          <option value="all">All Levels</option>
          {levels.map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by door type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-600"
        >
          <option value="all">All Door Types</option>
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

        <select
          aria-label="Filter by construction material"
          value={materialFilter}
          onChange={(e) => setMaterialFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-600"
        >
          <option value="all">All Materials</option>
          {DOOR_MATERIALS.map((mat) => (
            <option key={mat} value={mat}>
              {mat}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by ironmongery set"
          value={setFilter}
          onChange={(e) => setSetFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-600"
        >
          <option value="all">All Ironmongery Sets</option>
          {sets.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} — {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* High-Density Editable Schedule Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredDoors.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="text-sm font-medium text-slate-900">
              {doors.length === 0
                ? 'No doors in this project schedule yet'
                : 'No doors match your current filters'}
            </p>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              {doors.length === 0
                ? 'Add a door above to allocate its door type and configure hardware.'
                : 'Try clearing the search query or filters.'}
            </p>
            {doors.length === 0 && (
              <button
                type="button"
                onClick={onOpenCreateModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create First Door</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 px-3 whitespace-nowrap">Door No.</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Type Mark</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Level</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Location</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Door Type</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap text-center">Hand</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap text-right">Width</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap text-right">Height</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Construction Material</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Finish</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Ironmongery Set</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap text-right">Units</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredDoors.map((door) => {
                  const items = resolveDoorItems(door, sets);
                  const unitSum = items.reduce((s, i) => s + i.quantity, 0);
                  const assignedSet = getIronmongerySet(door.ironmongerySetId, sets);
                  const isCustom = Boolean(door.customItems && door.customItems.length > 0);
                  const isDouble = isDoubleLeafType(door.doorType);
                  const itemPreview = items
                    .slice(0, 3)
                    .map((i) => getCatalogItem(i.catalogId, catalog)?.code)
                    .filter(Boolean)
                    .join(', ');

                  return (
                    <tr
                      key={door.id}
                      className="hover:bg-slate-50/80 transition-colors group"
                    >
                      <td className="py-2 px-3 whitespace-nowrap">
                        <input
                          type="text"
                          aria-label={`Door number for ${door.doorNumber}`}
                          value={door.doorNumber}
                          onChange={(e) =>
                            onUpdateDoor(door.id, { doorNumber: e.target.value })
                          }
                          className="w-20 px-2 py-1 text-xs font-mono font-semibold text-slate-900 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-blue-600 rounded focus:outline-none"
                        />
                      </td>
                      <td className="py-2 px-2.5 whitespace-nowrap">
                        <input
                          type="text"
                          aria-label={`Type mark for ${door.doorNumber}`}
                          value={door.typeMark}
                          onChange={(e) =>
                            onUpdateDoor(door.id, { typeMark: e.target.value })
                          }
                          className="w-22 px-2 py-1 text-xs font-mono text-slate-700 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-blue-600 rounded focus:outline-none"
                        />
                      </td>
                      <td className="py-2 px-2.5 whitespace-nowrap">
                        <input
                          type="text"
                          aria-label={`Level for ${door.doorNumber}`}
                          value={door.level}
                          onChange={(e) =>
                            onUpdateDoor(door.id, { level: e.target.value })
                          }
                          className="w-22 px-2 py-1 text-xs text-slate-700 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-blue-600 rounded focus:outline-none"
                        />
                      </td>
                      <td className="py-2 px-2.5 whitespace-nowrap">
                        <input
                          type="text"
                          aria-label={`Location for ${door.doorNumber}`}
                          value={door.location}
                          onChange={(e) =>
                            onUpdateDoor(door.id, { location: e.target.value })
                          }
                          className="w-44 px-2 py-1 text-xs font-medium text-slate-900 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-blue-600 rounded focus:outline-none"
                        />
                      </td>
                      <td className="py-2 px-2.5 whitespace-nowrap">
                        <select
                          aria-label={`Door type for ${door.doorNumber}`}
                          value={door.doorType}
                          onChange={(e) =>
                            handleRowDoorTypeChange(door, e.target.value as DoorType)
                          }
                          className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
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
                      </td>
                      <td className="py-2 px-2.5 text-center whitespace-nowrap">
                        {isDouble ? (
                          <span className="font-mono text-xs text-slate-600">
                            Double
                          </span>
                        ) : (
                          <select
                            aria-label={`Handing for ${door.doorNumber}`}
                            value={door.handing}
                            onChange={(e) =>
                              onUpdateDoor(door.id, {
                                handing: e.target.value as DoorHanding,
                              })
                            }
                            className="px-1.5 py-1 text-xs font-mono bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
                          >
                            {DOOR_HANDINGS.filter((h) =>
                              isSlidingType(door.doorType)
                                ? h.value === 'LH' || h.value === 'RH'
                                : h.value !== 'Double'
                            ).map((h) => (
                              <option key={h.value} value={h.value}>
                                {h.value}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="py-2 px-2.5 text-right whitespace-nowrap">
                        <input
                          type="number"
                          aria-label={`Width for ${door.doorNumber}`}
                          min={400}
                          max={3000}
                          step={10}
                          value={door.width}
                          onChange={(e) =>
                            onUpdateDoor(door.id, {
                              width: Math.max(400, parseInt(e.target.value, 10) || 926),
                            })
                          }
                          className="w-16 px-1.5 py-1 text-xs text-right font-mono tabular-nums text-slate-700 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-blue-600 rounded focus:outline-none"
                        />
                      </td>
                      <td className="py-2 px-2.5 text-right whitespace-nowrap">
                        <input
                          type="number"
                          aria-label={`Height for ${door.doorNumber}`}
                          min={1500}
                          max={3600}
                          step={10}
                          value={door.height}
                          onChange={(e) =>
                            onUpdateDoor(door.id, {
                              height: Math.max(1500, parseInt(e.target.value, 10) || 2100),
                            })
                          }
                          className="w-16 px-1.5 py-1 text-xs text-right font-mono tabular-nums text-slate-700 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-blue-600 rounded focus:outline-none"
                        />
                      </td>
                      <td className="py-2 px-2.5 whitespace-nowrap">
                        <select
                          aria-label={`Construction material for ${door.doorNumber}`}
                          value={door.doorMaterial}
                          onChange={(e) =>
                            onUpdateDoor(door.id, {
                              doorMaterial: e.target.value as DoorMaterial,
                            })
                          }
                          className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
                        >
                          {getAllowedMaterialsForDoorType(door.doorType).map((mat) => (
                            <option key={mat} value={mat}>
                              {mat}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-2.5 whitespace-nowrap">
                        <select
                          aria-label={`Hardware finish for ${door.doorNumber}`}
                          value={door.finish}
                          onChange={(e) =>
                            onUpdateDoor(door.id, {
                              finish: e.target.value as HardwareFinish,
                            })
                          }
                          className="px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
                        >
                          {HARDWARE_FINISHES.map((fin) => (
                            <option key={fin.value} value={fin.value}>
                              {fin.shortCode}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-2.5 whitespace-nowrap">
                        <div className="flex flex-col">
                          <select
                            aria-label={`Ironmongery set for ${door.doorNumber}`}
                            value={door.ironmongerySetId}
                            onChange={(e) => onUpdateDoorSet(door.id, e.target.value)}
                            className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600 max-w-[180px]"
                          >
                            <option value="">Unassigned</option>
                            {sets.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.code} — {s.name}
                              </option>
                            ))}
                          </select>
                          <span className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[180px]">
                            {isCustom
                              ? `Modified (${itemPreview})`
                              : assignedSet
                              ? itemPreview || 'Empty set'
                              : 'No hardware'}
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono tabular-nums font-medium text-slate-800 whitespace-nowrap">
                        {unitSum}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenDoorInConfigurator(door.id)}
                            title="Open in Configurator to drag & drop hardware"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                          >
                            <SlidersHorizontal className="w-3 h-3" />
                            <span>Configure</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateDoor(door.id)}
                            title="Duplicate door"
                            className="p-1.5 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100 transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteDoor(door.id)}
                            title="Delete door"
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
