import React, { useRef } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { DoorSpec, IronmongerySet, ProjectInfo } from '../types/spec';

interface ProjectInfoViewProps {
  project: ProjectInfo;
  doors: DoorSpec[];
  sets: IronmongerySet[];
  onUpdateProject: (patch: Partial<ProjectInfo>) => void;
  onExportPdf: () => void;
  onExportExcel: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetSample: () => void;
}

export const ProjectInfoView: React.FC<ProjectInfoViewProps> = ({
  project,
  doors,
  sets,
  onUpdateProject,
  onExportPdf,
  onExportExcel,
  onExportJson,
  onImportJson,
  onResetSample,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Project Metadata & Title Block
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            All project identification fields populate the architectural PDF and Excel hardware schedules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export PDF Schedule</span>
          </button>
          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      {/* 7 Required Project Fields Form */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Project Name
            </label>
            <input
              type="text"
              value={project.projectName}
              onChange={(e) => onUpdateProject({ projectName: e.target.value })}
              placeholder="e.g. Meridian Civic Annex — Commercial Fitout"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Project Reference
            </label>
            <input
              type="text"
              value={project.projectReference}
              onChange={(e) =>
                onUpdateProject({ projectReference: e.target.value })
              }
              placeholder="e.g. PRJ-2026-418B"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Location
            </label>
            <input
              type="text"
              value={project.location}
              onChange={(e) => onUpdateProject({ location: e.target.value })}
              placeholder="Site address or city"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Architect Name
            </label>
            <input
              type="text"
              value={project.architectName}
              onChange={(e) => onUpdateProject({ architectName: e.target.value })}
              placeholder="Practice or lead architect name"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Revision Date
            </label>
            <input
              type="date"
              value={project.revisionDate}
              onChange={(e) => onUpdateProject({ revisionDate: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Estimated Start Date
            </label>
            <input
              type="date"
              value={project.estimatedStartDate}
              onChange={(e) =>
                onUpdateProject({ estimatedStartDate: e.target.value })
              }
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Estimated Supply Date
            </label>
            <input
              type="date"
              value={project.estimatedSupplyDate}
              onChange={(e) =>
                onUpdateProject({ estimatedSupplyDate: e.target.value })
              }
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Live Architectural Title Block Preview */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            Schedule Title Block Preview
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {doors.length} Doors · {sets.length} Ironmongery Sets
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 text-xs">
          <div>
            <div className="text-slate-400">Project Name</div>
            <div className="font-medium text-slate-900 mt-0.5">
              {project.projectName || '—'}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Reference</div>
            <div className="font-mono font-medium text-slate-900 mt-0.5">
              {project.projectReference || '—'}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Location</div>
            <div className="font-medium text-slate-900 mt-0.5">
              {project.location || '—'}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Architect</div>
            <div className="font-medium text-slate-900 mt-0.5">
              {project.architectName || '—'}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Revision Date</div>
            <div className="font-mono tabular-nums text-slate-900 mt-0.5">
              {project.revisionDate || '—'}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Estimated Start Date</div>
            <div className="font-mono tabular-nums text-slate-900 mt-0.5">
              {project.estimatedStartDate || '—'}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Estimated Supply Date</div>
            <div className="font-mono tabular-nums text-slate-900 mt-0.5">
              {project.estimatedSupplyDate || '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Project File Portability */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Project Data Management
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Changes save automatically in your browser. Export or restore a JSON project file anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportJson(file);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            <Upload className="w-3.5 h-3.5 text-slate-500" />
            <span>Load JSON</span>
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Save JSON</span>
          </button>
          <button
            type="button"
            onClick={onResetSample}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Sample Project</span>
          </button>
        </div>
      </div>
    </div>
  );
};
