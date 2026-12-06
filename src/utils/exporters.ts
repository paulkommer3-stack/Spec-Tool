import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { HARDWARE_CATALOG } from '../data/catalog';
import {
  DoorSpec,
  HardwareCatalogItem,
  IronmongerySet,
  ProjectInfo,
  ReportSectionId,
} from '../types/spec';
import {
  computeConsolidatedBom,
  getCatalogItem,
  getFinishMeta,
  getIronmongerySet,
  resolveDoorItems,
} from './scheduleHelpers';
import { getProductThumbnailDataUrl } from './productThumbnails';
import {
  getRepresentativeDoorForSet,
  renderDoorElevationDataUrl,
} from './doorElevationRenderer';
import { RevisionDiffResult } from './revisionDiff';

export interface ExportReportOptions {
  sections?: ReportSectionId[];
  revisionComparison?: {
    fromLabel: string;
    toLabel: string;
    diff: RevisionDiffResult;
  };
}

const DEFAULT_SECTIONS: ReportSectionId[] = [
  'door-index',
  'sets-visualized',
  'consolidated-bom',
];

function resolvePdfThumb(cat: HardwareCatalogItem | undefined): {
  dataUrl: string;
  format: 'PNG' | 'JPEG';
} | null {
  if (!cat) return null;
  if (cat.customImageUrl) {
    if (
      cat.customImageUrl.startsWith('data:image/jpeg') ||
      cat.customImageUrl.startsWith('data:image/jpg')
    ) {
      return { dataUrl: cat.customImageUrl, format: 'JPEG' };
    }
    if (cat.customImageUrl.startsWith('data:image/png')) {
      return { dataUrl: cat.customImageUrl, format: 'PNG' };
    }
  }
  const fallback = getProductThumbnailDataUrl(cat.visualType);
  return fallback ? { dataUrl: fallback, format: 'PNG' } : null;
}

function sanitizeFileName(name: string): string {
  return (
    name
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Door_Hardware_Schedule'
  );
}

function getFileSuffix(sections: ReportSectionId[]): string {
  if (sections.length === 1) {
    switch (sections[0]) {
      case 'door-index':
        return 'Door_Index';
      case 'sets-visualized':
        return 'Hardware_Sets_Visualized';
      case 'consolidated-bom':
        return 'Consolidated_BOM';
      case 'revision-comparison':
        return 'Revision_Comparison';
    }
  }
  return 'Hardware_Schedule';
}

