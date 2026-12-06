import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { HARDWARE_CATEGORIES } from '../data/catalog';
import { HardwareCatalogItem, HardwareCategory } from '../types/spec';
import { ProductTypeImage } from './ProductTypeImage';

const CATEGORY_LABEL_MAP: Record<HardwareCategory, string> = HARDWARE_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item.label;
    return acc;
  },
  {} as Record<HardwareCategory, string>
);

interface HardwareLibraryViewProps {
  catalog: HardwareCatalogItem[];
  onOpenCreateProduct: () => void;
  onEditProduct: (item: HardwareCatalogItem) => void;
  onDeleteProduct: (catalogId: string) => void;
}

export const HardwareLibraryView: React.FC<HardwareLibraryViewProps> = ({
  catalog,
  onOpenCreateProduct,
  onEditProduct,
  onDeleteProduct,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<HardwareCategory | 'all'>('all');
  const [search, setSearch] = useState('');

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((item) => {
      const matchesCat = categoryFilter === 'all' || item.category === categoryFilter;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [catalog, categoryFilter, search]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="text-xs text-slate-500">
            <span>{HARDWARE_CATEGORIES.length} Hardware Categories</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span>{filteredTemplates.length} Products Shown</span>
          </div>
          <h1 className="text-xl font-semibold text-slate-900 mt-1">
            Hardware Type Library
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lever, pull handle, hinge..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <button
            type="button"
            onClick={onOpenCreateProduct}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Product</span>
          </button>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 w-32 shrink-0">
            Hardware Category
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                categoryFilter === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              All Types ({catalog.length})
            </button>
            {HARDWARE_CATEGORIES.map((cat) => {
              const count = catalog.filter((i) => i.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    categoryFilter === cat.id
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat.label} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Hardware Template Grid */}
      {filteredTemplates.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl py-14 px-6 text-center text-xs text-slate-500">
          No hardware products match your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredTemplates.map((item) => (
            <div
              key={item.id}
              className="flex flex-col bg-white rounded-xl border border-slate-200 overflow-hidden group"
            >
              {/* Placeholder Template Image Stage */}
              <div className="relative h-40 cad-grid-bg border-b border-slate-100 p-4 flex items-center justify-center">
                <ProductTypeImage
                  visualType={item.visualType}
                  customImageUrl={item.customImageUrl}
                  label={item.name}
                  size="xl"
                  className="bg-white shadow-xs"
                />
                <span className="absolute top-2.5 left-2.5 font-mono text-[10px] font-semibold text-slate-600 bg-white/90 border border-slate-200 px-1.5 py-0.5 rounded">
                  {item.code}
                </span>

                <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEditProduct(item)}
                    title="Edit product & visualizer placement"
                    className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium text-slate-700 bg-white/95 border border-slate-200 rounded hover:border-blue-500 hover:text-blue-700 transition-colors"
                  >
                    <Pencil className="w-2.5 h-2.5" />
                    <span>Edit</span>
                  </button>
                  {item.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteProduct(item.id)}
                      title="Delete custom product"
                      className="p-1 text-slate-500 bg-white/95 border border-slate-200 rounded hover:text-red-600 hover:border-red-300 transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Template Specification Info */}
              <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-slate-900">
                      {item.name}
                    </div>
                    {item.isCustom && (
                      <span className="text-[10px] font-medium text-blue-700 shrink-0">
                        Custom
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-medium text-blue-700 mt-0.5">
                    {CATEGORY_LABEL_MAP[item.category]}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 text-[11px] font-mono text-slate-500 flex items-center justify-between gap-2">
                  <span className="truncate">
                    {item.placement
                      ? `Pos: ${item.placement.anchorX}%, ${item.placement.anchorY}%`
                      : `Auto: ${item.mountZone}`}
                  </span>
                  <span className="shrink-0">Unit: {item.unit}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
