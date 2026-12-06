import React, { useMemo, useState } from 'react';
import { Check, GripVertical, Pencil, Plus, Search } from 'lucide-react';
import { HARDWARE_CATEGORIES } from '../data/catalog';
import { HardwareCatalogItem, HardwareCategory, HardwareSetItem } from '../types/spec';
import { ProductTypeImage } from './ProductTypeImage';

interface HardwareCatalogPanelProps {
  catalog: HardwareCatalogItem[];
  mountedItems: HardwareSetItem[];
  onDragStartItem: (item: HardwareCatalogItem | null) => void;
  onAddItem: (catalogId: string) => void;
  onOpenCreateProduct: () => void;
  onEditProduct: (item: HardwareCatalogItem) => void;
}

export const HardwareCatalogPanel: React.FC<HardwareCatalogPanelProps> = ({
  catalog,
  mountedItems,
  onDragStartItem,
  onAddItem,
  onOpenCreateProduct,
  onEditProduct,
}) => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<HardwareCategory | 'all'>('all');

  const mountedIds = useMemo(
    () => new Set(mountedItems.map((i) => i.catalogId)),
    [mountedItems]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((item) => {
      const matchesCat = activeCategory === 'all' || item.category === activeCategory;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [catalog, search, activeCategory]);

  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900">Hardware Catalog</h2>
            <span className="text-xs font-mono tabular-nums text-slate-400">
              {filtered.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenCreateProduct}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-3 h-3" />
            <span>New</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative mb-2.5">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search code, lever, closer..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        {/* Category Filter Select */}
        <select
          aria-label="Filter hardware category"
          value={activeCategory}
          onChange={(e) => setActiveCategory(e.target.value as HardwareCategory | 'all')}
          className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
        >
          <option value="all">All Hardware Categories</option>
          {HARDWARE_CATEGORIES.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.label}
            </option>
          ))}
        </select>
      </div>

      {/* Draggable Hardware List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        <p className="text-[11px] text-slate-500 px-1 pb-1">
          Drag components onto the door drawing or click Add.
        </p>

        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            No matching hardware items found.
          </div>
        ) : (
          filtered.map((item) => {
            const isMounted = mountedIds.has(item.id);
            return (
              <div
                key={item.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', item.id);
                  e.dataTransfer.effectAllowed = 'copy';
                  onDragStartItem(item);
                }}
                onDragEnd={() => {
                  window.setTimeout(() => onDragStartItem(null), 50);
                }}
                className={`group flex items-start gap-2.5 p-2.5 rounded-lg border transition-colors cursor-grab active:cursor-grabbing select-none ${
                  isMounted
                    ? 'bg-blue-50/40 border-blue-200'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                }`}
              >
                <GripVertical className="w-4 h-4 text-slate-300 group-hover:text-slate-500 mt-1 shrink-0 pointer-events-none" />

                <div className="pointer-events-none shrink-0">
                  <ProductTypeImage
                    visualType={item.visualType}
                    customImageUrl={item.customImageUrl}
                    label={item.name}
                    size="sm"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-700">
                      {item.code}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                      Def: {item.defaultQty} {item.unit}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-slate-900 leading-snug mt-0.5">
                    {item.name}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 truncate">
                    {item.placement
                      ? `Pos: ${item.placement.anchorX}%, ${item.placement.anchorY}%`
                      : `Zone: ${item.mountZone}`}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onAddItem(item.id)}
                    title={isMounted ? 'Increment quantity on door' : 'Add to door'}
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-colors ${
                      isMounted
                        ? 'bg-blue-700 text-white hover:bg-blue-800'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {isMounted ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>+1</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3 h-3" />
                        <span>Add</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditProduct(item)}
                    title="Edit product & placement"
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-slate-400 hover:text-blue-700 rounded transition-opacity"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