export function exportScheduleToPdf(
  project: ProjectInfo,
  doors: DoorSpec[],
  sets: IronmongerySet[],
  catalog: HardwareCatalogItem[] = HARDWARE_CATALOG,
  options?: ExportReportOptions
): void {
  const sections =
    options?.sections && options.sections.length > 0
      ? options.sections
      : DEFAULT_SECTIONS;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 12; // printable width = 186mm

  const reportTitle =
    sections.length === 1
      ? sections[0] === 'door-index'
        ? 'ARCHITECTURAL DOOR INDEX'
        : sections[0] === 'sets-visualized'
        ? 'HARDWARE SETS & VISUALIZED DOOR ELEVATIONS'
        : sections[0] === 'consolidated-bom'
        ? 'CONSOLIDATED BILL OF MATERIALS'
        : 'REVISION COMPARISON REPORT'
      : 'DOOR HARDWARE & IRONMONGERY SCHEDULE';

  // Header Architectural Title Block
  doc.setFillColor(15, 23, 42);
  doc.rect(margin, 12, pageWidth - margin * 2, 14, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(reportTitle, margin + 4, 20.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`REF: ${project.projectReference || '—'}`, pageWidth - margin - 4, 20.5, {
    align: 'right',
  });

  // Project Metadata Grid (4 cols totaling 186mm)
  autoTable(doc, {
    startY: 28,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2.2,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 32 },
      1: { cellWidth: 61 },
      2: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 34 },
      3: { cellWidth: 59 },
    },
    body: [
      [
        'Project Name',
        project.projectName || '—',
        'Project Reference',
        project.projectReference || '—',
      ],
      [
        'Location',
        project.location || '—',
        'Architect Name',
        project.architectName || '—',
      ],
      [
        'Revision Date',
        project.revisionDate || '—',
        'Est. Start Date',
        project.estimatedStartDate || '—',
      ],
      [
        'Est. Supply Date',
        project.estimatedSupplyDate || '—',
        'Schedule Summary',
        `${doors.length} Doors · ${sets.length} Ironmongery Sets`,
      ],
    ],
  });

  let cursorY =
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;
  let sectionNum = 1;

  const startSectionHeader = (title: string, minSpaceNeeded = 45) => {
    if (cursorY > pageHeight - minSpaceNeeded) {
      doc.addPage();
      cursorY = 17;
    }
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(`${sectionNum}. ${title}`, margin, cursorY);
    sectionNum += 1;
    cursorY += 4;
  };

  // ================= 1. DOOR INDEX =================
  if (sections.includes('door-index')) {
    startSectionHeader('Door Index', 55);

    const doorRows = doors.map((door) => {
      const set = getIronmongerySet(door.ironmongerySetId, sets);
      const items = resolveDoorItems(door, sets);
      const totalUnits = items.reduce((s, i) => s + i.quantity, 0);
      const finishMeta = getFinishMeta(door.finish);
      const setDisplay = door.customItems?.length
        ? `${set?.code || 'CUSTOM'}*`
        : set
        ? `${set.code} — ${set.name}`
        : '—';

      return [
        door.doorNumber,
        door.typeMark,
        door.level,
        door.location,
        `${door.doorType} (${door.handing})`,
        `${door.width}×${door.height}`,
        door.doorMaterial,
        finishMeta.shortCode,
        setDisplay,
        totalUnits,
      ];
    });

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin },
      head: [
        [
          'Door',
          'Type',
          'Level',
          'Location',
          'Door Type / Hand',
          'Size (mm)',
          'Material',
          'Fin.',
          'Hardware Set',
          'Units',
        ],
      ],
      body: doorRows,
      theme: 'grid',
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7,
        cellPadding: 1.8,
      },
      styles: {
        font: 'helvetica',
        fontSize: 6.8,
        cellPadding: 1.8,
        textColor: [15, 23, 42],
        lineColor: [203, 213, 225],
        lineWidth: 0.15,
        valign: 'middle',
        overflow: 'linebreak',
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 13 },
        1: { cellWidth: 15 },
        2: { cellWidth: 14 },
        3: { cellWidth: 28 },
        4: { cellWidth: 25 },
        5: { halign: 'right', cellWidth: 18 },
        6: { cellWidth: 21 },
        7: { halign: 'center', cellWidth: 9 },
        8: { cellWidth: 33 },
        9: { halign: 'right', fontStyle: 'bold', cellWidth: 10 },
      },
    });

    cursorY =
      (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;
  }

  // ================= 2. HARDWARE SET + VISUALIZED DOOR =================
  if (sections.includes('sets-visualized')) {
    if (sectionNum > 1) {
      doc.addPage();
      cursorY = 17;
    }

    const printableW = pageWidth - margin * 2; // 186mm

    sets.forEach((set, setIdx) => {
      // Every hardware set starts on a dedicated new page (first set shares Page 1 only if it is the first section)
      if (setIdx > 0) {
        doc.addPage();
        cursorY = 17;
      }

      if (setIdx === 0) {
        startSectionHeader('Hardware Sets & Visualized Door Elevations', 60);
      } else {
        doc.setTextColor(100, 116, 139);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.text(
          `${sectionNum - 1}. Hardware Sets & Visualized Door Elevations (Set ${setIdx + 1} of ${sets.length})`,
          margin,
          cursorY
        );
        cursorY += 5;
      }

      const assignedDoors = doors.filter((d) => d.ironmongerySetId === set.id);
      const repDoor = getRepresentativeDoorForSet(
        set.id,
        set.code,
        set.name,
        set.items,
        doors,
        catalog
      );

      // Set Header Banner (full printable width)
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(203, 213, 225);
      doc.rect(margin, cursorY, printableW, 13, 'FD');

      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.text(`${set.code} — ${set.name}`, margin + 3, cursorY + 5.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      const assignedLabel =
        assignedDoors.length > 0
          ? `Assigned Doors: ${assignedDoors.map((d) => d.doorNumber).join(', ')}`
          : `Representative Preview: ${repDoor.doorType} · ${repDoor.doorMaterial}`;
      doc.text(assignedLabel, margin + 3, cursorY + 10.2, {
        maxWidth: printableW - 6,
      });

      cursorY += 15.5;

      // Detailed Architectural Door Elevation Visualizer ABOVE the Hardware Set Table
      const doorImgW = setIdx === 0 && sectionNum === 2 ? 156 : 182;
      const doorImgH = Number(((doorImgW * 390) / 640).toFixed(2)); // 640:390 aspect ratio
      const doorImgX = margin + (printableW - doorImgW) / 2;
      const doorImgData = renderDoorElevationDataUrl(repDoor, set.items, catalog);

      doc.setDrawColor(203, 213, 225);
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, cursorY, printableW, doorImgH + 3, 'FD');

      if (doorImgData) {
        doc.addImage(
          doorImgData,
          'PNG',
          doorImgX,
          cursorY + 1.5,
          doorImgW,
          doorImgH
        );
      }

      cursorY += doorImgH + 6.5;

      // Hardware Set Table BELOW the Visualizer (full printable width = 186mm)
      const thumbs: ({ dataUrl: string; format: 'PNG' | 'JPEG' } | null)[] = [];
      const rows =
        set.items.length === 0
          ? [['', '—', 'No hardware items assigned', 0, '—', '—']]
          : set.items.map((item) => {
              const cat = getCatalogItem(item.catalogId, catalog);
              thumbs.push(resolvePdfThumb(cat));
              return [
                '',
                cat?.code || item.catalogId,
                cat ? cat.name : 'Unknown Item',
                item.quantity,
                cat?.unit || 'ea',
                item.notes || '—',
              ];
            });

      autoTable(doc, {
        startY: cursorY,
        margin: { left: margin, right: margin },
        head: [['Img', 'Code', 'Component Description', 'Qty', 'Unit', 'Notes']],
        body: rows,
        theme: 'grid',
        headStyles: {
          fillColor: [30, 41, 59],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 7.2,
          cellPadding: 1.8,
        },
        styles: {
          font: 'helvetica',
          fontSize: 7,
          cellPadding: 1.8,
          textColor: [15, 23, 42],
          lineColor: [203, 213, 225],
          lineWidth: 0.15,
          valign: 'middle',
          minCellHeight: 10.5,
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
        columnStyles: {
          0: { cellWidth: 12, halign: 'center' },
          1: { fontStyle: 'bold', cellWidth: 20 },
          2: { cellWidth: 84 },
          3: { halign: 'right', fontStyle: 'bold', cellWidth: 12 },
          4: { halign: 'center', cellWidth: 12 },
          5: { cellWidth: 46 },
        },
        didDrawCell: (data) => {
          if (data.section === 'body' && data.column.index === 0) {
            const thumb = thumbs[data.row.index];
            if (thumb) {
              const imgSize = 8.2;
              const x = data.cell.x + (data.cell.width - imgSize) / 2;
              const y = data.cell.y + (data.cell.height - imgSize) / 2;
              doc.addImage(thumb.dataUrl, thumb.format, x, y, imgSize, imgSize);
            }
          }
        },
      });

      cursorY =
        (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
    });

    if (sets.length === 0) {
      startSectionHeader('Hardware Sets & Visualized Door Elevations', 40);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('No hardware sets defined.', margin, cursorY);
      cursorY += 8;
    }
  }

  // ================= 3. CONSOLIDATED BILL OF MATERIALS =================
  if (sections.includes('consolidated-bom')) {
    if (sections.includes('sets-visualized')) {
      doc.addPage();
      cursorY = 17;
    }
    startSectionHeader('Consolidated Bill of Materials (Duplicates Merged)', 55);

    const bomList = computeConsolidatedBom(doors, sets, catalog);
    const bomRows = bomList.map((row) => [
      '',
      row.code,
      row.name,
      row.finishesSummary,
      row.setCodesSummary,
      row.doorCount,
      row.totalQuantity,
      row.unit,
    ]);
    const bomThumbs = bomList.map((row) =>
      resolvePdfThumb(getCatalogItem(row.catalogId, catalog))
    );

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin },
      head: [['Image', 'Code', 'Component Description', 'Finishes', 'Sets', 'Doors', 'Total Qty', 'Unit']],
      body:
        bomRows.length > 0
          ? bomRows
          : [['', '—', 'No consolidated hardware items calculated', '—', '—', 0, 0, '—']],
      theme: 'grid',
      headStyles: {
        fillColor: [29, 78, 216],
        textColor: [255, 255, 255],
        fontSize: 7.2,
        cellPadding: 1.8,
      },
      styles: {
        fontSize: 7,
        cellPadding: 1.8,
        lineColor: [203, 213, 225],
        lineWidth: 0.15,
        valign: 'middle',
        minCellHeight: 11,
      },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center' },
        1: { fontStyle: 'bold', cellWidth: 18 },
        2: { cellWidth: 58 },
        3: { cellWidth: 28 },
        4: { cellWidth: 32 },
        5: { halign: 'right', cellWidth: 12 },
        6: { halign: 'right', fontStyle: 'bold', cellWidth: 15 },
        7: { halign: 'center', cellWidth: 11 },
      },
      didDrawCell: (data) => {
        if (data.section === 'body' && data.column.index === 0) {
          const thumb = bomThumbs[data.row.index];
          if (thumb) {
            const imgSize = 8.5;
            const x = data.cell.x + (data.cell.width - imgSize) / 2;
            const y = data.cell.y + (data.cell.height - imgSize) / 2;
            doc.addImage(thumb.dataUrl, thumb.format, x, y, imgSize, imgSize);
          }
        }
      },
    });

    cursorY =
      (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;
  }

  // ================= 4. REVISION COMPARISON =================
  if (sections.includes('revision-comparison') && options?.revisionComparison) {
    const { fromLabel, toLabel, diff } = options.revisionComparison;
    if (sectionNum > 1 && cursorY > pageHeight - 75) {
      doc.addPage();
      cursorY = 17;
    }
    startSectionHeader(`Revision Comparison (${fromLabel} → ${toLabel})`, 60);

    // Summary line
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Summary: ${diff.counts.projectFieldsChanged} Project updates · ${diff.counts.doorsAdded} Doors Added / ${diff.counts.doorsRemoved} Removed / ${diff.counts.doorsModified} Modified · ${diff.counts.bomLinesChanged} BOM Qty Adjustments`,
      margin,
      cursorY
    );
    cursorY += 5;

    if (diff.projectChanges.length > 0) {
      autoTable(doc, {
        startY: cursorY,
        margin: { left: margin, right: margin },
        head: [['Project Metadata Field', 'Previous', 'Revised']],
        body: diff.projectChanges.map((p) => [p.field, p.before, p.after]),
        theme: 'grid',
        headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontSize: 7.2 },
        styles: { fontSize: 7, cellPadding: 1.8 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 46 }, 1: { cellWidth: 70 }, 2: { cellWidth: 70 } },
      });
      cursorY =
        (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
    }

    if (diff.doorChanges.length > 0) {
      autoTable(doc, {
        startY: cursorY,
        margin: { left: margin, right: margin },
        head: [['Door', 'Location', 'Status', 'Schedule & Hardware Changes']],
        body: diff.doorChanges.map((d) => [
          d.doorNumber,
          d.location,
          d.status.toUpperCase(),
          d.summary,
        ]),
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontSize: 7.2 },
        styles: { fontSize: 6.9, cellPadding: 1.8, overflow: 'linebreak' },
        columnStyles: {
          0: { fontStyle: 'bold', cellWidth: 18 },
          1: { cellWidth: 38 },
          2: { fontStyle: 'bold', halign: 'center', cellWidth: 20 },
          3: { cellWidth: 110 },
        },
      });
      cursorY =
        (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
    }

    if (diff.setChanges.length > 0) {
      autoTable(doc, {
        startY: cursorY,
        margin: { left: margin, right: margin },
        head: [['Set Code', 'Set Name', 'Status', 'Component Changes']],
        body: diff.setChanges.map((s) => [
          s.code,
          s.name,
          s.status.toUpperCase(),
          s.summary,
        ]),
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontSize: 7.2 },
        styles: { fontSize: 6.9, cellPadding: 1.8, overflow: 'linebreak' },
        columnStyles: {
          0: { fontStyle: 'bold', cellWidth: 20 },
          1: { cellWidth: 40 },
          2: { fontStyle: 'bold', halign: 'center', cellWidth: 20 },
          3: { cellWidth: 106 },
        },
      });
      cursorY =
        (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
    }

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin },
      head: [['Code', 'Product Name (BOM Variance)', 'Prev Qty', 'New Qty', 'Net Change', 'Unit', 'Status']],
      body:
        diff.bomChanges.length > 0
          ? diff.bomChanges.map((b) => [
              b.code,
              b.name,
              b.beforeQty,
              b.afterQty,
              b.delta > 0 ? `+${b.delta}` : `${b.delta}`,
              b.unit,
              b.status.toUpperCase(),
            ])
          : [['—', 'No hardware quantity changes between revisions', 0, 0, '0', '—', 'UNCHANGED']],
      theme: 'grid',
      headStyles: { fillColor: [29, 78, 216], textColor: [255, 255, 255], fontSize: 7.2 },
      styles: { fontSize: 7, cellPadding: 1.8 },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 20 },
        1: { cellWidth: 74 },
        2: { halign: 'right', cellWidth: 18 },
        3: { halign: 'right', cellWidth: 18 },
        4: { halign: 'right', fontStyle: 'bold', cellWidth: 20 },
        5: { halign: 'center', cellWidth: 14 },
        6: { halign: 'center', fontStyle: 'bold', cellWidth: 22 },
      },
    });
  }

  // Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${project.projectName} · Ref: ${project.projectReference} · Rev: ${project.revisionDate}`,
      margin,
      pageHeight - 7
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 7, {
      align: 'right',
    });
  }

  const fileName = `${sanitizeFileName(
    project.projectReference || project.projectName
  )}_${getFileSuffix(sections)}.pdf`;
  doc.save(fileName);
}

