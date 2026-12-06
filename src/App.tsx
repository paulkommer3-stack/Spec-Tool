import React, { useEffect, useMemo, useState } from 'react';
import { Plus, SlidersHorizontal } from 'lucide-react';
import {
  HARDWARE_CATALOG,
  INITIAL_DOORS,
  INITIAL_IRONMONGERY_SETS,
  INITIAL_PROJECT_INFO,
} from './data/catalog';
import {
  DoorSpec,
  HardwareCatalogItem,
  HardwarePlacement,
  IronmongerySet,
  MountZone,
  ProjectInfo,
  RevisionSnapshot,
  WorkspaceTab,
} from './types/spec';
import {
  getCatalogItem,
  normalizeDoorSpec,
  normalizeIronmongerySet,
  resolveDoorItems,
} from './utils/scheduleHelpers';
import {
  ExportReportOptions,
  exportScheduleToExcel,
  exportScheduleToPdf,
} from './utils/exporters';
import { HardwareCatalogPanel } from './components/HardwareCatalogPanel';
import { DoorVisualizerCanvas } from './components/DoorVisualizerCanvas';
import { DoorInspectorPanel } from './components/DoorInspectorPanel';
import { DoorLibraryView } from './components/DoorLibraryView';
import { HardwareLibraryView } from './components/HardwareLibraryView';
import { DoorScheduleView } from './components/DoorScheduleView';
import { HardwareSetsView } from './components/HardwareSetsView';
import { ProjectInfoView } from './components/ProjectInfoView';
import { ReportsView } from './components/ReportsView';
import { CreateDoorModal } from './components/CreateDoorModal';
import { ExportModal } from './components/ExportModal';
import { ProductEditorModal } from './components/ProductEditorModal';

const STORAGE_KEY = 'specframe_project_state_v1';

interface PersistedState {
  project: ProjectInfo;
  doors: DoorSpec[];
  sets: IronmongerySet[];
  catalog: HardwareCatalogItem[];
  revisions: RevisionSnapshot[];
}

function createBaselineRevision(
  project: ProjectInfo,
  doors: DoorSpec[],
  sets: IronmongerySet[],
  catalog: HardwareCatalogItem[],
  revisionCode = 'Rev A',
  label = 'Initial Schedule Baseline'
): RevisionSnapshot {
  return {
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    revisionCode,
    label,
    createdAt: new Date().toISOString(),
    revisionDate: project.revisionDate || new Date().toISOString().slice(0, 10),
    project: JSON.parse(JSON.stringify(project)),
    doors: JSON.parse(JSON.stringify(doors)),
    sets: JSON.parse(JSON.stringify(sets)),
    catalog: JSON.parse(JSON.stringify(catalog)),
  };
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.project && Array.isArray(parsed.doors) && Array.isArray(parsed.sets)) {
        const normalizedDoors = parsed.doors.map((d) => normalizeDoorSpec(d));
        const normalizedSets = parsed.sets.map((s) => normalizeIronmongerySet(s));
        const resolvedCatalog =
          Array.isArray(parsed.catalog) && parsed.catalog.length > 0
            ? [
                ...parsed.catalog,
                ...HARDWARE_CATALOG.filter(
                  (builtIn) =>
                    !parsed.catalog!.some((existing) => existing.id === builtIn.id)
                ),
              ]
            : HARDWARE_CATALOG;
        const loadedRevisions =
          Array.isArray(parsed.revisions) && parsed.revisions.length > 0
            ? parsed.revisions
            : [
                createBaselineRevision(
                  parsed.project,
                  normalizedDoors,
                  normalizedSets,
                  resolvedCatalog
                ),
              ];
        return {
          project: parsed.project,
          doors: normalizedDoors,
          sets: normalizedSets,
          catalog: resolvedCatalog,
          revisions: loadedRevisions,
        };
      }
    }
  } catch {
    // Fallback to starter project
  }
  return {
    project: INITIAL_PROJECT_INFO,
    doors: INITIAL_DOORS,
    sets: INITIAL_IRONMONGERY_SETS,
    catalog: HARDWARE_CATALOG,
    revisions: [
      createBaselineRevision(
        INITIAL_PROJECT_INFO,
        INITIAL_DOORS,
        INITIAL_IRONMONGERY_SETS,
        HARDWARE_CATALOG
      ),
    ],
  };
}

