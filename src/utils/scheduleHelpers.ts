import {
  DOOR_MATERIAL_META,
  DOOR_TYPES,
  HARDWARE_CATALOG,
  HARDWARE_FINISHES,
} from '../data/catalog';
import {
  DoorHanding,
  DoorMaterial,
  DoorSpec,
  DoorType,
  HardwareCatalogItem,
  HardwareFinish,
  HardwarePlacement,
  HardwareSetItem,
  IronmongerySet,
  MountZone,
} from '../types/spec';

const LEGACY_CATALOG_ID_MAP: Record<string, string> = {
  'hng-101': 'tpl-hinge-butt',
  'hng-104': 'tpl-hinge-concealed',
  'lck-201': 'tpl-mortise-sashlock',
  'lck-205': 'tpl-mortise-deadlock',
  'lck-212': 'tpl-bathroom-turn',
  'lev-301': 'tpl-lever-rose',
  'lev-308': 'tpl-pull-cranked',
  'cls-401': 'tpl-closer-overhead',
  'cls-405': 'tpl-closer-concealed',
  'pan-501': 'tpl-panic-bar',
  'prt-601': 'tpl-kickplate',
  'prt-604': 'tpl-push-plate',
  'prt-610': 'tpl-vision-panel',
  'sel-701': 'tpl-drop-seal',
  'sel-704': 'tpl-door-stop',
  'acc-801': 'tpl-electric-strike',
  'acc-804': 'tpl-card-reader',
};

export function normalizeCatalogId(catalogId: string): string {
  return LEGACY_CATALOG_ID_MAP[catalogId] || catalogId;
}

export function normalizeIronmongerySet(set: IronmongerySet): IronmongerySet {
  return {
    ...set,
    items: (set.items || []).map((item) => ({
      ...item,
      catalogId: normalizeCatalogId(item.catalogId),
    })),
  };
}

export function getCatalogItem(
  catalogId: string,
  catalog: HardwareCatalogItem[] = HARDWARE_CATALOG
): HardwareCatalogItem | undefined {
  const normalized = normalizeCatalogId(catalogId);
  return catalog.find((item) => item.id === normalized);
}

export function getDefaultPlacementForZone(
  mountZone: MountZone,
  handing: DoorHanding = 'LH'
): HardwarePlacement {
  const hingesLeft = handing === 'LH' || handing === 'LHR' || handing === 'Double';
  switch (mountZone) {
    case 'top':
      return { anchorX: hingesLeft ? 28 : 72, anchorY: 4, scale: 1 };
    case 'hinge-stile':
      return { anchorX: hingesLeft ? 2 : 98, anchorY: 48, scale: 1 };
    case 'lock-stile':
      return {
        anchorX: handing === 'Double' ? 46 : hingesLeft ? 90 : 10,
        anchorY: 52,
        scale: 1,
      };
    case 'middle-rail':
      return { anchorX: 50, anchorY: 46, scale: 1 };
    case 'bottom':
      return { anchorX: 50, anchorY: 96, scale: 1 };
    case 'frame':
      return { anchorX: hingesLeft ? 106 : -6, anchorY: 48, scale: 1 };
  }
}

export function getIronmongerySet(
  setId: string,
  sets: IronmongerySet[]
): IronmongerySet | undefined {
  return sets.find((s) => s.id === setId);
}

export function resolveDoorItems(
  door: DoorSpec,
  sets: IronmongerySet[]
): HardwareSetItem[] {
  if (door.customItems && door.customItems.length > 0) {
    return door.customItems.map((i) => ({
      ...i,
      catalogId: normalizeCatalogId(i.catalogId),
    }));
  }
  const set = getIronmongerySet(door.ironmongerySetId, sets);
  return set
    ? set.items.map((i) => ({
        ...i,
        catalogId: normalizeCatalogId(i.catalogId),
      }))
    : [];
}

export function getFinishMeta(finish: HardwareFinish) {
  return (
    HARDWARE_FINISHES.find((f) => f.value === finish) || {
      value: finish,
      shortCode: 'SSS',
      hex: '#94A3B8',
      stroke: '#475569',
    }
  );
}

