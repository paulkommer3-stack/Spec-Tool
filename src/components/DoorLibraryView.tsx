import React, { useMemo, useState } from 'react';
import {
  DOOR_MATERIAL_META,
  DOOR_MATERIALS,
  DOOR_TYPES,
} from '../data/catalog';
import { DoorMaterial, DoorType } from '../types/spec';
import { DoorElevationPreview } from './DoorElevationPreview';

export const DoorLibraryView: React.FC = () => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'Swing' | 'Sliding'>('all');
  const [typeFilter, setTypeFilter] = useState<DoorType | 'all'>('all');
  const [materialFilter, setMaterialFilter] = useState<DoorMaterial | 'all'>('all');

  const typesInCategory = useMemo(
    () =>
      categoryFilter === 'all'
        ? DOOR_TYPES
        : DOOR_TYPES.filter((t) => t.category === categoryFilter),
    [categoryFilter]
  );

  const visibleTypes = useMemo(() => {
    if (typeFilter === 'all') return typesInCategory;
    const match = typesInCategory.filter((t) => t.value === typeFilter);
    return match.length > 0 ? match : typesInCategory;
  }, [typesInCategory, typeFilter]);

  const visibleMaterials = useMemo(
    () =>
      materialFilter === 'all'
        ? DOOR_MATERIALS
        : DOOR_MATERIALS.filter((m) => m === materialFilter),
    [materialFilter]
  );

  const templateEntries = useMemo(() => {
    const list: {
      typeMeta: (typeof DOOR_TYPES)[number];
      material: DoorMaterial;
      materialMeta: (typeof DOOR_MATERIAL_META)[DoorMaterial];
    }[] = [];

    for (const typeMeta of visibleTypes) {
      for (const material of visibleMaterials) {
        if (
          typeMeta.allowedMaterials &&
          !typeMeta.allowedMaterials.includes(material)
        ) {
          continue;
        }
        list.push({
          typeMeta,
          material,
          materialMeta: DOOR_MATERIAL_META[material],
        });
      }
    }
    return list;
  }, [visibleTypes, visibleMaterials]);

  const handleCategoryChange = (nextCat: 'all' | 'Swing' | 'Sliding') => {
    setCategoryFilter(nextCat);
    if (typeFilter !== 'all') {
      const stillValid = DOOR_TYPES.some(
        (t) => t.value === typeFilter && (nextCat === 'all' || t.category === nextCat)
      );
      if (!stillValid) setTypeFilter('all');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200">
        <div className="text-xs text-slate-500">
          <span>5 Swing Doors · 3 Sliding Doors</span>
          <span className="mx-1.5 text-slate-300">·</span>
          <span>6 Construction Materials</span>
          <span className="mx-1.5 text-slate-300">·</span>
          <span>{templateEntries.length} Door Templates</span>
        </div>
        <h1 className="text-xl font-semibold text-slate-900 mt-1">
          Door Type Library
        </h1>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 w-36 shrink-0">
            Door Category
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All Doors (${DOOR_TYPES.length})` },
                {
                  id: 'Swing',
                  label: `Swing Doors (${DOOR_TYPES.filter((t) => t.category === 'Swing').length})`,
                },
                {
                  id: 'Sliding',
                  label: `Sliding Doors (${DOOR_TYPES.filter((t) => t.category === 'Sliding').length})`,
                },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  categoryFilter === cat.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
          <span className="text-xs font-medium text-slate-500 w-36 shrink-0">
            Door Type
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                typeFilter === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              All ({typesInCategory.length})
            </button>
            {typesInCategory.map((dt) => (
              <button
                key={dt.value}
                type="button"
                onClick={() => setTypeFilter(dt.value)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  typeFilter === dt.value
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {dt.value}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
          <span className="text-xs font-medium text-slate-500 w-36 shrink-0">
            Construction Material
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMaterialFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                materialFilter === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              All Materials (6)
            </button>
            {DOOR_MATERIALS.map((mat) => (
              <button
                key={mat}
                type="button"
                onClick={() => setMaterialFilter(mat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  materialFilter === mat
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {mat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Visual Door Template Grid (Reference Only) */}
      {templateEntries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl py-12 px-6 text-center text-xs text-slate-500">
          No door templates match this type and material combination (sliding doors apply to Alu and glass, Frameless Glass, and Timber).
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {templateEntries.map(({ typeMeta, material, materialMeta }) => (
            <div
              key={`${typeMeta.value}__${material}`}
              className="flex flex-col bg-white rounded-xl border border-slate-200 overflow-hidden"
            >
              {/* Architectural CAD Preview Canvas */}
              <div className="relative h-48 cad-grid-bg border-b border-slate-100 p-2 flex items-center justify-center">
                <DoorElevationPreview
                  doorType={typeMeta.value}
                  doorMaterial={material}
                />
                <span className="absolute top-2.5 left-2.5 font-mono text-[10px] font-semibold text-slate-600 bg-white/90 border border-slate-200 px-1.5 py-0.5 rounded">
                  {typeMeta.shortCode} · {materialMeta.code}
                </span>
              </div>

              {/* Metadata */}
              <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {typeMeta.value}
                  </div>
                  <div className="text-xs font-medium text-blue-700 mt-0.5">
                    {material}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                    {materialMeta.summary}
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-100 text-[11px] font-mono tabular-nums text-slate-500 flex items-center justify-between gap-2">
                  <span>{typeMeta.defaultWidth} × {typeMeta.defaultHeight} mm</span>
                  <span className="text-slate-400">{typeMeta.category}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
