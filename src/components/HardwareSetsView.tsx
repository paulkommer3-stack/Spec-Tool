import React, { useMemo, useState } from 'react';
import { Eye, Minus, Plus, Trash2 } from 'lucide-react';
import {
  DoorSpec,
  HardwareCatalogItem,
  HardwarePlacement,
  IronmongerySet,
} from '../types/spec';
import { computeBillOfQuantities, getCatalogItem } from '../utils/scheduleHelpers';
import { ProductTypeImage } from './ProductTypeImage';
import { SetVisualizerModal } from './SetVisualizerModal';

interface HardwareSetsViewProps {
  doors: DoorSpec[];
  sets: IronmongerySet[];
  catalog: HardwareCatalogItem[];
  onCreateSet: (code: string, name: string, description: string) => void;
  onUpdateSet: (setId: string, patch: Partial<IronmongerySet>) => void;
  onDeleteSet: (setId: string) => void;
  onSavePlacementToProduct: (
    catalogId: string,
    placement: HardwarePlacement
  ) => void;
  onEditProduct: (item: HardwareCatalogItem) => void;
  onOpenDoorInConfigurator?: (doorId: string) => void;
}

export const HardwareSetsView: React.FC<HardwareSetsViewProps> = ({
  doors,
  sets,
  catalog,
  onCreateSet,
  onUpdateSet,
  onDeleteSet,
  onSavePlacementToProduct,
  onEditProduct,
  onOpenDoorInConfigurator,
}) => {
  const [subView, setSubView] = useState<'sets' | 'boq'>('sets');
  const [selectedSetId, setSelectedSetId] = useState<string>(sets[0]?.id || '');
  const [visualizingSetId, setVisualizingSetId] = useState<string | null>(null);
  const [addCatalogId, setAddCatalogId] = useState<string>(catalog[0]?.id || '');
  const [newSetModal, setNewSetModal] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const activeSet = useMemo(
    () => sets.find((s) => s.id === selectedSetId) || sets[0] || null,
    [sets, selectedSetId]
  );

  const boqRows = useMemo(
    () => computeBillOfQuantities(doors, sets, catalog),
    [doors, sets, catalog]
  );

  const handleAddItemToSet = () => {
    if (!activeSet) return;
    const cat = getCatalogItem(addCatalogId, catalog);
    if (!cat) return;

    const exists = activeSet.items.find((i) => i.catalogId === addCatalogId);
    const nextItems = exists
      ? activeSet.items.map((i) =>
          i.catalogId === addCatalogId
            ? { ...i, quantity: i.quantity + 1 }
            : i
        )
      : [...activeSet.items, { catalogId: cat.id, quantity: cat.defaultQty }];

    onUpdateSet(activeSet.id, { items: nextItems });
  };

  const handleQtyChange = (catalogId: string, delta: number) => {
    if (!activeSet) return;
    const nextItems = activeSet.items
      .map((i) =>
        i.catalogId === catalogId ? { ...i, quantity: i.quantity + delta } : i
      )
      .filter((i) => i.quantity > 0);
    onUpdateSet(activeSet.id, { items: nextItems });
  };

  const handleCreateSetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const code = newCode.trim() || `SET-0${sets.length + 1}`;
    onCreateSet(code, newName.trim(), newDesc.trim());
    setNewCode('');
    setNewName('');
    setNewDesc('');
    setNewSetModal(false);
  };

  return (
    <div className="space-y-5">
      {/* Header & Segmented View Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Ironmongery Sets & Bill of Quantities
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Standardize reusable hardware packages across door types and verify total procurement quantities.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setSubView('sets')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                subView === 'sets'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ironmongery Sets ({sets.length})
            </button>
            <button
              type="button"
              onClick={() => setSubView('boq')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                subView === 'boq'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bill of Quantities ({boqRows.length})
            </button>
          </div>

          {subView === 'sets' && (
            <button
              type="button"
              onClick={() => setNewSetModal((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Set</span>
            </button>
          )}
        </div>
      </div>

      {newSetModal && (
        <form
          onSubmit={handleCreateSetSubmit}
          className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Set Code
            </label>
            <input
              type="text"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder={`SET-0${sets.length + 1}`}
              className="w-full px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Set Title *
            </label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. FD60 Stairwell Door"
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Specification Summary
            </label>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Brief performance description..."
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              Create Set
            </button>
            <button
              type="button"
              onClick={() => setNewSetModal(false)}
              className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {subView === 'sets' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Set List */}
          <div className="lg:col-span-4 space-y-2">
            {sets.map((set) => {
              const assignedDoors = doors.filter((d) => d.ironmongerySetId === set.id);
              const isActive = activeSet?.id === set.id;
              return (
                <button
                  key={set.id}
                  type="button"
                  onClick={() => setSelectedSetId(set.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                    isActive
                      ? 'bg-white border-blue-600 ring-1 ring-blue-600/20'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-blue-700">
                      {set.code}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-slate-500">
                      {assignedDoors.length} door{assignedDoors.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mt-1">
                    {set.name}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {set.description || 'No description'}
                  </div>
                  {set.items.length > 0 && (
                    <div className="flex items-center gap-1.5 mt-2.5 overflow-hidden">
                      {set.items.slice(0, 5).map((item) => {
                        const cat = getCatalogItem(item.catalogId, catalog);
                        if (!cat) return null;
                        return (
                          <ProductTypeImage
                            key={cat.id}
                            visualType={cat.visualType}
                            customImageUrl={cat.customImageUrl}
                            label={cat.name}
                            size="sm"
                            className="w-8 h-8 rounded-md"
                          />
                        );
                      })}
                      {set.items.length > 5 && (
                        <span className="text-[11px] font-mono text-slate-500 pl-1">
                          +{set.items.length - 5}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="text-[11px] text-slate-400 mt-2 font-mono tabular-nums">
                    {set.items.length} component types ·{' '}
                    {set.items.reduce((s, i) => s + i.quantity, 0)} total units/door
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Set Detail Editor */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
            {activeSet ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
                  <div className="flex-1 min-w-[240px] space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Set Code
                        </label>
                        <input
                          type="text"
                          value={activeSet.code}
                          onChange={(e) =>
                            onUpdateSet(activeSet.id, { code: e.target.value })
                          }
                          className="w-full px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Set Title
                        </label>
                        <input
                          type="text"
                          value={activeSet.name}
                          onChange={(e) =>
                            onUpdateSet(activeSet.id, { name: e.target.value })
                          }
                          className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Description
                      </label>
                      <input
                        type="text"
                        value={activeSet.description}
                        onChange={(e) =>
                          onUpdateSet(activeSet.id, { description: e.target.value })
                        }
                        className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setVisualizingSetId(activeSet.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Visualize Door</span>
                    </button>
                    {sets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteSet(activeSet.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Set</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Add Component to Set */}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Select catalog component to add"
                    value={addCatalogId}
                    onChange={(e) => setAddCatalogId(e.target.value)}
                    className="flex-1 min-w-[220px] px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                  >
                    {catalog.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.code} — {cat.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddItemToSet}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Component</span>
                  </button>
                </div>

                {/* Set Items Table */}
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                        <th className="py-2 px-3 w-14">Image</th>
                        <th className="py-2 px-3">Code</th>
                        <th className="py-2 px-3">Component</th>
                        <th className="py-2 px-3 text-center">Qty / Door</th>
                        <th className="py-2 px-3 text-right">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeSet.items.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="py-8 text-center text-slate-500"
                          >
                            No components assigned to this set yet.
                          </td>
                        </tr>
                      ) : (
                        activeSet.items.map((item) => {
                          const cat = getCatalogItem(item.catalogId, catalog);
                          if (!cat) return null;
                          return (
                            <tr key={cat.id} className="hover:bg-slate-50/60">
                              <td className="py-2 px-3">
                                <ProductTypeImage
                                  visualType={cat.visualType}
                                  customImageUrl={cat.customImageUrl}
                                  label={cat.name}
                                  size="sm"
                                />
                              </td>
                              <td className="py-2.5 px-3 font-mono font-semibold text-slate-800">
                                {cat.code}
                              </td>
                              <td className="py-2.5 px-3 text-slate-900 font-medium">
                                {cat.name}
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleQtyChange(cat.id, -1)}
                                    className="w-6 h-6 inline-flex items-center justify-center rounded border border-slate-200 hover:bg-slate-100"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="w-7 text-center font-mono tabular-nums font-semibold">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleQtyChange(cat.id, 1)}
                                    className="w-6 h-6 inline-flex items-center justify-center rounded border border-slate-200 hover:bg-slate-100"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateSet(activeSet.id, {
                                      items: activeSet.items.filter(
                                        (i) => i.catalogId !== cat.id
                                      ),
                                    })
                                  }
                                  className="p-1 text-slate-400 hover:text-red-600 rounded"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Assigned Doors List */}
                <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
                  <span className="font-medium text-slate-800">Assigned Doors: </span>
                  {doors.filter((d) => d.ironmongerySetId === activeSet.id).length ===
                  0
                    ? 'None currently assigned'
                    : doors
                        .filter((d) => d.ironmongerySetId === activeSet.id)
                        .map((d) => `${d.doorNumber} (${d.location})`)
                        .join(' · ')}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        /* Consolidated Bill of Quantities View */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 px-4 w-16">Image</th>
                  <th className="py-2.5 px-4">Item Code</th>
                  <th className="py-2.5 px-4">Component Description</th>
                  <th className="py-2.5 px-4">Finish</th>
                  <th className="py-2.5 px-4 text-right">Door Count</th>
                  <th className="py-2.5 px-4 text-right">Total Qty</th>
                  <th className="py-2.5 px-4 text-center">Unit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {boqRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      No hardware quantities calculated yet. Assign hardware sets to doors to populate the BOQ.
                    </td>
                  </tr>
                ) : (
                  boqRows.map((row) => {
                    const cat = getCatalogItem(row.catalogId, catalog);
                    return (
                      <tr
                        key={`${row.catalogId}-${row.finishCode}`}
                        className="hover:bg-slate-50/70"
                      >
                        <td className="py-2 px-4">
                          {cat && (
                            <ProductTypeImage
                              visualType={cat.visualType}
                              customImageUrl={cat.customImageUrl}
                              label={row.name}
                              size="sm"
                            />
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">
                          {row.code}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-900">
                          {row.name}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">{row.finish}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                          {row.doorCount}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-blue-700">
                          {row.totalQuantity}
                        </td>
                        <td className="py-2.5 px-4 text-center font-mono text-slate-500">
                          {row.unit}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {visualizingSetId &&
        (() => {
          const targetSet = sets.find((s) => s.id === visualizingSetId);
          if (!targetSet) return null;
          return (
            <SetVisualizerModal
              set={targetSet}
              doors={doors}
              catalog={catalog}
              onClose={() => setVisualizingSetId(null)}
              onUpdateSet={onUpdateSet}
              onSavePlacementToProduct={onSavePlacementToProduct}
              onEditProduct={onEditProduct}
              onOpenDoorInConfigurator={onOpenDoorInConfigurator}
            />
          );
        })()}
    </div>
  );
};