export function getDoorTypeMeta(doorType: DoorType) {
  return (
    DOOR_TYPES.find((t) => t.value === doorType) || DOOR_TYPES[0]
  );
}

export function isDoubleLeafType(doorType: DoorType): boolean {
  return (
    doorType === 'Double (EQ)' ||
    doorType === 'Double (1,5)' ||
    doorType === 'Double (Double Action)' ||
    doorType === 'Sliding (Bi-Part)'
  );
}

export function isSlidingType(doorType: DoorType): boolean {
  return (
    doorType === 'Sliding (Sgl Panel)' ||
    doorType === 'Sliding (Bi-Part)' ||
    doorType === 'Sliding (Telescopic 2 Panel)'
  );
}

export function isBiPartSlidingType(doorType: DoorType): boolean {
  return doorType === 'Sliding (Bi-Part)';
}

export function isTelescopicSlidingType(doorType: DoorType): boolean {
  return doorType === 'Sliding (Telescopic 2 Panel)';
}

export function getAllowedMaterialsForDoorType(doorType: DoorType): DoorMaterial[] {
  const meta = getDoorTypeMeta(doorType);
  if (meta.allowedMaterials && meta.allowedMaterials.length > 0) {
    return meta.allowedMaterials;
  }
  return ['Timber', 'Fire', 'UPVC', 'Alu and glass', 'Frameless Glass', 'Acoustic'];
}

export function isDoubleActionType(doorType: DoorType): boolean {
  return (
    doorType === 'Single (Double Action)' ||
    doorType === 'Double (Double Action)'
  );
}

export function getDoorMaterialVisualStyle(material: DoorMaterial) {
  switch (material) {
    case 'Timber':
      return {
        leaf: '#EADBC8',
        grain: '#CEB494',
        stroke: '#7C6246',
        frame: '#D6C4AD',
        frameStroke: '#5C4630',
        isGlazed: false,
        isFrameless: false,
        hasFireCore: false,
        hasAcousticSeal: false,
      };
    case 'Fire':
      return {
        leaf: '#DFC5A7',
        grain: '#C49F77',
        stroke: '#7C2D12',
        frame: '#CBD5E1',
        frameStroke: '#475569',
        isGlazed: false,
        isFrameless: false,
        hasFireCore: true,
        hasAcousticSeal: false,
      };
    case 'UPVC':
      return {
        leaf: '#F8FAFC',
        grain: '#E2E8F0',
        stroke: '#475569',
        frame: '#FFFFFF',
        frameStroke: '#334155',
        isGlazed: false,
        isFrameless: false,
        hasFireCore: false,
        hasAcousticSeal: false,
      };
    case 'Alu and glass':
      return {
        leaf: '#E0F2FE',
        grain: '#BAE6FD',
        stroke: '#334155',
        frame: '#475569',
        frameStroke: '#1E293B',
        isGlazed: true,
        isFrameless: false,
        hasFireCore: false,
        hasAcousticSeal: false,
      };
    case 'Frameless Glass':
      return {
        leaf: '#ECFEFF',
        grain: '#A5F3FC',
        stroke: '#0E7490',
        frame: 'transparent',
        frameStroke: '#64748B',
        isGlazed: true,
        isFrameless: true,
        hasFireCore: false,
        hasAcousticSeal: false,
      };
    case 'Acoustic':
      return {
        leaf: '#D7CEC2',
        grain: '#B8A997',
        stroke: '#44403C',
        frame: '#94A3B8',
        frameStroke: '#334155',
        isGlazed: false,
        isFrameless: false,
        hasFireCore: false,
        hasAcousticSeal: true,
      };
  }
}

