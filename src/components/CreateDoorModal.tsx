import React, { useState } from 'react';
import { X } from 'lucide-react';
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
  HardwareFinish,
  IronmongerySet,
} from '../types/spec';
import {
  createNewDoor,
  getAllowedMaterialsForDoorType,
  getDoorTypeMeta,
  isDoubleLeafType,
  isSlidingType,
} from '../utils/scheduleHelpers';
import { DoorElevationPreview } from './DoorElevationPreview';

interface CreateDoorModalProps {
  doors: DoorSpec[];
  sets: IronmongerySet[];
  onClose: () => void;
  onCreate: (door: DoorSpec, openInConfigurator: boolean) => void;
}

export const CreateDoorModal: React.FC<CreateDoorModalProps> = ({
  doors,
  sets,
  onClose,
  onCreate,
}) => {
  const [draft, setDraft] = useState<DoorSpec>(() => createNewDoor(doors, sets));

  const handleSubmit = (e: React.FormEvent, openInConfigurator: boolean) => {
    e.preventDefault();
    if (!draft.doorNumber.trim()) return;
    onCreate(
      {
        ...draft,
        doorNumber: draft.doorNumber.trim(),
        typeMark: draft.typeMark.trim() || 'TM-STD',
        location: draft.location.trim() || 'Unspecified Location',
        level: draft.level.trim() || 'Ground',
      },
      openInConfigurator
    );
  };

  const handleDoorTypeChange = (nextType: DoorType) => {
    const meta = getDoorTypeMeta(nextType);
    const nextIsDouble = isDoubleLeafType(nextType);
    const nextIsSliding = isSlidingType(nextType);
    const allowedMats = getAllowedMaterialsForDoorType(nextType);
    setDraft((prev) => ({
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

  const allowedMaterials = getAllowedMaterialsForDoorType(draft.doorType);
  const swingDoorTypes = DOOR_TYPES.filter((t) => t.category === 'Swing');
  const slidingDoorTypes = DOOR_TYPES.filter((t) => t.category === 'Sliding');
  const handingOptions = isDoubleLeafType(draft.doorType)
    ? DOOR_HANDINGS.filter((h) => h.value === 'Double')
    : isSlidingType(draft.doorType)
    ? DOOR_HANDINGS.filter((h) => h.value === 'LH' || h.value === 'RH')
    : DOOR_HANDINGS.filter((h) => h.value !== 'Double');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-door-title"
        className="w-full max-w-3xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2
              id="create-door-title"
              className="text-base font-semibold text-slate-900"
            >
              Add New Door Specification
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select door type, construction material, dimensions, and assigned ironmongery set.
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

        <form onSubmit={(e) => handleSubmit(e, true)} className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            {/* Live Visual Preview */}
            <div className="md:col-span-4 rounded-xl border border-slate-200 cad-grid-bg p-3 flex flex-col items-center">
              <div className="w-full h-44">
                <DoorElevationPreview
                  doorType={draft.doorType}
                  doorMaterial={draft.doorMaterial}
                />
              </div>
              <div className="mt-2 text-center">
                <div className="text-xs font-semibold text-slate-900">
                  {draft.doorType}
                </div>
                <div className="text-[11px] text-blue-700 font-medium">
                  {draft.doorMaterial}
                </div>
              </div>
            </div>

            {/* Door Fields */}
            <div className="md:col-span-8 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Door Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.doorNumber}
                    onChange={(e) =>
                      setDraft({ ...draft, doorNumber: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Type Mark *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.typeMark}
                    onChange={(e) =>
                      setDraft({ ...draft, typeMark: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Level
                  </label>
                  <input
                    type="text"
                    value={draft.level}
                    onChange={(e) => setDraft({ ...draft, level: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Location / Room Name
                </label>
                <input
                  type="text"
                  value={draft.location}
                  onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Door Type
                  </label>
                  <select
                    value={draft.doorType}
                    onChange={(e) =>
                      handleDoorTypeChange(e.target.value as DoorType)
                    }
                    className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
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
                    value={draft.doorMaterial}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        doorMaterial: e.target.value as DoorMaterial,
                      })
                    }
                    className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  >
                    {allowedMaterials.map((mat) => (
                      <option key={mat} value={mat}>
                        {mat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {isSlidingType(draft.doorType) ? 'Slide Direction' : 'Handing'}
                  </label>
                  <select
                    value={draft.handing}
                    onChange={(e) =>
                      setDraft({ ...draft, handing: e.target.value as DoorHanding })
                    }
                    className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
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
                    min={400}
                    max={3000}
                    step={10}
                    value={draft.width}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        width: parseInt(e.target.value, 10) || 926,
                      })
                    }
                    className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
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
                    value={draft.height}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        height: parseInt(e.target.value, 10) || 2100,
                      })
                    }
                    className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Hardware Finish
                  </label>
                  <select
                    value={draft.finish}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        finish: e.target.value as HardwareFinish,
                      })
                    }
                    className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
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
                    value={draft.ironmongerySetId}
                    onChange={(e) =>
                      setDraft({ ...draft, ironmongerySetId: e.target.value })
                    }
                    className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  >
                    <option value="">— Unassigned —</option>
                    {sets.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} — {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={draft.notes || ''}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  placeholder="Acoustic seal requirement, fire certificate, access control..."
                  className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={(e) => handleSubmit(e, false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Add to Schedule
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
            >
              Create & Configure Hardware
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
