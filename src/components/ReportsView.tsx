import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  Download,
  FileSpreadsheet,
  FileText,
  GitCompare,
  Layers,
  ListChecks,
  PackageCheck,
  Search,
  Trash2,
} from 'lucide-react';
import {
  DoorSpec,
  HardwareCatalogItem,
  IronmongerySet,
  ProjectInfo,
  ReportSectionId,
  RevisionSnapshot,
} from '../types/spec';
import {
  computeConsolidatedBom,
  getCatalogItem,
  getFinishMeta,
  getIronmongerySet,
  resolveDoorItems,
} from '../utils/scheduleHelpers';
import {
  getRepresentativeDoorForSet,
  renderDoorElevationDataUrl,
} from '../utils/doorElevationRenderer';
import { compareRevisions, RevisionStateInput } from '../utils/revisionDiff';
import { ExportReportOptions } from '../utils/exporters';
import { ProductTypeImage } from './ProductTypeImage';

interface ReportsViewProps {
  project: ProjectInfo;
  doors: DoorSpec[];
  sets: IronmongerySet[];
  catalog: HardwareCatalogItem[];
  revisions: RevisionSnapshot[];
  onSaveRevision: (revisionCode: string, label: string) => void;
  onDeleteRevision: (revisionId: string) => void;
  onExportPdf: (options?: ExportReportOptions) => void;
  onExportExcel: (options?: ExportReportOptions) => void;
  onOpenExportModal: () => void;
}

const REPORT_CARDS: {
  id: ReportSectionId;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'door-index',
    title: 'Door Index',
    subtitle: 'Full door schedule summary & hardware unit counts',
    icon: ListChecks,
  },
  {
    id: 'sets-visualized',
    title: 'Hardware Set + Visualized Door',
    subtitle: 'Each ironmongery set paired with its mounted door elevation',
    icon: Layers,
  },
  {
    id: 'consolidated-bom',
    title: 'Consolidated Bill of Materials',
    subtitle: 'Duplicate products merged across all sets and finishes',
    icon: PackageCheck,
  },
  {
    id: 'revision-comparison',
    title: 'Revision Comparison',
    subtitle: 'All schedule changes, hardware additions & quantity returns',
    icon: GitCompare,
  },
];

const CURRENT_WORKING_ID = '__current__';