export function normalizeDoorMaterial(raw: string | undefined): DoorMaterial {
  switch (raw) {
    case 'Timber':
    case 'Solid Core Timber':
      return 'Timber';
    case 'Fire':
    case 'FD30 Fire Timber':
    case 'FD60 Fire Timber':
    case 'Hollow Metal Steel':
      return 'Fire';
    case 'UPVC':
      return 'UPVC';
    case 'Alu and glass':
    case 'Aluminium Glazed':
      return 'Alu and glass';
    case 'Frameless Glass':
      return 'Frameless Glass';
    case 'Acoustic':
    case 'Acoustic Timber 44dB':
      return 'Acoustic';
    default:
      return 'Timber';
  }
}

export function normalizeDoorType(
  rawType: string | undefined,
  handing?: DoorHanding
): DoorType {
  if (
    rawType === 'Single' ||
    rawType === 'Double (EQ)' ||
    rawType === 'Double (1,5)' ||
    rawType === 'Single (Double Action)' ||
    rawType === 'Double (Double Action)' ||
    rawType === 'Sliding (Sgl Panel)' ||
    rawType === 'Sliding (Bi-Part)' ||
    rawType === 'Sliding (Telescopic 2 Panel)'
  ) {
    return rawType;
  }
  return handing === 'Double' ? 'Double (EQ)' : 'Single';
}

export function normalizeDoorSpec(raw: Partial<DoorSpec> & { id: string }): DoorSpec {
  const doorType = normalizeDoorType(raw.doorType, raw.handing);
  const rawMaterial = normalizeDoorMaterial(raw.doorMaterial);
  const allowedMaterials = getAllowedMaterialsForDoorType(doorType);
  const doorMaterial = allowedMaterials.includes(rawMaterial)
    ? rawMaterial
    : allowedMaterials[0];
  const handing: DoorHanding = isDoubleLeafType(doorType)
    ? 'Double'
    : raw.handing && raw.handing !== 'Double'
    ? raw.handing
    : 'LH';

  return {
    id: raw.id,
    doorNumber: raw.doorNumber || 'D-101',
    typeMark: raw.typeMark || 'TM-STD',
    location: raw.location || 'Unspecified Location',
    level: raw.level || 'Ground',
    doorType,
    handing,
    width: typeof raw.width === 'number' ? raw.width : getDoorTypeMeta(doorType).defaultWidth,
    height: typeof raw.height === 'number' ? raw.height : getDoorTypeMeta(doorType).defaultHeight,
    finish: raw.finish || 'Satin Stainless Steel (SSS)',
    ironmongerySetId: raw.ironmongerySetId ?? '',
    doorMaterial,
    customItems: raw.customItems
      ? raw.customItems.map((i) => ({ ...i, catalogId: normalizeCatalogId(i.catalogId) }))
      : null,
    notes: raw.notes,
  };
}

export interface BoqRow {
  catalogId: string;
  code: string;
  name: string;
  category: string;
  finish: HardwareFinish;
  finishCode: string;
  totalQuantity: number;
  unit: string;
  doorCount: number;
}