export function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [project, setProject] = useState<ProjectInfo>(initial.project);
  const [doors, setDoors] = useState<DoorSpec[]>(initial.doors);
  const [sets, setSets] = useState<IronmongerySet[]>(initial.sets);
  const [catalog, setCatalog] = useState<HardwareCatalogItem[]>(initial.catalog);
  const [revisions, setRevisions] = useState<RevisionSnapshot[]>(
    initial.revisions
  );

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('configurator');
  const [activeDoorId, setActiveDoorId] = useState<string>(
    initial.doors[0]?.id || ''
  );
  const [draggedItem, setDraggedItem] = useState<HardwareCatalogItem | null>(null);
  const [selectedCatalogId, setSelectedCatalogId] = useState<string | null>(null);

  const [showCreateDoorModal, setShowCreateDoorModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [productEditorTarget, setProductEditorTarget] = useState<
    | { mode: 'create' }
    | { mode: 'edit'; item: HardwareCatalogItem }
    | null
  >(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ project, doors, sets, catalog, revisions })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [project, doors, sets, catalog, revisions]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const notify = (msg: string) => setToastMessage(msg);

  const activeDoor = useMemo(
    () => doors.find((d) => d.id === activeDoorId) || doors[0] || null,
    [doors, activeDoorId]
  );

  const activeDoorItems = useMemo(
    () => (activeDoor ? resolveDoorItems(activeDoor, sets) : []),
    [activeDoor, sets]
  );

  const handleUpdateProject = (patch: Partial<ProjectInfo>) => {
    setProject((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateDoor = (doorId: string, patch: Partial<DoorSpec>) => {
    setDoors((prev) =>
      prev.map((d) => (d.id === doorId ? { ...d, ...patch } : d))
    );
  };

  const handleCreateDoor = (newDoor: DoorSpec, openInConfigurator: boolean) => {
    setDoors((prev) => [...prev, newDoor]);
    setShowCreateDoorModal(false);
    setActiveDoorId(newDoor.id);
    if (openInConfigurator) {
      setActiveTab('configurator');
    }
    notify(`Added ${newDoor.doorNumber} to project schedule`);
  };

  const handleDuplicateDoor = (doorId: string) => {
    const src = doors.find((d) => d.id === doorId);
    if (!src) return;
    const copy: DoorSpec = {
      ...src,
      id: `door-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      doorNumber: `${src.doorNumber}-COPY`,
      customItems: src.customItems ? [...src.customItems] : null,
    };
    setDoors((prev) => [...prev, copy]);
    notify(`Duplicated ${src.doorNumber}`);
  };

  const handleDeleteDoor = (doorId: string) => {
    const target = doors.find((d) => d.id === doorId);
    setDoors((prev) => {
      const next = prev.filter((d) => d.id !== doorId);
      if (activeDoorId === doorId) {
        setActiveDoorId(next[0]?.id || '');
      }
      return next;
    });
    if (target) notify(`Removed ${target.doorNumber}`);
  };

  // Add or drop hardware onto the active door (creates per-door customItems based on current resolved list)
  const handleMountHardwareOnActiveDoor = (
    catalogId: string,
    _zone?: MountZone
  ) => {
    if (!activeDoor) return;
    const cat = getCatalogItem(catalogId, catalog);
    if (!cat) return;

    const currentItems = resolveDoorItems(activeDoor, sets);
    const existing = currentItems.find((i) => i.catalogId === catalogId);
    const nextItems = existing
      ? currentItems.map((i) =>
          i.catalogId === catalogId ? { ...i, quantity: i.quantity + 1 } : i
        )
      : [...currentItems, { catalogId: cat.id, quantity: cat.defaultQty }];

    handleUpdateDoor(activeDoor.id, { customItems: nextItems });
    setSelectedCatalogId(cat.id);
    notify(`Mounted ${cat.code} on ${activeDoor.doorNumber}`);
  };

  const handleUpdateActiveDoorItemQty = (catalogId: string, delta: number) => {
    if (!activeDoor) return;
    const currentItems = resolveDoorItems(activeDoor, sets);
    const nextItems = currentItems
      .map((i) =>
        i.catalogId === catalogId ? { ...i, quantity: i.quantity + delta } : i
      )
      .filter((i) => i.quantity > 0);
    handleUpdateDoor(activeDoor.id, { customItems: nextItems });
  };

  const handleUpdateActiveDoorItemNotes = (catalogId: string, notes: string) => {
    if (!activeDoor) return;
    const currentItems = resolveDoorItems(activeDoor, sets);
    const nextItems = currentItems.map((i) =>
      i.catalogId === catalogId ? { ...i, notes } : i
    );
    handleUpdateDoor(activeDoor.id, { customItems: nextItems });
  };

  const handleUpdateActiveDoorItemPlacement = (
    catalogId: string,
    placement: HardwarePlacement | undefined
  ) => {
    if (!activeDoor) return;
    const currentItems = resolveDoorItems(activeDoor, sets);
    const nextItems = currentItems.map((i) =>
      i.catalogId === catalogId ? { ...i, placement } : i
    );
    handleUpdateDoor(activeDoor.id, { customItems: nextItems });
  };

  const handleSavePlacementToProduct = (
    catalogId: string,
    placement: HardwarePlacement
  ) => {
    setCatalog((prev) =>
      prev.map((item) =>
        item.id === catalogId ? { ...item, placement } : item
      )
    );
    const cat = getCatalogItem(catalogId, catalog);
    notify(
      `Saved visualizer placement to ${cat ? cat.code : 'product'} template`
    );
  };

  const handleSaveProduct = (saved: HardwareCatalogItem) => {
    setCatalog((prev) => {
      const exists = prev.some((item) => item.id === saved.id);
      return exists
        ? prev.map((item) => (item.id === saved.id ? saved : item))
        : [...prev, saved];
    });
    setProductEditorTarget(null);
    notify(`Saved product ${saved.code} — ${saved.name}`);
  };

  const handleDeleteProduct = (catalogId: string) => {
    const target = catalog.find((c) => c.id === catalogId);
    setCatalog((prev) => prev.filter((c) => c.id !== catalogId));
    setSets((prev) =>
      prev.map((s) => ({
        ...s,
        items: s.items.filter((i) => i.catalogId !== catalogId),
      }))
    );
    setDoors((prev) =>
      prev.map((d) =>
        d.customItems
          ? {
              ...d,
              customItems: d.customItems.filter((i) => i.catalogId !== catalogId),
            }
          : d
      )
    );
    if (selectedCatalogId === catalogId) {
      setSelectedCatalogId(null);
    }
    if (target) notify(`Deleted custom product ${target.code}`);
  };

  const handleRemoveActiveDoorItem = (catalogId: string) => {
    if (!activeDoor) return;
    const currentItems = resolveDoorItems(activeDoor, sets);
    const nextItems = currentItems.filter((i) => i.catalogId !== catalogId);
    handleUpdateDoor(activeDoor.id, { customItems: nextItems });
    if (selectedCatalogId === catalogId) {
      setSelectedCatalogId(null);
    }
  };

  const handleResetCustomToSet = () => {
    if (!activeDoor) return;
    handleUpdateDoor(activeDoor.id, { customItems: null });
    notify(`Reset ${activeDoor.doorNumber} to set default`);
  };

  const handleApplyCustomToSet = () => {
    if (!activeDoor || !activeDoor.ironmongerySetId || !activeDoor.customItems) return;
    const targetSetId = activeDoor.ironmongerySetId;
    const custom = activeDoor.customItems;
    setSets((prev) =>
      prev.map((s) => (s.id === targetSetId ? { ...s, items: custom } : s))
    );
    handleUpdateDoor(activeDoor.id, { customItems: null });
    notify('Updated Ironmongery Set across assigned doors');
  };

  const handleSaveCustomAsNewSet = (setName: string) => {
    if (!activeDoor) return;
    const itemsToSave = resolveDoorItems(activeDoor, sets);
    const newSet: IronmongerySet = {
      id: `set-${Date.now()}`,
      code: `SET-0${sets.length + 1}`,
      name: setName,
      description: `Created from ${activeDoor.doorNumber} (${activeDoor.location})`,
      items: itemsToSave,
    };
    setSets((prev) => [...prev, newSet]);
    handleUpdateDoor(activeDoor.id, {
      ironmongerySetId: newSet.id,
      customItems: null,
    });
    notify(`Created ${newSet.code} — ${newSet.name}`);
  };

  // Ironmongery Sets CRUD
  const handleCreateSet = (code: string, name: string, description: string) => {
    const newSet: IronmongerySet = {
      id: `set-${Date.now()}`,
      code,
      name,
      description,
      items: [],
    };
    setSets((prev) => [...prev, newSet]);
    notify(`Created ${code} — ${name}`);
  };

  const handleUpdateSet = (setId: string, patch: Partial<IronmongerySet>) => {
    setSets((prev) =>
      prev.map((s) => (s.id === setId ? { ...s, ...patch } : s))
    );
  };

  const handleDeleteSet = (setId: string) => {
    setSets((prev) => prev.filter((s) => s.id !== setId));
    setDoors((prev) =>
      prev.map((d) =>
        d.ironmongerySetId === setId ? { ...d, ironmongerySetId: '' } : d
      )
    );
    notify('Deleted ironmongery set');
  };

  // Revisions
  const handleSaveRevision = (revisionCode: string, label: string) => {
    const snap = createBaselineRevision(
      project,
      doors,
      sets,
      catalog,
      revisionCode,
      label
    );
    setRevisions((prev) => [...prev, snap]);
    notify(`Saved revision snapshot ${snap.revisionCode}`);
  };

  const handleDeleteRevision = (revisionId: string) => {
    if (revisions.length <= 1) return;
    const target = revisions.find((r) => r.id === revisionId);
    setRevisions((prev) => prev.filter((r) => r.id !== revisionId));
    if (target) notify(`Removed revision ${target.revisionCode}`);
  };

  // Exports
  const handleExportPdf = (options?: ExportReportOptions) => {
    exportScheduleToPdf(project, doors, sets, catalog, options);
    notify('PDF report downloaded');
  };

  const handleExportExcel = (options?: ExportReportOptions) => {
    exportScheduleToExcel(project, doors, sets, catalog, options);
    notify('Excel workbook downloaded');
  };

  const handleExportJson = () => {
    const blob = new Blob(
      [JSON.stringify({ project, doors, sets, catalog, revisions }, null, 2)],
      {
        type: 'application/json',
      }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(project.projectReference || 'specframe_project').replace(
      /[^a-zA-Z0-9_-]+/g,
      '_'
    )}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Project JSON saved');
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<PersistedState>;
        if (parsed.project && Array.isArray(parsed.doors) && Array.isArray(parsed.sets)) {
          const normalizedDoors = parsed.doors.map((d) => normalizeDoorSpec(d));
          const normalizedSets = parsed.sets.map((s) => normalizeIronmongerySet(s));
          const resolvedCatalog =
            Array.isArray(parsed.catalog) && parsed.catalog.length > 0
              ? [
                  ...parsed.catalog,
                  ...HARDWARE_CATALOG.filter(
                    (builtIn) =>
                      !parsed.catalog!.some((existing) => existing.id === builtIn.id)
                  ),
                ]
              : HARDWARE_CATALOG;
          setProject(parsed.project);
          setDoors(normalizedDoors);
          setSets(normalizedSets);
          setCatalog(resolvedCatalog);
          setRevisions(
            Array.isArray(parsed.revisions) && parsed.revisions.length > 0
              ? parsed.revisions
              : [
                  createBaselineRevision(
                    parsed.project,
                    normalizedDoors,
                    normalizedSets,
                    resolvedCatalog
                  ),
                ]
          );
          setActiveDoorId(normalizedDoors[0]?.id || '');
          notify('Project loaded successfully');
        } else {
          notify('Invalid project JSON format');
        }
      } catch {
        notify('Could not parse project JSON file');
      }
    };
    reader.readAsText(file);
  };

  const handleResetSample = () => {
    setProject(INITIAL_PROJECT_INFO);
    setDoors(INITIAL_DOORS);
    setSets(INITIAL_IRONMONGERY_SETS);
    setCatalog(HARDWARE_CATALOG);
    setRevisions([
      createBaselineRevision(
        INITIAL_PROJECT_INFO,
        INITIAL_DOORS,
        INITIAL_IRONMONGERY_SETS,
        HARDWARE_CATALOG
      ),
    ]);
    setActiveDoorId(INITIAL_DOORS[0]?.id || '');
    notify('Restored sample architectural project');
  };

  const navItems: { id: WorkspaceTab; label: string }[] = [
    { id: 'configurator', label: 'Configurator' },
    { id: 'door-library', label: 'Door Library' },
    { id: 'hardware-library', label: 'Hardware Library' },
    { id: 'schedule', label: 'Door Schedule' },
    { id: 'sets', label: 'Hardware Sets' },
    { id: 'reports', label: 'Reports' },
    { id: 'project', label: 'Project Info' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('configurator')}
            className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            SpecFrame
          </button>

          {/* Zone 2: Single-line Navigation Links */}
          <nav
            aria-label="Primary Navigation"
            className="flex items-center gap-6 overflow-x-auto no-scrollbar"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-blue-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              Export Schedule
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-5 flex flex-col">
        {activeTab === 'configurator' && (
          <div className="flex flex-col flex-1 gap-4">
            {/* Workspace Door Switcher & Quick Context Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-2.5">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
                  Active Door
                </span>
                <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
                  {doors.map((door) => {
                    const isActive = activeDoor?.id === door.id;
                    return (
                      <button
                        key={door.id}
                        type="button"
                        onClick={() => {
                          setActiveDoorId(door.id);
                          setSelectedCatalogId(null);
                        }}
                        className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {door.doorNumber}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="hidden xl:block text-xs text-slate-500">
                  <span>{project.projectName}</span>
                  <span className="mx-1.5 text-slate-300">·</span>
                  <span className="font-mono">{project.projectReference}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateDoorModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Door</span>
                </button>
              </div>
            </div>

            {/* 3-Column Configurator Workspace */}
            {activeDoor ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-[620px]">
                <div className="lg:col-span-3 h-[620px] lg:h-[calc(100vh-195px)] min-h-[540px]">
                  <HardwareCatalogPanel
                    catalog={catalog}
                    mountedItems={activeDoorItems}
                    onDragStartItem={setDraggedItem}
                    onAddItem={(catalogId) =>
                      handleMountHardwareOnActiveDoor(catalogId)
                    }
                    onOpenCreateProduct={() =>
                      setProductEditorTarget({ mode: 'create' })
                    }
                    onEditProduct={(item) =>
                      setProductEditorTarget({ mode: 'edit', item })
                    }
                  />
                </div>

                <div className="lg:col-span-6 h-[620px] lg:h-[calc(100vh-195px)] min-h-[540px]">
                  <DoorVisualizerCanvas
                    door={activeDoor}
                    items={activeDoorItems}
                    catalog={catalog}
                    draggedCatalogItem={draggedItem}
                    selectedCatalogId={selectedCatalogId}
                    onSelectCatalogItem={setSelectedCatalogId}
                    onDropHardware={handleMountHardwareOnActiveDoor}
                    onRemoveHardware={handleRemoveActiveDoorItem}
                    onUpdateDoorHanding={(handing) =>
                      handleUpdateDoor(activeDoor.id, { handing })
                    }
                    onUpdateItemPlacement={handleUpdateActiveDoorItemPlacement}
                    onSavePlacementToProduct={handleSavePlacementToProduct}
                    onEditProduct={(item) =>
                      setProductEditorTarget({ mode: 'edit', item })
                    }
                  />
                </div>

                <div className="lg:col-span-3 h-[620px] lg:h-[calc(100vh-195px)] min-h-[540px]">
                  <DoorInspectorPanel
                    door={activeDoor}
                    sets={sets}
                    catalog={catalog}
                    resolvedItems={activeDoorItems}
                    selectedCatalogId={selectedCatalogId}
                    onSelectCatalogItem={setSelectedCatalogId}
                    onUpdateDoor={(patch) => handleUpdateDoor(activeDoor.id, patch)}
                    onUpdateItemQty={handleUpdateActiveDoorItemQty}
                    onUpdateItemNotes={handleUpdateActiveDoorItemNotes}
                    onRemoveItem={handleRemoveActiveDoorItem}
                    onResetCustomToSet={handleResetCustomToSet}
                    onApplyCustomToSet={handleApplyCustomToSet}
                    onSaveCustomAsNewSet={handleSaveCustomAsNewSet}
                    onEditProduct={(item) =>
                      setProductEditorTarget({ mode: 'edit', item })
                    }
                  />
                </div>
              </div>
            ) : (
              <div className="flex-1 bg-white border border-slate-200 rounded-xl flex flex-col items-center justify-center p-12 text-center">
                <SlidersHorizontal className="w-8 h-8 text-slate-300 mb-3" />
                <h2 className="text-base font-semibold text-slate-900">
                  No doors configured yet
                </h2>
                <p className="text-xs text-slate-500 mt-1 mb-4 max-w-sm">
                  Create your first door opening to open the interactive elevation visualizer and drag-and-drop hardware configurator.
                </p>
                <button
                  type="button"
                  onClick={() => setShowCreateDoorModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create First Door</span>
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'door-library' && <DoorLibraryView />}

        {activeTab === 'hardware-library' && (
          <HardwareLibraryView
            catalog={catalog}
            onOpenCreateProduct={() => setProductEditorTarget({ mode: 'create' })}
            onEditProduct={(item) =>
              setProductEditorTarget({ mode: 'edit', item })
            }
            onDeleteProduct={handleDeleteProduct}
          />
        )}

        {activeTab === 'schedule' && (
          <DoorScheduleView
            project={project}
            doors={doors}
            sets={sets}
            catalog={catalog}
            onOpenDoorInConfigurator={(doorId) => {
              setActiveDoorId(doorId);
              setSelectedCatalogId(null);
              setActiveTab('configurator');
            }}
            onUpdateDoor={handleUpdateDoor}
            onAddDoor={(newDoor) => {
              setDoors((prev) => [...prev, newDoor]);
              setActiveDoorId(newDoor.id);
              notify(`Added ${newDoor.doorNumber} (${newDoor.doorType}) to schedule`);
            }}
            onDuplicateDoor={handleDuplicateDoor}
            onDeleteDoor={handleDeleteDoor}
            onOpenCreateModal={() => setShowCreateDoorModal(true)}
            onUpdateDoorSet={(doorId, setId) =>
              handleUpdateDoor(doorId, {
                ironmongerySetId: setId,
                customItems: null,
              })
            }
            onExportPdf={handleExportPdf}
            onExportExcel={handleExportExcel}
          />
        )}

        {activeTab === 'sets' && (
          <HardwareSetsView
            doors={doors}
            sets={sets}
            catalog={catalog}
            onCreateSet={handleCreateSet}
            onUpdateSet={handleUpdateSet}
            onDeleteSet={handleDeleteSet}
            onSavePlacementToProduct={handleSavePlacementToProduct}
            onEditProduct={(item) =>
              setProductEditorTarget({ mode: 'edit', item })
            }
            onOpenDoorInConfigurator={(doorId) => {
              setActiveDoorId(doorId);
              setSelectedCatalogId(null);
              setActiveTab('configurator');
            }}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            project={project}
            doors={doors}
            sets={sets}
            catalog={catalog}
            revisions={revisions}
            onSaveRevision={handleSaveRevision}
            onDeleteRevision={handleDeleteRevision}
            onExportPdf={handleExportPdf}
            onExportExcel={handleExportExcel}
            onOpenExportModal={() => setShowExportModal(true)}
          />
        )}

        {activeTab === 'project' && (
          <ProjectInfoView
            project={project}
            doors={doors}
            sets={sets}
            onUpdateProject={handleUpdateProject}
            onExportPdf={handleExportPdf}
            onExportExcel={handleExportExcel}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onResetSample={handleResetSample}
          />
        )}
      </main>

      {/* Modals */}
      {showCreateDoorModal && (
        <CreateDoorModal
          doors={doors}
          sets={sets}
          onClose={() => setShowCreateDoorModal(false)}
          onCreate={handleCreateDoor}
        />
      )}

      {productEditorTarget && (
        <ProductEditorModal
          initialItem={
            productEditorTarget.mode === 'edit' ? productEditorTarget.item : null
          }
          existingCount={catalog.length}
          onClose={() => setProductEditorTarget(null)}
          onSave={handleSaveProduct}
        />
      )}

      {showExportModal && (
        <ExportModal
          project={project}
          doors={doors}
          sets={sets}
          catalog={catalog}
          revisions={revisions}
          onClose={() => setShowExportModal(false)}
          onExportPdf={handleExportPdf}
          onExportExcel={handleExportExcel}
          onExportJson={handleExportJson}
        />
      )}

      {/* Clean Transient Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 px-4 py-2.5 bg-slate-900 text-white text-xs font-medium rounded-lg shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default App;