export const ReportsView: React.FC<ReportsViewProps> = ({
  project,
  doors,
  sets,
  catalog,
  revisions,
  onSaveRevision,
  onDeleteRevision,
  onExportPdf,
  onExportExcel,
  onOpenExportModal,
}) => {
  const [selectedReport, setSelectedReport] =
    useState<ReportSectionId>('door-index');
  const [searchQuery, setSearchQuery] = useState('');

  // Revision snapshot & comparison state
  const [fromRevId, setFromRevId] = useState<string>(
    revisions[0]?.id || ''
  );
  const [toRevId, setToRevId] = useState<string>(CURRENT_WORKING_ID);
  const [changeFilter, setChangeFilter] = useState<
    'all' | 'added' | 'removed' | 'modified'
  >('all');

  const [newRevCode, setNewRevCode] = useState(() => {
    const nextLetter = String.fromCharCode(65 + Math.min(25, revisions.length));
    return `Rev ${nextLetter}`;
  });
  const [newRevLabel, setNewRevLabel] = useState('');

  const effectiveFromId =
    revisions.find((r) => r.id === fromRevId)?.id || revisions[0]?.id || '';

  const consolidatedBom = useMemo(
    () => computeConsolidatedBom(doors, sets, catalog),
    [doors, sets, catalog]
  );

  // Pre-render set elevation data URLs cleanly
  const setVisualPreviews = useMemo(() => {
    if (selectedReport !== 'sets-visualized') return new Map<string, string>();
    const map = new Map<string, string>();
    for (const set of sets) {
      const repDoor = getRepresentativeDoorForSet(
        set.id,
        set.code,
        set.name,
        set.items,
        doors,
        catalog
      );
      map.set(set.id, renderDoorElevationDataUrl(repDoor, set.items, catalog));
    }
    return map;
  }, [selectedReport, sets, doors, catalog]);

  const revisionComparisonData = useMemo(() => {
    const fromRev = revisions.find((r) => r.id === effectiveFromId);
    const toRev =
      toRevId === CURRENT_WORKING_ID
        ? null
        : revisions.find((r) => r.id === toRevId) || null;

    const currentState: RevisionStateInput = {
      project,
      doors,
      sets,
      catalog,
    };

    const fromState: RevisionStateInput = fromRev
      ? {
          project: fromRev.project,
          doors: fromRev.doors,
          sets: fromRev.sets,
          catalog: fromRev.catalog,
        }
      : currentState;

    const toState: RevisionStateInput = toRev
      ? {
          project: toRev.project,
          doors: toRev.doors,
          sets: toRev.sets,
          catalog: toRev.catalog,
        }
      : currentState;

    const fromLabel = fromRev
      ? `${fromRev.revisionCode}${fromRev.label ? ` (${fromRev.label})` : ''}`
      : 'Initial Baseline';
    const toLabel = toRev
      ? `${toRev.revisionCode}${toRev.label ? ` (${toRev.label})` : ''}`
      : 'Current Working Schedule';

    const diff = compareRevisions(fromState, toState);
    return { fromLabel, toLabel, diff };
  }, [revisions, effectiveFromId, toRevId, project, doors, sets, catalog]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredDoors = useMemo(() => {
    if (!normalizedQuery) return doors;
    return doors.filter((d) => {
      const set = getIronmongerySet(d.ironmongerySetId, sets);
      return (
        d.doorNumber.toLowerCase().includes(normalizedQuery) ||
        d.typeMark.toLowerCase().includes(normalizedQuery) ||
        d.location.toLowerCase().includes(normalizedQuery) ||
        d.level.toLowerCase().includes(normalizedQuery) ||
        d.doorMaterial.toLowerCase().includes(normalizedQuery) ||
        d.doorType.toLowerCase().includes(normalizedQuery) ||
        (set?.code.toLowerCase().includes(normalizedQuery) ?? false) ||
        (set?.name.toLowerCase().includes(normalizedQuery) ?? false)
      );
    });
  }, [doors, sets, normalizedQuery]);

  const filteredBom = useMemo(() => {
    if (!normalizedQuery) return consolidatedBom;
    return consolidatedBom.filter(
      (row) =>
        row.code.toLowerCase().includes(normalizedQuery) ||
        row.name.toLowerCase().includes(normalizedQuery) ||
        row.setCodesSummary.toLowerCase().includes(normalizedQuery) ||
        row.finishesSummary.toLowerCase().includes(normalizedQuery)
    );
  }, [consolidatedBom, normalizedQuery]);

  const handleSaveSnapshotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = newRevCode.trim() || `Rev ${revisions.length + 1}`;
    onSaveRevision(
      code,
      newRevLabel.trim() || `Saved ${new Date().toLocaleDateString()}`
    );
    const nextLetter = String.fromCharCode(
      65 + Math.min(25, revisions.length + 1)
    );
    setNewRevCode(`Rev ${nextLetter}`);
    setNewRevLabel('');
  };

  const buildExportOptionsForCurrent = (): ExportReportOptions => {
    if (selectedReport === 'revision-comparison') {
      return {
        sections: ['revision-comparison'],
        revisionComparison: revisionComparisonData,
      };
    }
    return {
      sections: [selectedReport],
    };
  };

  const { diff, fromLabel, toLabel } = revisionComparisonData;

  const filteredDoorChanges = useMemo(() => {
    if (changeFilter === 'all') return diff.doorChanges;
    return diff.doorChanges.filter((d) => d.status === changeFilter);
  }, [diff.doorChanges, changeFilter]);

  const filteredSetChanges = useMemo(() => {
    if (changeFilter === 'all') return diff.setChanges;
    return diff.setChanges.filter((s) => s.status === changeFilter);
  }, [diff.setChanges, changeFilter]);

  const filteredBomChanges = useMemo(() => {
    if (changeFilter === 'all') return diff.bomChanges;
    if (changeFilter === 'added')
      return diff.bomChanges.filter((b) => b.status === 'added');
    if (changeFilter === 'removed')
      return diff.bomChanges.filter((b) => b.status === 'removed');
    return diff.bomChanges.filter(
      (b) => b.status === 'increased' || b.status === 'decreased'
    );
  }, [diff.bomChanges, changeFilter]);

  const statusBadgeClass = (status: string) => {
    switch (status) {
      case 'added':
      case 'increased':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'removed':
      case 'decreased':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-amber-50 text-amber-800 border-amber-200';
    }
  };

  return (
    <div className="space-y-5">
      {/* Page Title & Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Schedule Reports & Revision Comparison
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Select any report to inspect live on screen or export directly to PDF and Excel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onExportPdf(buildExportOptionsForCurrent())}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export Report PDF</span>
          </button>
          <button
            type="button"
            onClick={() => onExportExcel(buildExportOptionsForCurrent())}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            <span>Export Report Excel</span>
          </button>
          <button
            type="button"
            onClick={onOpenExportModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Multi-Report Bundle</span>
          </button>
        </div>
      </div>

      {/* Quick Selectable Report Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {REPORT_CARDS.map((card) => {
          const Icon = card.icon;
          const isSelected = selectedReport === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setSelectedReport(card.id)}
              className={`text-left p-4 rounded-xl border transition-all ${
                isSelected
                  ? 'bg-blue-50/50 border-blue-600 ring-1 ring-blue-600 shadow-xs'
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`p-2 rounded-lg ${
                    isSelected
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                {card.id === 'door-index' && (
                  <span className="text-xs font-mono text-slate-500">
                    {doors.length} doors
                  </span>
                )}
                {card.id === 'sets-visualized' && (
                  <span className="text-xs font-mono text-slate-500">
                    {sets.length} sets
                  </span>
                )}
                {card.id === 'consolidated-bom' && (
                  <span className="text-xs font-mono text-slate-500">
                    {consolidatedBom.length} unique
                  </span>
                )}
                {card.id === 'revision-comparison' && (
                  <span className="text-xs font-mono text-slate-500">
                    {revisions.length} saved
                  </span>
                )}
              </div>
              <div className="mt-3 text-sm font-semibold text-slate-900">
                {card.title}
              </div>
              <div className="mt-1 text-xs text-slate-500 leading-relaxed">
                {card.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* ==================== 1. DOOR INDEX ==================== */}
      {selectedReport === 'door-index' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Door Index — {project.projectName || 'Untitled Project'}
              </h2>
              <p className="text-xs text-slate-500">
                {filteredDoors.length} of {doors.length} doors ·{' '}
                {doors.reduce(
                  (sum, d) =>
                    sum +
                    resolveDoorItems(d, sets).reduce(
                      (s, i) => s + i.quantity,
                      0
                    ),
                  0
                )}{' '}
                total hardware units scheduled
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter door, location, material..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                  <th className="py-2.5 px-4">Door No.</th>
                  <th className="py-2.5 px-3">Type Mark</th>
                  <th className="py-2.5 px-3">Level</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3">Door Type / Hand</th>
                  <th className="py-2.5 px-3 text-right">Size (mm)</th>
                  <th className="py-2.5 px-3">Material</th>
                  <th className="py-2.5 px-3">Finish</th>
                  <th className="py-2.5 px-3">Ironmongery Set</th>
                  <th className="py-2.5 px-4 text-right">Units</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredDoors.map((door) => {
                  const setObj = getIronmongerySet(door.ironmongerySetId, sets);
                  const items = resolveDoorItems(door, sets);
                  const totalUnits = items.reduce(
                    (s, i) => s + i.quantity,
                    0
                  );
                  const fin = getFinishMeta(door.finish);
                  return (
                    <tr key={door.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">
                        {door.doorNumber}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">
                        {door.typeMark}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {door.level}
                      </td>
                      <td className="py-2.5 px-3 text-slate-900">
                        {door.location}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">
                        {door.doorType} · {door.handing}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                        {door.width}×{door.height}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">
                        {door.doorMaterial}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">
                        {fin.shortCode}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800">
                        {door.customItems?.length ? (
                          <span>
                            {setObj?.code || 'CUSTOM'}* (Door Override)
                          </span>
                        ) : setObj ? (
                          <span>
                            <span className="font-mono font-semibold">
                              {setObj.code}
                            </span>{' '}
                            — {setObj.name}
                          </span>
                        ) : (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900">
                        {totalUnits}
                      </td>
                    </tr>
                  );
                })}
                {filteredDoors.length === 0 && (
                  <tr>
                    <td
                      colSpan={10}
                      className="py-8 text-center text-xs text-slate-500"
                    >
                      No doors match "{searchQuery}".
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== 2. HARDWARE SET + VISUALIZED DOOR ==================== */}
      {selectedReport === 'sets-visualized' && (
        <div className="space-y-6">
          {sets.map((set, setIdx) => {
            const assignedDoors = doors.filter(
              (d) => d.ironmongerySetId === set.id
            );
            const previewImg = setVisualPreviews.get(set.id);
            const totalQtyPerDoor = set.items.reduce(
              (s, i) => s + i.quantity,
              0
            );

            return (
              <div
                key={set.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs"
              >
                <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-blue-700">
                        {set.code}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">
                        {set.name}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {set.description}
                    </p>
                  </div>
                  <div className="text-xs text-slate-600">
                    <span className="font-mono text-slate-500">
                      Page {setIdx + 1} of {sets.length}
                    </span>
                    <span className="mx-2 text-slate-300">·</span>
                    {assignedDoors.length > 0 ? (
                      <span>
                        Assigned doors:{' '}
                        <span className="font-mono font-semibold text-slate-900">
                          {assignedDoors.map((d) => d.doorNumber).join(', ')}
                        </span>
                      </span>
                    ) : (
                      <span className="text-slate-400">
                        No doors currently assigned (standard single timber elevation)
                      </span>
                    )}
                    <span className="mx-2 text-slate-300">·</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {totalQtyPerDoor} units/door
                    </span>
                  </div>
                </div>

                <div className="p-5 flex flex-col gap-5">
                  {/* Rendered Door Elevation Visualizer ABOVE Hardware Set Table */}
                  <div className="flex flex-col items-center justify-center bg-slate-50 border border-slate-200 rounded-xl p-4">
                    {previewImg ? (
                      <img
                        src={previewImg}
                        alt={`${set.code} Visualized Door Elevation`}
                        className="w-full max-w-[760px] h-auto rounded shadow-xs"
                      />
                    ) : (
                      <div className="h-52 flex items-center justify-center text-xs text-slate-400">
                        Elevation preview unavailable
                      </div>
                    )}
                    <div className="mt-2.5 text-xs text-slate-500 text-center">
                      {assignedDoors[0]
                        ? `Representative opening: ${assignedDoors[0].doorNumber} (${assignedDoors[0].location})`
                        : `Representative preview (${getRepresentativeDoorForSet(set.id, set.code, set.name, set.items, doors, catalog).doorType})`}
                    </div>
                  </div>

                  {/* Hardware Component List BELOW Visualizer */}
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                          <th className="py-2 px-3 w-12">Img</th>
                          <th className="py-2 px-3">Code</th>
                          <th className="py-2 px-3">Component Description</th>
                          <th className="py-2 px-3 text-right">Qty / Door</th>
                          <th className="py-2 px-3">Unit</th>
                          <th className="py-2 px-3">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {set.items.map((item) => {
                          const cat = getCatalogItem(item.catalogId, catalog);
                          if (!cat) return null;
                          return (
                            <tr key={item.catalogId}>
                              <td className="py-2 px-3">
                                <ProductTypeImage
                                  visualType={cat.visualType}
                                  customImageUrl={cat.customImageUrl}
                                  label={cat.name}
                                  size="sm"
                                />
                              </td>
                              <td className="py-2 px-3 font-mono font-semibold text-slate-900">
                                {cat.code}
                              </td>
                              <td className="py-2 px-3 text-slate-800">
                                <div className="font-medium">{cat.name}</div>
                                <div className="text-[11px] text-slate-500">
                                  {cat.description}
                                </div>
                              </td>
                              <td className="py-2 px-3 text-right font-mono font-semibold text-slate-900">
                                {item.quantity}
                              </td>
                              <td className="py-2 px-3 text-slate-600">
                                {cat.unit}
                              </td>
                              <td className="py-2 px-3 text-slate-500">
                                {item.notes || '—'}
                              </td>
                            </tr>
                          );
                        })}
                        {set.items.length === 0 && (
                          <tr>
                            <td
                              colSpan={6}
                              className="py-6 text-center text-xs text-slate-400"
                            >
                              No hardware items in this set yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== 3. CONSOLIDATED BILL OF MATERIALS ==================== */}
      {selectedReport === 'consolidated-bom' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Consolidated Bill of Materials (Duplicates Merged)
              </h2>
              <p className="text-xs text-slate-500">
                All duplicate products across sets, doors, and finishes are combined into one procurement line per unique SKU ({consolidatedBom.length} unique items ·{' '}
                {consolidatedBom.reduce((s, r) => s + r.totalQuantity, 0)} total units).
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter SKU, product, finish, set..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                  <th className="py-2.5 px-4 w-14">Image</th>
                  <th className="py-2.5 px-3">Item Code</th>
                  <th className="py-2.5 px-3">Product Description</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Finishes Breakdown</th>
                  <th className="py-2.5 px-3">Sets Included</th>
                  <th className="py-2.5 px-3 text-right">Doors</th>
                  <th className="py-2.5 px-3 text-right">Consolidated Qty</th>
                  <th className="py-2.5 px-4">Unit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredBom.map((row) => {
                  const cat = getCatalogItem(row.catalogId, catalog);
                  return (
                    <tr key={row.catalogId} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4">
                        {cat && (
                          <ProductTypeImage
                            visualType={cat.visualType}
                            customImageUrl={cat.customImageUrl}
                            label={cat.name}
                            size="sm"
                          />
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-900">
                        {row.code}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900">
                        {row.name}
                      </td>
                      <td className="py-2.5 px-3 capitalize text-slate-600">
                        {row.category}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-700">
                        {row.finishesSummary}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">
                        {row.setCodesSummary}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                        {row.doorCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-blue-700 text-sm">
                        {row.totalQuantity}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{row.unit}</td>
                    </tr>
                  );
                })}
                {filteredBom.length === 0 && (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-8 text-center text-xs text-slate-500"
                    >
                      No BOM items match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== 4. REVISION COMPARISON ==================== */}
      {selectedReport === 'revision-comparison' && (
        <div className="space-y-5">
          {/* Revision Controls & Snapshot Saver */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Compare Selectors */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Compare Revisions
                </h2>
                <span className="text-xs text-slate-500">
                  {fromLabel} → {toLabel}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-11 gap-2 items-end">
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Baseline / Previous Revision
                  </label>
                  <select
                    value={effectiveFromId}
                    onChange={(e) => setFromRevId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                  >
                    {revisions.map((rev) => (
                      <option key={rev.id} value={rev.id}>
                        {rev.revisionCode} — {rev.label} ({rev.revisionDate})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-1 flex items-center justify-center pb-2 text-slate-400">
                  <ArrowRight className="w-4 h-4" />
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Revised / Target Schedule
                  </label>
                  <select
                    value={toRevId}
                    onChange={(e) => setToRevId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                  >
                    <option value={CURRENT_WORKING_ID}>
                      Current Working Schedule (Live)
                    </option>
                    {revisions.map((rev) => (
                      <option key={rev.id} value={rev.id}>
                        {rev.revisionCode} — {rev.label} ({rev.revisionDate})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Saved Snapshots Strip */}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium text-slate-500">
                  Saved snapshots:
                </span>
                {revisions.map((rev) => (
                  <div
                    key={rev.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-xs text-slate-700"
                  >
                    <span className="font-mono font-semibold text-slate-900">
                      {rev.revisionCode}
                    </span>
                    <span className="text-slate-500">{rev.label}</span>
                    {revisions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteRevision(rev.id)}
                        title={`Delete ${rev.revisionCode}`}
                        className="text-slate-400 hover:text-rose-600 ml-0.5"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Save Current State as Snapshot */}
            <form
              onSubmit={handleSaveSnapshotSubmit}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Save Revision Snapshot
                </h2>
                <span className="text-[11px] text-slate-500">
                  Freeze current schedule & BOM
                </span>
              </div>
              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-4">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Revision Code
                  </label>
                  <input
                    type="text"
                    value={newRevCode}
                    onChange={(e) => setNewRevCode(e.target.value)}
                    placeholder="Rev B"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 font-mono"
                  />
                </div>
                <div className="col-span-8">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Issue / Note
                  </label>
                  <input
                    type="text"
                    value={newRevLabel}
                    onChange={(e) => setNewRevLabel(e.target.value)}
                    placeholder="e.g. Tender Issue / Client Comments"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>Save Current Schedule as {newRevCode || 'Snapshot'}</span>
              </button>
            </form>
          </div>

          {/* Summary KPI Strip + Change Filter */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6 text-xs">
              <div>
                <div className="text-slate-500">Doors Added</div>
                <div className="text-lg font-mono font-bold text-emerald-700">
                  +{diff.counts.doorsAdded}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Doors Removed</div>
                <div className="text-lg font-mono font-bold text-rose-700">
                  -{diff.counts.doorsRemoved}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Doors Modified</div>
                <div className="text-lg font-mono font-bold text-amber-700">
                  {diff.counts.doorsModified}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Sets Changed</div>
                <div className="text-lg font-mono font-bold text-slate-900">
                  {diff.counts.setsAdded +
                    diff.counts.setsRemoved +
                    diff.counts.setsModified}
                </div>
              </div>
              <div>
                <div className="text-slate-500">BOM Qty Returns / Deltas</div>
                <div className="text-lg font-mono font-bold text-blue-700">
                  {diff.counts.bomLinesChanged}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'added', 'removed', 'modified'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setChangeFilter(f)}
                  className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                    changeFilter === f
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f === 'all' ? 'All Changes' : f}
                </button>
              ))}
            </div>
          </div>

          {/* No changes empty banner */}
          {diff.counts.totalChanges === 0 && diff.counts.bomLinesChanged === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <div className="text-sm font-semibold text-slate-900">
                No differences detected between {fromLabel} and {toLabel}
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Make changes to doors, ironmongery sets, or project details—or compare against an earlier saved snapshot—to see itemized additions, modifications, and quantity returns here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* BOM Quantity Variance & Returns Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Consolidated BOM Quantity Variances & Returns
                    </h3>
                    <p className="text-xs text-slate-500">
                      Positive (+) indicates additional supply required; negative (-) indicates surplus / return quantities.
                    </p>
                  </div>
                  <span className="text-xs font-mono text-slate-600">
                    {filteredBomChanges.length} line(s)
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                        <th className="py-2 px-4">Code</th>
                        <th className="py-2 px-3">Product Name</th>
                        <th className="py-2 px-3 text-right">Prev Qty</th>
                        <th className="py-2 px-3 text-right">New Qty</th>
                        <th className="py-2 px-3 text-right">Net Change / Return</th>
                        <th className="py-2 px-3">Unit</th>
                        <th className="py-2 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredBomChanges.map((b) => (
                        <tr key={b.catalogId} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">
                            {b.code}
                          </td>
                          <td className="py-2.5 px-3 font-medium text-slate-800">
                            {b.name}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                            {b.beforeQty}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900">
                            {b.afterQty}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono font-bold ${
                              b.delta > 0 ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {b.delta > 0 ? `+${b.delta}` : b.delta}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">
                            {b.unit}
                          </td>
                          <td className="py-2.5 px-4">
                            <span
                              className={`inline-block px-2 py-0.5 text-[11px] font-medium rounded border uppercase ${statusBadgeClass(
                                b.status
                              )}`}
                            >
                              {b.status === 'decreased'
                                ? 'Return / Reduced'
                                : b.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {filteredBomChanges.length === 0 && (
                        <tr>
                          <td
                            colSpan={7}
                            className="py-6 text-center text-xs text-slate-400"
                          >
                            No BOM quantity changes in this filter.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Door Schedule Changes */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Door Schedule Changes ({filteredDoorChanges.length})
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                        <th className="py-2 px-4">Door</th>
                        <th className="py-2 px-3">Location</th>
                        <th className="py-2 px-3">Type</th>
                        <th className="py-2 px-3">Status</th>
                        <th className="py-2 px-4">Itemized Field & Hardware Changes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredDoorChanges.map((dc) => (
                        <tr key={dc.doorId} className="align-top hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                            {dc.doorNumber}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">
                            {dc.location}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                            {dc.doorType}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 text-[11px] font-medium rounded border uppercase ${statusBadgeClass(
                                dc.status
                              )}`}
                            >
                              {dc.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 space-y-1">
                            {dc.fieldChanges.length > 0 && (
                              <div className="space-y-0.5">
                                {dc.fieldChanges.map((fc, idx) => (
                                  <div key={idx} className="text-slate-700">
                                    <span className="font-medium text-slate-900">
                                      {fc.field}:
                                    </span>{' '}
                                    <span className="line-through text-rose-600">
                                      {fc.before}
                                    </span>{' '}
                                    →{' '}
                                    <span className="font-medium text-emerald-700">
                                      {fc.after}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                            {dc.hardwareChanges.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-0.5">
                                {dc.hardwareChanges.map((hc) => (
                                  <span
                                    key={hc.catalogId}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-mono text-[11px] ${statusBadgeClass(
                                      hc.status
                                    )}`}
                                  >
                                    {hc.status === 'added'
                                      ? `+${hc.afterQty}×`
                                      : hc.status === 'removed'
                                      ? `-${hc.beforeQty}×`
                                      : `${hc.beforeQty}→${hc.afterQty}×`}{' '}
                                    {hc.code}
                                  </span>
                                ))}
                              </div>
                            )}
                            {dc.fieldChanges.length === 0 &&
                              dc.hardwareChanges.length === 0 && (
                                <span className="text-slate-600">
                                  {dc.summary}
                                </span>
                              )}
                          </td>
                        </tr>
                      ))}
                      {filteredDoorChanges.length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="py-6 text-center text-xs text-slate-400"
                          >
                            No door schedule changes in this filter.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Hardware Set Changes */}
              {filteredSetChanges.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-3 bg-slate-50 border-b border-slate-200">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Hardware Set Changes ({filteredSetChanges.length})
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                          <th className="py-2 px-4">Set Code</th>
                          <th className="py-2 px-3">Set Title</th>
                          <th className="py-2 px-3">Status</th>
                          <th className="py-2 px-4">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {filteredSetChanges.map((sc) => (
                          <tr key={sc.setId} className="hover:bg-slate-50/70">
                            <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">
                              {sc.code}
                            </td>
                            <td className="py-2.5 px-3 text-slate-800">
                              {sc.name}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`inline-block px-2 py-0.5 text-[11px] font-medium rounded border uppercase ${statusBadgeClass(
                                  sc.status
                                )}`}
                              >
                                {sc.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-slate-700">
                              {sc.summary}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Project Metadata Changes */}
              {diff.projectChanges.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-3 bg-slate-50 border-b border-slate-200">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Project Metadata Changes ({diff.projectChanges.length})
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                          <th className="py-2 px-4">Field</th>
                          <th className="py-2 px-3">Previous</th>
                          <th className="py-2 px-4">Revised</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {diff.projectChanges.map((pc, i) => (
                          <tr key={i}>
                            <td className="py-2 px-4 font-medium text-slate-900">
                              {pc.field}
                            </td>
                            <td className="py-2 px-3 text-rose-600 line-through">
                              {pc.before}
                            </td>
                            <td className="py-2 px-4 text-emerald-700 font-medium">
                              {pc.after}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