export function exportScheduleToExcel(
  project: ProjectInfo,
  doors: DoorSpec[],
  sets: IronmongerySet[],
  catalog: HardwareCatalogItem[] = HARDWARE_CATALOG,
  options?: ExportReportOptions
): void {
  const sections =
    options?.sections && options.sections.length > 0
      ? options.sections
      : DEFAULT_SECTIONS;

  const wb = XLSX.utils.book_new();

  // Sheet 1: Project Info (always included as cover metadata)
  const projectSheetData = [
    ['DOOR HARDWARE SPECIFICATION — PROJECT OVERVIEW'],
    [],
    ['Field', 'Value'],
    ['Project Name', project.projectName],
    ['Project Reference', project.projectReference],
    ['Location', project.location],
    ['Architect Name', project.architectName],
    ['Revision Date', project.revisionDate],
    ['Estimated Start Date', project.estimatedStartDate],
    ['Estimated Supply Date', project.estimatedSupplyDate],
    [],
    ['Summary Metric', 'Count'],
    ['Total Scheduled Doors', doors.length],
    ['Active Ironmongery Sets', sets.length],
    [
      'Total Hardware Units',
      doors.reduce(
        (sum, d) => sum + resolveDoorItems(d, sets).reduce((s, i) => s + i.quantity, 0),
        0
      ),
    ],
  ];
  const wsProject = XLSX.utils.aoa_to_sheet(projectSheetData);
  wsProject['!cols'] = [{ wch: 26 }, { wch: 52 }];
  XLSX.utils.book_append_sheet(wb, wsProject, 'Project Info');

  // Door Index Sheet
  if (sections.includes('door-index')) {
    const doorHeader = [
      'Door Number',
      'Type Mark',
      'Location',
      'Level',
      'Door Type',
      'Handing',
      'Width (mm)',
      'Height (mm)',
      'Construction Material',
      'Finish',
      'Ironmongery Set',
      'Customized',
      'Total Units',
      'Hardware Items',
      'Notes',
    ];
    const doorData = doors.map((door) => {
      const set = getIronmongerySet(door.ironmongerySetId, sets);
      const items = resolveDoorItems(door, sets);
      const totalUnits = items.reduce((s, i) => s + i.quantity, 0);
      const itemSummary = items
        .map((item) => {
          const cat = getCatalogItem(item.catalogId, catalog);
          return cat ? `${item.quantity}x ${cat.code} (${cat.name})` : '';
        })
        .filter(Boolean)
        .join('; ');

      return [
        door.doorNumber,
        door.typeMark,
        door.location,
        door.level,
        door.doorType,
        door.handing,
        door.width,
        door.height,
        door.doorMaterial,
        door.finish,
        set ? `${set.code} — ${set.name}` : 'Unassigned',
        door.customItems && door.customItems.length > 0 ? 'Yes' : 'No',
        totalUnits,
        itemSummary,
        door.notes || '',
      ];
    });
    const wsDoors = XLSX.utils.aoa_to_sheet([doorHeader, ...doorData]);
    wsDoors['!cols'] = [
      { wch: 13 },
      { wch: 12 },
      { wch: 26 },
      { wch: 12 },
      { wch: 22 },
      { wch: 10 },
      { wch: 12 },
      { wch: 12 },
      { wch: 20 },
      { wch: 28 },
      { wch: 28 },
      { wch: 12 },
      { wch: 12 },
      { wch: 56 },
      { wch: 32 },
    ];
    XLSX.utils.book_append_sheet(wb, wsDoors, 'Door Index');
  }

  // Hardware Sets Sheet
  if (sections.includes('sets-visualized')) {
    const setHeader = [
      'Set Code',
      'Set Name',
      'Set Description',
      'Assigned Doors',
      'Item Code',
      'Component Name',
      'Category',
      'Qty per Door',
      'Unit',
      'Item Notes',
    ];
    const setData: (string | number)[][] = [];
    for (const set of sets) {
      const assigned = doors
        .filter((d) => d.ironmongerySetId === set.id)
        .map((d) => d.doorNumber)
        .join(', ');
      for (const item of set.items) {
        const cat = getCatalogItem(item.catalogId, catalog);
        setData.push([
          set.code,
          set.name,
          set.description,
          assigned || 'Unassigned',
          cat?.code || item.catalogId,
          cat?.name || 'Unknown',
          cat?.category || '',
          item.quantity,
          cat?.unit || 'ea',
          item.notes || '',
        ]);
      }
    }
    const wsSets = XLSX.utils.aoa_to_sheet([setHeader, ...setData]);
    wsSets['!cols'] = [
      { wch: 12 },
      { wch: 28 },
      { wch: 36 },
      { wch: 24 },
      { wch: 12 },
      { wch: 40 },
      { wch: 14 },
      { wch: 12 },
      { wch: 8 },
      { wch: 28 },
    ];
    XLSX.utils.book_append_sheet(wb, wsSets, 'Hardware Sets');
  }

  // Consolidated BOM Sheet (Duplicates Consolidated)
  if (sections.includes('consolidated-bom')) {
    const bomHeader = [
      'Item Code',
      'Component Name',
      'Category',
      'Finishes Breakdown',
      'Sets Included',
      'Doors Count',
      'Total Consolidated Qty',
      'Unit',
    ];
    const bomData = computeConsolidatedBom(doors, sets, catalog).map((row) => [
      row.code,
      row.name,
      row.category,
      row.finishesSummary,
      row.setCodesSummary,
      row.doorCount,
      row.totalQuantity,
      row.unit,
    ]);
    const wsBom = XLSX.utils.aoa_to_sheet([bomHeader, ...bomData]);
    wsBom['!cols'] = [
      { wch: 12 },
      { wch: 42 },
      { wch: 14 },
      { wch: 26 },
      { wch: 26 },
      { wch: 12 },
      { wch: 20 },
      { wch: 8 },
    ];
    XLSX.utils.book_append_sheet(wb, wsBom, 'Consolidated BOM');
  }

  // Revision Comparison Sheet
  if (sections.includes('revision-comparison') && options?.revisionComparison) {
    const { fromLabel, toLabel, diff } = options.revisionComparison;
    const rows: (string | number)[][] = [
      [`REVISION COMPARISON REPORT: ${fromLabel} → ${toLabel}`],
      [],
      ['SUMMARY METRIC', 'COUNT'],
      ['Project Field Changes', diff.counts.projectFieldsChanged],
      ['Doors Added', diff.counts.doorsAdded],
      ['Doors Removed', diff.counts.doorsRemoved],
      ['Doors Modified', diff.counts.doorsModified],
      ['Hardware Sets Added / Removed / Modified', `${diff.counts.setsAdded} / ${diff.counts.setsRemoved} / ${diff.counts.setsModified}`],
      ['BOM Quantity Variances', diff.counts.bomLinesChanged],
      [],
      ['DOOR SCHEDULE CHANGES'],
      ['Door No.', 'Location', 'Door Type', 'Change Status', 'Details & Hardware Changes'],
      ...diff.doorChanges.map((d) => [
        d.doorNumber,
        d.location,
        d.doorType,
        d.status.toUpperCase(),
        d.summary,
      ]),
      [],
      ['HARDWARE SET CHANGES'],
      ['Set Code', 'Set Name', 'Change Status', 'Details'],
      ...diff.setChanges.map((s) => [s.code, s.name, s.status.toUpperCase(), s.summary]),
      [],
      ['CONSOLIDATED BOM QUANTITY VARIANCES / RETURNS'],
      ['Item Code', 'Product Name', 'Previous Qty', 'Revised Qty', 'Net Change', 'Unit', 'Status'],
      ...diff.bomChanges.map((b) => [
        b.code,
        b.name,
        b.beforeQty,
        b.afterQty,
        b.delta,
        b.unit,
        b.status.toUpperCase(),
      ]),
    ];

    const wsRev = XLSX.utils.aoa_to_sheet(rows);
    wsRev['!cols'] = [
      { wch: 16 },
      { wch: 36 },
      { wch: 22 },
      { wch: 16 },
      { wch: 64 },
      { wch: 10 },
      { wch: 14 },
    ];
    XLSX.utils.book_append_sheet(wb, wsRev, 'Revision Changes');
  }

  const fileName = `${sanitizeFileName(
    project.projectReference || project.projectName
  )}_${getFileSuffix(sections)}.xlsx`;
  XLSX.writeFile(wb, fileName);
}
