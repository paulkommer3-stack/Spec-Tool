import React, { useMemo, useState } from 'react';
import { Check, Download, FileSpreadsheet, FileText, X } from 'lucide-react';
import {
  DoorSpec,
  HardwareCatalogItem,
  IronmongerySet,
  ProjectInfo,
  ReportSectionId,
  RevisionSnapshot,
} from '../types/spec';
import { computeConsolidatedBom } from '../utils/scheduleHelpers';
import { compareRevisions, RevisionStateInput } from '../utils/revisionDiff';
import { ExportReportOptions } from '../utils/exporters';

interface ExportModalProps {
  project: ProjectInfo;
  doors: DoorSpec[];
  sets: IronmongerySet[];
  catalog: HardwareCatalogItem[];
  revisions: RevisionSnapshot[];
  onClose: () => void;
  onExportPdf: (options?: ExportReportOptions) => void;
  onExportExcel: (options?: ExportReportOptions) => void;
  onExportJson: () => void;
}

const SECTION_OPTIONS: {
  id: ReportSectionId;
  label: string;
  desc: string;
}[] = [
  {
    id: 'door-index',
    label: 'Door Index',
    desc: 'Complete door schedule listing dimensions, materials, finishes & set assignments',
  },
  {
    id: 'sets-visualized',
    label: 'Hardware Set + Visualized Door',
    desc: 'Each ironmongery set paired with its mounted door elevation diagram',
  },
  {
    id: 'consolidated-bom',
    label: 'Bill of Materials (Consolidated)',
    desc: 'Duplicate SKUs merged into one net procurement line per product',
  },
  {
    id: 'revision-comparison',
    label: 'Revision Comparison & Returns',
    desc: 'Added, removed, modified doors/sets & BOM quantity variances',
  },
];

const CURRENT_WORKING_ID = '__current__';

