export type HardwareCategory =
  | 'handles'
  | 'hinges'
  | 'locks'
  | 'closers'
  | 'sliding'
  | 'panic'
  | 'protection'
  | 'seals'
  | 'access';

export type MountZone =
  | 'top'
  | 'hinge-stile'
  | 'lock-stile'
  | 'middle-rail'
  | 'bottom'
  | 'frame';

export type HardwareVisualType =
  | 'butt-hinge'
  | 'concealed-hinge'
  | 'pivot-set'
  | 'mortise-lock'
  | 'deadbolt'
  | 'euro-cylinder'
  | 'thumbturn'
  | 'flush-bolt'
  | 'sliding-hook-lock'
  | 'lever-on-rose'
  | 'lever-on-plate'
  | 'straight-pull'
  | 'cranked-pull'
  | 'flush-pull'
  | 'pull-on-plate'
  | 'overhead-closer'
  | 'concealed-closer'
  | 'floor-spring'
  | 'sliding-track-manual'
  | 'sliding-operator-auto'
  | 'sliding-track-telescopic'
  | 'sliding-sensor'
  | 'sliding-program-switch'
  | 'panic-bar'
  | 'panic-pad'
  | 'kickplate'
  | 'push-plate'
  | 'vision-frame'
  | 'drop-seal'
  | 'door-stop'
  | 'electric-strike'
  | 'maglock'
  | 'card-reader';

export interface HardwarePlacement {
  /** Horizontal position percentage (0 = left leaf edge, 100 = right leaf edge; <0 or >100 allowed for frame) */
  anchorX: number;
  /** Vertical position percentage (0 = top rail, 100 = bottom FFL) */
  anchorY: number;
  /** Optional visual scale multiplier on the door elevation (default 1) */
  scale?: number;
}

export interface HardwareCatalogItem {
  id: string;
  code: string;
  name: string;
  category: HardwareCategory;
  mountZone: MountZone;
  defaultQty: number;
  unit: string;
  description: string;
  visualType: HardwareVisualType;
  isCustom?: boolean;
  customImageUrl?: string;
  placement?: HardwarePlacement;
}

export interface HardwareSetItem {
  catalogId: string;
  quantity: number;
  notes?: string;
  placement?: HardwarePlacement;
}

export interface IronmongerySet {
  id: string;
  code: string;
  name: string;
  description: string;
  items: HardwareSetItem[];
}

export type DoorHanding = 'LH' | 'RH' | 'LHR' | 'RHR' | 'Double';

export type DoorType =
  | 'Single'
  | 'Double (EQ)'
  | 'Double (1,5)'
  | 'Single (Double Action)'
  | 'Double (Double Action)'
  | 'Sliding (Sgl Panel)'
  | 'Sliding (Bi-Part)'
  | 'Sliding (Telescopic 2 Panel)';

export type DoorMaterial =
  | 'Timber'
  | 'Fire'
  | 'UPVC'
  | 'Alu and glass'
  | 'Frameless Glass'
  | 'Acoustic';

export type HardwareFinish =
  | 'Satin Stainless Steel (SSS)'
  | 'Matt Black (MB)'
  | 'Satin Brass (SB)'
  | 'Dark Bronze Anodized (DBA)'
  | 'Polished Chrome (PC)';

export interface ProjectInfo {
  projectName: string;
  projectReference: string;
  location: string;
  architectName: string;
  revisionDate: string;
  estimatedStartDate: string;
  estimatedSupplyDate: string;
}

export interface DoorSpec {
  id: string;
  doorNumber: string;
  typeMark: string;
  location: string;
  level: string;
  doorType: DoorType;
  handing: DoorHanding;
  width: number;
  height: number;
  finish: HardwareFinish;
  ironmongerySetId: string;
  doorMaterial: DoorMaterial;
  customItems?: HardwareSetItem[] | null;
  notes?: string;
}

export interface RevisionSnapshot {
  id: string;
  revisionCode: string;
  label: string;
  createdAt: string;
  revisionDate: string;
  project: ProjectInfo;
  doors: DoorSpec[];
  sets: IronmongerySet[];
  catalog: HardwareCatalogItem[];
}

export type ReportSectionId =
  | 'door-index'
  | 'sets-visualized'
  | 'consolidated-bom'
  | 'revision-comparison';

export type WorkspaceTab =
  | 'configurator'
  | 'door-library'
  | 'hardware-library'
  | 'schedule'
  | 'sets'
  | 'reports'
  | 'project';
