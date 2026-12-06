import {
  DoorSpec,
  HardwareCatalogItem,
  IronmongerySet,
  ProjectInfo,
} from '../types/spec';
import {
  computeConsolidatedBom,
  getCatalogItem,
  getFinishMeta,
  getIronmongerySet,
  resolveDoorItems,
} from './scheduleHelpers';

export interface FieldDiff {
  field: string;
  before: string;
  after: string;
}

export interface HardwareItemDiff {
  catalogId: string;
  code: string;
  name: string;
  unit: string;
  status: 'added' | 'removed' | 'modified';
  beforeQty: number;
  afterQty: number;
  detail?: string;
}

export interface DoorRevisionChange {
  doorId: string;
  doorNumber: string;
  location: string;
  doorType: string;
  status: 'added' | 'removed' | 'modified';
  fieldChanges: FieldDiff[];
  hardwareChanges: HardwareItemDiff[];
  summary: string;
}

export interface SetRevisionChange {
  setId: string;
  code: string;
  name: string;
  status: 'added' | 'removed' | 'modified';
  fieldChanges: FieldDiff[];
  itemChanges: HardwareItemDiff[];
  summary: string;
}

export interface BomRevisionChange {
  catalogId: string;
  code: string;
  name: string;
  unit: string;
  beforeQty: number;
  afterQty: number;
  delta: number;
  status: 'added' | 'removed' | 'increased' | 'decreased';
}

export interface RevisionStateInput {
  project: ProjectInfo;
  doors: DoorSpec[];
  sets: IronmongerySet[];
  catalog: HardwareCatalogItem[];
}

export interface RevisionDiffResult {
  projectChanges: FieldDiff[];
  doorChanges: DoorRevisionChange[];
  setChanges: SetRevisionChange[];
  bomChanges: BomRevisionChange[];
  counts: {
    projectFieldsChanged: number;
    doorsAdded: number;
    doorsRemoved: number;
    doorsModified: number;
    setsAdded: number;
    setsRemoved: number;
    setsModified: number;
    bomLinesChanged: number;
    totalChanges: number;
  };
}

function diffHardwareLists(
  beforeItems: { catalogId: string; quantity: number; placement?: { anchorX: number; anchorY: number; scale?: number } }[],
  afterItems: { catalogId: string; quantity: number; placement?: { anchorX: number; anchorY: number; scale?: number } }[],
  fromCatalog: HardwareCatalogItem[],
  toCatalog: HardwareCatalogItem[]
): HardwareItemDiff[] {
  const beforeMap = new Map(beforeItems.map((i) => [i.catalogId, i]));
  const afterMap = new Map(afterItems.map((i) => [i.catalogId, i]));
  const allIds = Array.from(new Set([...beforeMap.keys(), ...afterMap.keys()]));
  const diffs: HardwareItemDiff[] = [];

  for (const id of allIds) {
    const b = beforeMap.get(id);
    const a = afterMap.get(id);
    const cat = getCatalogItem(id, toCatalog) || getCatalogItem(id, fromCatalog);
    const code = cat?.code || id;
    const name = cat?.name || id;
    const unit = cat?.unit || 'ea';

    if (!b && a) {
      diffs.push({
        catalogId: id,
        code,
        name,
        unit,
        status: 'added',
        beforeQty: 0,
        afterQty: a.quantity,
        detail: `Added ${a.quantity} ${unit}`,
      });
    } else if (b && !a) {
      diffs.push({
        catalogId: id,
        code,
        name,
        unit,
        status: 'removed',
        beforeQty: b.quantity,
        afterQty: 0,
        detail: `Removed ${b.quantity} ${unit}`,
      });
    } else if (b && a) {
      const qtyChanged = b.quantity !== a.quantity;
      const bPlace = b.placement ? `${b.placement.anchorX},${b.placement.anchorY},${b.placement.scale ?? 1}` : 'auto';
      const aPlace = a.placement ? `${a.placement.anchorX},${a.placement.anchorY},${a.placement.scale ?? 1}` : 'auto';
      const placeChanged = bPlace !== aPlace;

      if (qtyChanged || placeChanged) {
        const parts: string[] = [];
        if (qtyChanged) parts.push(`Qty ${b.quantity} → ${a.quantity} ${unit}`);
        if (placeChanged) parts.push('Placement updated');
        diffs.push({
          catalogId: id,
          code,
          name,
          unit,
          status: 'modified',
          beforeQty: b.quantity,
          afterQty: a.quantity,
          detail: parts.join(' · '),
        });
      }
    }
  }

  return diffs.sort((x, y) => x.code.localeCompare(y.code));
}