export const ExportModal: React.FC<ExportModalProps> = ({
  project,
  doors,
  sets,
  catalog,
  revisions,
  onClose,
  onExportPdf,
  onExportExcel,
  onExportJson,
}) => {
  const [selectedSections, setSelectedSections] = useState<ReportSectionId[]>([
    'door-index',
    'sets-visualized',
    'consolidated-bom',
  ]);
  const [fromRevId, setFromRevId] = useState<string>(revisions[0]?.id || '');
  const [toRevId, setToRevId] = useState<string>(CURRENT_WORKING_ID);

  const bomCount = useMemo(
    () => computeConsolidatedBom(doors, sets, catalog).length,
    [doors, sets, catalog]
  );

  const toggleSection = (id: ReportSectionId) => {
    setSelectedSections((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const applyPreset = (sections: ReportSectionId[]) => {
    setSelectedSections(sections);
  };

  const buildOptions = (): ExportReportOptions => {
    const opts: ExportReportOptions = {
      sections: selectedSections,
    };

    if (selectedSections.includes('revision-comparison')) {
      const fromRev =
        revisions.find((r) => r.id === fromRevId) || revisions[0];
      const toRev =
        toRevId === CURRENT_WORKING_ID
          ? null
          : revisions.find((r) => r.id === toRevId) || null;
      const currentState: RevisionStateInput = { project, doors, sets, catalog };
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

      opts.revisionComparison = {
        fromLabel: fromRev ? fromRev.revisionCode : 'Initial',
        toLabel: toRev ? toRev.revisionCode : 'Current Working',
        diff: compareRevisions(fromState, toState),
      };
    }

    return opts;
  };

  const noneSelected = selectedSections.length === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-modal-title"
        className="w-full max-w-xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0">
          <div>
            <h2
              id="export-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              Export Selectable Reports
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {project.projectName || 'Untitled Project'} · {doors.length} doors ·{' '}
              {sets.length} sets · {bomCount} unique BOM items
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Quick Presets */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">
              Quick Report Selection
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset(['door-index'])}
                className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md"
              >
                Door Index Only
              </button>
              <button
                type="button"
                onClick={() => applyPreset(['sets-visualized'])}
                className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md"
              >
                Sets + Visualized Doors
              </button>
              <button
                type="button"
                onClick={() => applyPreset(['consolidated-bom'])}
                className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md"
              >
                Consolidated BOM Only
              </button>
              <button
                type="button"
                onClick={() => applyPreset(['revision-comparison'])}
                className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md"
              >
                Revision Diff Only
              </button>
              <button
                type="button"
                onClick={() =>
                  applyPreset([
                    'door-index',
                    'sets-visualized',
                    'consolidated-bom',
                    'revision-comparison',
                  ])
                }
                className="px-2.5 py-1 text-xs font-medium bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md"
              >
                Full Package
              </button>
            </div>
          </div>

          {/* Section Checkboxes */}
          <div className="space-y-2">
            {SECTION_OPTIONS.map((sec) => {
              const checked = selectedSections.includes(sec.id);
              return (
                <div
                  key={sec.id}
                  className={`border rounded-xl transition-colors ${
                    checked
                      ? 'border-blue-600 bg-blue-50/30'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleSection(sec.id)}
                    className="w-full flex items-start gap-3 p-3 text-left"
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                        checked
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-white border-slate-300'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" />}
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-slate-900">
                        {sec.label}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {sec.desc}
                      </div>
                    </div>
                  </button>

                  {sec.id === 'revision-comparison' && checked && (
                    <div className="px-10 pb-3 pt-1 grid grid-cols-2 gap-2 border-t border-blue-100">
                      <div>
                        <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                          Compare From
                        </label>
                        <select
                          value={fromRevId}
                          onChange={(e) => setFromRevId(e.target.value)}
                          className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded-md"
                        >
                          {revisions.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.revisionCode} ({r.revisionDate})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                          Compare To
                        </label>
                        <select
                          value={toRevId}
                          onChange={(e) => setToRevId(e.target.value)}
                          className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded-md"
                        >
                          <option value={CURRENT_WORKING_ID}>
                            Current Working Schedule
                          </option>
                          {revisions.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.revisionCode} ({r.revisionDate})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Export Format Buttons */}
          <div className="pt-2 space-y-2.5 border-t border-slate-200">
            <button
              type="button"
              disabled={noneSelected}
              onClick={() => {
                onExportPdf(buildOptions());
                onClose();
              }}
              className="w-full flex items-center justify-between gap-4 p-3.5 text-left border border-slate-200 rounded-xl hover:border-blue-600 hover:bg-blue-50/30 disabled:opacity-40 disabled:pointer-events-none transition-colors group"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-blue-50 text-blue-700">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900 group-hover:text-blue-700">
                    Export Selected to PDF (.pdf)
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    A4 architectural schedule with door elevation visuals, thumbnails & selected sections
                  </div>
                </div>
              </div>
              <Download className="w-4 h-4 text-slate-400 group-hover:text-blue-700 shrink-0" />
            </button>

            <button
              type="button"
              disabled={noneSelected}
              onClick={() => {
                onExportExcel(buildOptions());
                onClose();
              }}
              className="w-full flex items-center justify-between gap-4 p-3.5 text-left border border-slate-200 rounded-xl hover:border-blue-600 hover:bg-blue-50/30 disabled:opacity-40 disabled:pointer-events-none transition-colors group"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900 group-hover:text-blue-700">
                    Export Selected to Excel (.xlsx)
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Structured worksheets for each selected report section
                  </div>
                </div>
              </div>
              <Download className="w-4 h-4 text-slate-400 group-hover:text-blue-700 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                onExportJson();
                onClose();
              }}
              className="w-full flex items-center justify-between gap-4 p-3 text-left border border-slate-200 rounded-xl hover:border-slate-300 hover:bg-slate-50 transition-colors"
            >
              <div className="text-xs">
                <span className="font-semibold text-slate-900">
                  Save Project Backup (.json)
                </span>
                <span className="text-slate-500 ml-2">
                  Includes doors, sets, custom products & saved revisions
                </span>
              </div>
              <Download className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