export function computeBillOfQuantities(
  doors: DoorSpec[],
  sets: IronmongerySet[],
  catalog: HardwareCatalogItem[] = HARDWARE_CATALOG
): BoqRow[] {
  const map = new Map<string, BoqRow>();

  for (const door of doors) {
    const items = resolveDoorItems(door, sets);
    const finishMeta = getFinishMeta(door.finish);

    for (const item of items) {
      const cat = getCatalogItem(item.catalogId, catalog);
      if (!cat) continue;
      const key = `${cat.id}__${door.finish}`;
      const existing = map.get(key);
      if (existing) {
        existing.totalQuantity += item.quantity;
        existing.doorCount += 1;
      } else {
        map.set(key, {
          catalogId: cat.id,
          code: cat.code,
          name: cat.name,
          category: cat.category,
          finish: door.finish,
          finishCode: finishMeta.shortCode,
          totalQuantity: item.quantity,
          unit: cat.unit,
          doorCount: 1,
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (a.code !== b.code) return a.code.localeCompare(b.code);
    return a.finishCode.localeCompare(b.finishCode);
  });
}

export interface ConsolidatedBomRow {
  catalogId: string;
  code: string;
  name: string;
  category: string;
  totalQuantity: number;
  unit: string;
  doorCount: number;
  finishesSummary: string;
  setCodesSummary: string;
  doorNumbers: string[];
}

export function computeConsolidatedBom(
  doors: DoorSpec[],
  sets: IronmongerySet[],
  catalog: HardwareCatalogItem[] = HARDWARE_CATALOG
): ConsolidatedBomRow[] {
  interface Accum {
    catalogId: string;
    code: string;
    name: string;
    category: string;
    totalQuantity: number;
    unit: string;
    doorIds: Set<string>;
    doorNumbers: Set<string>;
    setCodes: Set<string>;
    finishQty: Map<string, number>;
  }

  const map = new Map<string, Accum>();

  for (const door of doors) {
    const items = resolveDoorItems(door, sets);
    const finishMeta = getFinishMeta(door.finish);
    const setObj = getIronmongerySet(door.ironmongerySetId, sets);
    const setCode = door.customItems?.length
      ? `${setObj?.code || 'CUSTOM'}*`
      : setObj?.code || 'UNASSIGNED';

    for (const item of items) {
      const cat = getCatalogItem(item.catalogId, catalog);
      if (!cat) continue;

      let acc = map.get(cat.id);
      if (!acc) {
        acc = {
          catalogId: cat.id,
          code: cat.code,
          name: cat.name,
          category: cat.category,
          totalQuantity: 0,
          unit: cat.unit,
          doorIds: new Set<string>(),
          doorNumbers: new Set<string>(),
          setCodes: new Set<string>(),
          finishQty: new Map<string, number>(),
        };
        map.set(cat.id, acc);
      }

      acc.totalQuantity += item.quantity;
      acc.doorIds.add(door.id);
      acc.doorNumbers.add(door.doorNumber);
      acc.setCodes.add(setCode);
      acc.finishQty.set(
        finishMeta.shortCode,
        (acc.finishQty.get(finishMeta.shortCode) || 0) + item.quantity
      );
    }
  }

  return Array.from(map.values())
    .map((acc) => ({
      catalogId: acc.catalogId,
      code: acc.code,
      name: acc.name,
      category: acc.category,
      totalQuantity: acc.totalQuantity,
      unit: acc.unit,
      doorCount: acc.doorIds.size,
      finishesSummary: Array.from(acc.finishQty.entries())
        .map(([fc, qty]) => (acc.finishQty.size > 1 ? `${fc} (${qty})` : fc))
        .join(', '),
      setCodesSummary: Array.from(acc.setCodes).sort().join(', '),
      doorNumbers: Array.from(acc.doorNumbers),
    }))
    .sort((a, b) => a.code.localeCompare(b.code));
}

export function formatDoorDimensions(width: number, height: number): string {
  return `${width} × ${height} mm`;
}

export function createNewDoor(
  doors: DoorSpec[],
  sets: IronmongerySet[],
  preset?: { doorType?: DoorType; doorMaterial?: DoorMaterial }
): DoorSpec {
  const maxNum = doors.reduce((max, d) => {
    const match = d.doorNumber.match(/(\d+)$/);
    const num = match ? parseInt(match[1], 10) : 0;
    return num > max ? num : max;
  }, 100);

  const doorType: DoorType = preset?.doorType || 'Single';
  const doorMaterial: DoorMaterial = preset?.doorMaterial || 'Fire';
  const typeMeta = getDoorTypeMeta(doorType);
  const matMeta = DOOR_MATERIAL_META[doorMaterial];

  const recommendedSet =
    sets.find((s) => s.id === matMeta.recommendedSetId)?.id || sets[0]?.id || '';

  const nextNum = maxNum + 1;
  return {
    id: `door-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    doorNumber: `D-${nextNum}`,
    typeMark: `TM-${typeMeta.shortCode}-${matMeta.code}`,
    location: 'New Room / Corridor',
    level: 'Level 01',
    doorType,
    handing: typeMeta.defaultHanding,
    width: typeMeta.defaultWidth,
    height: typeMeta.defaultHeight,
    finish: 'Satin Stainless Steel (SSS)',
    ironmongerySetId: recommendedSet,
    doorMaterial,
  };
}