export function compareRevisions(
  fromState: RevisionStateInput,
  toState: RevisionStateInput
): RevisionDiffResult {
  // 1. Project Metadata Changes
  const projectFields: { key: keyof ProjectInfo; label: string }[] = [
    { key: 'projectName', label: 'Project Name' },
    { key: 'projectReference', label: 'Project Reference' },
    { key: 'location', label: 'Location' },
    { key: 'architectName', label: 'Architect Name' },
    { key: 'revisionDate', label: 'Revision Date' },
    { key: 'estimatedStartDate', label: 'Estimated Start Date' },
    { key: 'estimatedSupplyDate', label: 'Estimated Supply Date' },
  ];

  const projectChanges: FieldDiff[] = [];
  for (const pf of projectFields) {
    const before = fromState.project[pf.key] || '—';
    const after = toState.project[pf.key] || '—';
    if (before !== after) {
      projectChanges.push({ field: pf.label, before, after });
    }
  }

  // 2. Door Schedule Changes
  const fromDoorById = new Map(fromState.doors.map((d) => [d.id, d]));
  const toDoorById = new Map(toState.doors.map((d) => [d.id, d]));
  const doorChanges: DoorRevisionChange[] = [];

  for (const toDoor of toState.doors) {
    const fromDoor = fromDoorById.get(toDoor.id);
    if (!fromDoor) {
      const toItems = resolveDoorItems(toDoor, toState.sets);
      const setObj = getIronmongerySet(toDoor.ironmongerySetId, toState.sets);
      doorChanges.push({
        doorId: toDoor.id,
        doorNumber: toDoor.doorNumber,
        location: toDoor.location,
        doorType: toDoor.doorType,
        status: 'added',
        fieldChanges: [],
        hardwareChanges: toItems.map((item) => {
          const cat = getCatalogItem(item.catalogId, toState.catalog);
          return {
            catalogId: item.catalogId,
            code: cat?.code || item.catalogId,
            name: cat?.name || item.catalogId,
            unit: cat?.unit || 'ea',
            status: 'added',
            beforeQty: 0,
            afterQty: item.quantity,
            detail: `Added ${item.quantity} ${cat?.unit || 'ea'}`,
          };
        }),
        summary: `New door added (${toDoor.doorType}, ${toDoor.doorMaterial}, ${setObj?.code || 'Unassigned'})`,
      });
      continue;
    }

    const fieldChanges: FieldDiff[] = [];
    const checkField = (label: string, before: string, after: string) => {
      if (before !== after) fieldChanges.push({ field: label, before, after });
    };

    checkField('Door Number', fromDoor.doorNumber, toDoor.doorNumber);
    checkField('Type Mark', fromDoor.typeMark, toDoor.typeMark);
    checkField('Level', fromDoor.level, toDoor.level);
    checkField('Location', fromDoor.location, toDoor.location);
    checkField('Door Type', fromDoor.doorType, toDoor.doorType);
    checkField('Handing', fromDoor.handing, toDoor.handing);
    checkField(
      'Dimensions',
      `${fromDoor.width}×${fromDoor.height}mm`,
      `${toDoor.width}×${toDoor.height}mm`
    );
    checkField('Material', fromDoor.doorMaterial, toDoor.doorMaterial);
    checkField(
      'Finish',
      getFinishMeta(fromDoor.finish).shortCode,
      getFinishMeta(toDoor.finish).shortCode
    );

    const fromSet = getIronmongerySet(fromDoor.ironmongerySetId, fromState.sets);
    const toSet = getIronmongerySet(toDoor.ironmongerySetId, toState.sets);
    checkField(
      'Ironmongery Set',
      fromSet ? `${fromSet.code}` : 'Unassigned',
      toSet ? `${toSet.code}` : 'Unassigned'
    );
    checkField('Notes', fromDoor.notes || '—', toDoor.notes || '—');

    const beforeItems = resolveDoorItems(fromDoor, fromState.sets);
    const afterItems = resolveDoorItems(toDoor, toState.sets);
    const hardwareChanges = diffHardwareLists(
      beforeItems,
      afterItems,
      fromState.catalog,
      toState.catalog
    );

    if (fieldChanges.length > 0 || hardwareChanges.length > 0) {
      const parts: string[] = [];
      if (fieldChanges.length > 0) {
        parts.push(
          fieldChanges.map((fc) => `${fc.field}: ${fc.before} → ${fc.after}`).join('; ')
        );
      }
      if (hardwareChanges.length > 0) {
        parts.push(
          hardwareChanges
            .map((hc) =>
              hc.status === 'added'
                ? `+${hc.afterQty}× ${hc.code}`
                : hc.status === 'removed'
                ? `-${hc.beforeQty}× ${hc.code}`
                : `${hc.code} (${hc.detail})`
            )
            .join(', ')
        );
      }

      doorChanges.push({
        doorId: toDoor.id,
        doorNumber: toDoor.doorNumber,
        location: toDoor.location,
        doorType: toDoor.doorType,
        status: 'modified',
        fieldChanges,
        hardwareChanges,
        summary: parts.join(' | '),
      });
    }
  }

  for (const fromDoor of fromState.doors) {
    if (!toDoorById.has(fromDoor.id)) {
      const fromItems = resolveDoorItems(fromDoor, fromState.sets);
      doorChanges.push({
        doorId: fromDoor.id,
        doorNumber: fromDoor.doorNumber,
        location: fromDoor.location,
        doorType: fromDoor.doorType,
        status: 'removed',
        fieldChanges: [],
        hardwareChanges: fromItems.map((item) => {
          const cat = getCatalogItem(item.catalogId, fromState.catalog);
          return {
            catalogId: item.catalogId,
            code: cat?.code || item.catalogId,
            name: cat?.name || item.catalogId,
            unit: cat?.unit || 'ea',
            status: 'removed',
            beforeQty: item.quantity,
            afterQty: 0,
            detail: `Removed ${item.quantity} ${cat?.unit || 'ea'}`,
          };
        }),
        summary: `Door removed from schedule (${fromDoor.doorType}, ${fromDoor.doorMaterial})`,
      });
    }
  }

  // 3. Hardware Set Changes
  const fromSetById = new Map(fromState.sets.map((s) => [s.id, s]));
  const toSetById = new Map(toState.sets.map((s) => [s.id, s]));
  const setChanges: SetRevisionChange[] = [];

  for (const toSet of toState.sets) {
    const fromSet = fromSetById.get(toSet.id);
    if (!fromSet) {
      setChanges.push({
        setId: toSet.id,
        code: toSet.code,
        name: toSet.name,
        status: 'added',
        fieldChanges: [],
        itemChanges: toSet.items.map((item) => {
          const cat = getCatalogItem(item.catalogId, toState.catalog);
          return {
            catalogId: item.catalogId,
            code: cat?.code || item.catalogId,
            name: cat?.name || item.catalogId,
            unit: cat?.unit || 'ea',
            status: 'added',
            beforeQty: 0,
            afterQty: item.quantity,
          };
        }),
        summary: `New ironmongery set created with ${toSet.items.length} component(s)`,
      });
      continue;
    }

    const fieldChanges: FieldDiff[] = [];
    if (fromSet.code !== toSet.code) {
      fieldChanges.push({ field: 'Set Code', before: fromSet.code, after: toSet.code });
    }
    if (fromSet.name !== toSet.name) {
      fieldChanges.push({ field: 'Set Title', before: fromSet.name, after: toSet.name });
    }
    if ((fromSet.description || '') !== (toSet.description || '')) {
      fieldChanges.push({
        field: 'Description',
        before: fromSet.description || '—',
        after: toSet.description || '—',
      });
    }

    const itemChanges = diffHardwareLists(
      fromSet.items,
      toSet.items,
      fromState.catalog,
      toState.catalog
    );

    if (fieldChanges.length > 0 || itemChanges.length > 0) {
      const summaryParts: string[] = [];
      if (fieldChanges.length > 0) {
        summaryParts.push(
          fieldChanges.map((fc) => `${fc.field}: ${fc.before} → ${fc.after}`).join('; ')
        );
      }
      if (itemChanges.length > 0) {
        summaryParts.push(
          itemChanges
            .map((ic) =>
              ic.status === 'added'
                ? `+${ic.afterQty}× ${ic.code}`
                : ic.status === 'removed'
                ? `-${ic.beforeQty}× ${ic.code}`
                : `${ic.code}: ${ic.detail}`
            )
            .join(', ')
        );
      }
      setChanges.push({
        setId: toSet.id,
        code: toSet.code,
        name: toSet.name,
        status: 'modified',
        fieldChanges,
        itemChanges,
        summary: summaryParts.join(' | '),
      });
    }
  }

  for (const fromSet of fromState.sets) {
    if (!toSetById.has(fromSet.id)) {
      setChanges.push({
        setId: fromSet.id,
        code: fromSet.code,
        name: fromSet.name,
        status: 'removed',
        fieldChanges: [],
        itemChanges: fromSet.items.map((item) => {
          const cat = getCatalogItem(item.catalogId, fromState.catalog);
          return {
            catalogId: item.catalogId,
            code: cat?.code || item.catalogId,
            name: cat?.name || item.catalogId,
            unit: cat?.unit || 'ea',
            status: 'removed',
            beforeQty: item.quantity,
            afterQty: 0,
          };
        }),
        summary: `Ironmongery set deleted`,
      });
    }
  }

  // 4. Consolidated BOM Variance (Additions / Reductions / Returns)
  const fromBom = computeConsolidatedBom(
    fromState.doors,
    fromState.sets,
    fromState.catalog
  );
  const toBom = computeConsolidatedBom(
    toState.doors,
    toState.sets,
    toState.catalog
  );
  const fromBomMap = new Map(fromBom.map((r) => [r.catalogId, r]));
  const toBomMap = new Map(toBom.map((r) => [r.catalogId, r]));
  const allBomIds = Array.from(new Set([...fromBomMap.keys(), ...toBomMap.keys()]));

  const bomChanges: BomRevisionChange[] = [];
  for (const cid of allBomIds) {
    const b = fromBomMap.get(cid);
    const a = toBomMap.get(cid);
    const beforeQty = b?.totalQuantity || 0;
    const afterQty = a?.totalQuantity || 0;
    const delta = afterQty - beforeQty;
    if (delta === 0) continue;

    bomChanges.push({
      catalogId: cid,
      code: a?.code || b?.code || cid,
      name: a?.name || b?.name || cid,
      unit: a?.unit || b?.unit || 'ea',
      beforeQty,
      afterQty,
      delta,
      status:
        beforeQty === 0
          ? 'added'
          : afterQty === 0
          ? 'removed'
          : delta > 0
          ? 'increased'
          : 'decreased',
    });
  }

  bomChanges.sort((x, y) => x.code.localeCompare(y.code));

  const doorsAdded = doorChanges.filter((d) => d.status === 'added').length;
  const doorsRemoved = doorChanges.filter((d) => d.status === 'removed').length;
  const doorsModified = doorChanges.filter((d) => d.status === 'modified').length;
  const setsAdded = setChanges.filter((s) => s.status === 'added').length;
  const setsRemoved = setChanges.filter((s) => s.status === 'removed').length;
  const setsModified = setChanges.filter((s) => s.status === 'modified').length;

  return {
    projectChanges,
    doorChanges,
    setChanges,
    bomChanges,
    counts: {
      projectFieldsChanged: projectChanges.length,
      doorsAdded,
      doorsRemoved,
      doorsModified,
      setsAdded,
      setsRemoved,
      setsModified,
      bomLinesChanged: bomChanges.length,
      totalChanges:
        projectChanges.length + doorChanges.length + setChanges.length,
    },
  };
}
