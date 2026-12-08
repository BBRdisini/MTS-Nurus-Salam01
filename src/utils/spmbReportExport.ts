import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  describeActiveSpmbFilters,
  formatIndonesianDayAndDate,
  formatSpmbPaymentStatusLabel,
  formatSpmbSelectionLabel,
  neutralizeSpreadsheetCell,
  SpmbFilterableRecord,
  SpmbFilterCriteria,
  summarizeSpmbApplicants,
  toJakartaIsoDate,
} from './schoolLogic';

export interface SpmbReportRecord extends SpmbFilterableRecord {
  birthPlace?: string;
  birthDate?: string;
  documentsSummary?: string;
}

export interface SpmbReportExportOptions {
  applicants: SpmbReportRecord[];
  filters: SpmbFilterCriteria;
  waves: Array<{ id: string; title: string }>;
  schoolName?: string;
  schoolAddress?: string;
  printedBy?: string;
}

export interface FormattedSpmbReportRow {
  no: number;
  dayName: string;
  shortDate: string;
  dayAndDateLabel: string;
  regNumber: string;
  nisn: string;
  fullName: string;
  ttl: string;
  genderLabel: string;
  previousSchool: string;
  parentName: string;
  whatsapp: string;
  address: string;
  waveTitle: string;
  paymentLabel: string;
  paymentMethodLabel: string;
  paymentStatusLabel: string;
  selectionStatusLabel: string;
  convertedLabel: string;
}

export function buildSpmbReportRows(
  applicants: SpmbReportRecord[],
  waves: Array<{ id: string; title: string }> = []
): FormattedSpmbReportRow[] {
  return applicants.map((app, index) => {
    const dt = formatIndonesianDayAndDate(app.createdAt);
    const wave = waves.find((w) => w.id === app.waveId);
    const waveTitle = wave ? wave.title : app.waveId || '-';
    const paymentMethodLabel = app.paymentMethod.toUpperCase();
    const paymentStatusLabel = formatSpmbPaymentStatusLabel(app.paymentStatus);
    const selectionStatusLabel = formatSpmbSelectionLabel(app.selectionStatus);
    const ttl =
      app.birthPlace && app.birthDate && app.birthPlace !== '-'
        ? `${app.birthPlace}, ${app.birthDate}`
        : '-';

    return {
      no: index + 1,
      dayName: dt.dayName,
      shortDate: dt.shortDate,
      dayAndDateLabel: dt.fullLabel,
      regNumber: app.regNumber,
      nisn: app.nisn || '-',
      fullName: app.fullName,
      ttl,
      genderLabel: app.gender === 'P' ? 'Perempuan' : 'Laki-laki',
      previousSchool: app.previousSchool || '-',
      parentName: app.parentName || '-',
      whatsapp: app.whatsapp || '-',
      address: app.address || '-',
      waveTitle,
      paymentLabel: `${paymentMethodLabel} (${paymentStatusLabel})`,
      paymentMethodLabel,
      paymentStatusLabel,
      selectionStatusLabel,
      convertedLabel: app.convertedToStudent ? 'Sudah Aktif' : 'Belum Konversi',
    };
  });
}

export function exportSpmbReportPdf(options: SpmbReportExportOptions): string {
  const todayIso = toJakartaIsoDate();
  const todayIndo = formatIndonesianDayAndDate(todayIso);
  const schoolName = options.schoolName || 'MTs NU NURUSSALAM KUDUS';
  const schoolAddress =
    options.schoolAddress ||
    'JL. RAYA BESITO NO. 47 A RT. 4 RW. V, Kec. Gebog, Kab. Kudus, Prov. Jawa Tengah';
  const printedBy = options.printedBy || 'Admin / Panitia SPMB';
  const filterSummary = describeActiveSpmbFilters(options.filters, options.waves);
  const summary = summarizeSpmbApplicants(options.applicants);
  const rows = buildSpmbReportRows(options.applicants, options.waves);

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  // Top Header Kop Madrasah
  doc.setFillColor(6, 77, 50);
  doc.rect(0, 0, 297, 24, 'F');
  doc.setFillColor(200, 164, 77);
  doc.rect(0, 24, 297, 1.2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(schoolName, 12, 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`${schoolAddress} · NPSN: 20364157 · Akreditasi A`, 12, 15.5);
  doc.text(
    'LAPORAN DATA PENDAFTAR SPMB ONLINE TAHUN AJARAN 2027/2028',
    12,
    20.5
  );

  // Meta Info & Filter Box
  doc.setTextColor(16, 43, 63);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Ringkasan Laporan Pendaftar SPMB', 12, 32);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Dicetak pada: ${todayIndo.fullLabel} · Oleh: ${printedBy}`, 12, 37);
  doc.text(`Filter Aktif: ${filterSummary}`, 12, 42);
  doc.text(
    `Total: ${summary.total} Calon Siswa (L: ${summary.lakiLaki}, P: ${summary.perempuan}) · Lunas: ${summary.lunas} · Menunggu Bayar: ${summary.menungguBayar} · Lulus Seleksi: ${summary.lulusSeleksi} · Daftar Ulang: ${summary.daftarUlangSelesai}`,
    12,
    47
  );

  const tableBody =
    rows.length > 0
      ? rows.map((r) => [
          String(r.no),
          r.dayAndDateLabel,
          r.regNumber,
          `${r.fullName}\nNISN: ${r.nisn}`,
          r.genderLabel === 'Perempuan' ? 'P' : 'L',
          r.previousSchool,
          `${r.parentName}\nWA: ${r.whatsapp}`,
          r.waveTitle,
          r.paymentLabel,
          r.selectionStatusLabel,
          r.convertedLabel,
        ])
      : [['-', '-', 'Tidak ada data pendaftar sesuai filter.', '-', '-', '-', '-', '-', '-', '-', '-']];

  autoTable(doc, {
    startY: 51,
    head: [
      [
        'No',
        'Hari & Tanggal Masuk',
        'No. Pendaftaran',
        'Nama & NISN',
        'JK',
        'Asal SD/MI',
        'Orang Tua & WA',
        'Gelombang',
        'Pembayaran',
        'Status Seleksi',
        'Siswa Aktif',
      ],
    ],
    body: tableBody,
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [16, 43, 63],
      valign: 'middle',
    },
    headStyles: {
      fillColor: [8, 122, 72],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    alternateRowStyles: {
      fillColor: [245, 247, 245],
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 32 },
      2: { cellWidth: 29 },
      3: { cellWidth: 36 },
      4: { cellWidth: 8, halign: 'center' },
      5: { cellWidth: 28 },
      6: { cellWidth: 32 },
      7: { cellWidth: 26 },
      8: { cellWidth: 24 },
      9: { cellWidth: 24 },
      10: { cellWidth: 22 },
    },
    margin: { left: 12, right: 12 },
    didDrawPage: (data) => {
      const pageCount = doc.getNumberOfPages();
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `${schoolName} · Laporan Pendaftar SPMB 2027/2028`,
        12,
        203
      );
      doc.text(`Halaman ${data.pageNumber} dari ${pageCount}`, 285, 203, {
        align: 'right',
      });
    },
  });

  // Signature Block on Last Page
  const lastTableY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 140;
  const sigY = lastTableY + 10 > 175 ? (doc.addPage(), 25) : lastTableY + 10;
  doc.setFontSize(8.5);
  doc.setTextColor(16, 43, 63);
  doc.text(`Gebog, Kudus, ${todayIndo.dateFormatted}`, 215, sigY);
  doc.text('Admin / Ketua Panitia SPMB,', 215, sigY + 5);
  doc.setFont('helvetica', 'bold');
  doc.text(printedBy, 215, sigY + 20);

  const fileName = `Laporan_Pendaftar_SPMB_${todayIso}.pdf`;
  doc.save(fileName);
  return fileName;
}

export function exportSpmbReportExcel(options: SpmbReportExportOptions): string {
  const todayIso = toJakartaIsoDate();
  const todayIndo = formatIndonesianDayAndDate(todayIso);
  const schoolName = options.schoolName || 'MTs NU NURUSSALAM KUDUS';
  const printedBy = options.printedBy || 'Admin / Panitia SPMB';
  const filterSummary = describeActiveSpmbFilters(options.filters, options.waves);
  const summary = summarizeSpmbApplicants(options.applicants);
  const rows = buildSpmbReportRows(options.applicants, options.waves);

  const aoa: Array<Array<string | number>> = [
    [neutralizeSpreadsheetCell(`LAPORAN DATA PENDAFTAR SPMB ONLINE 2027/2028 — ${schoolName}`)],
    ['NPSN: 20364157 · Akreditasi A · JL. RAYA BESITO NO. 47 A RT. 4 RW. V, Kec. Gebog, Kab. Kudus'],
    [neutralizeSpreadsheetCell(`Dicetak Pada: ${todayIndo.fullLabel}`), '', neutralizeSpreadsheetCell(`Dicetak Oleh: ${printedBy}`)],
    [neutralizeSpreadsheetCell(`Filter Aktif: ${filterSummary}`)],
    [`Total Data: ${summary.total} Calon Siswa (L: ${summary.lakiLaki}, P: ${summary.perempuan} | Lunas: ${summary.lunas} | Lulus Seleksi: ${summary.lulusSeleksi})`],
    [],
    [
      'No',
      'Hari Masuk',
      'Tanggal Masuk',
      'Hari & Tanggal Masuk',
      'No. Pendaftaran',
      'NISN',
      'Nama Calon Peserta Didik',
      'Tempat, Tanggal Lahir',
      'Jenis Kelamin',
      'Asal Sekolah (SD/MI)',
      'Nama Orang Tua / Wali',
      'No. WhatsApp',
      'Alamat Lengkap',
      'Gelombang',
      'Metode Pembayaran',
      'Status Pembayaran',
      'Status Seleksi',
      'Status Konversi Siswa',
    ],
    ...rows.map((r) => [
      r.no,
      neutralizeSpreadsheetCell(r.dayName),
      neutralizeSpreadsheetCell(r.shortDate),
      neutralizeSpreadsheetCell(r.dayAndDateLabel),
      neutralizeSpreadsheetCell(r.regNumber),
      neutralizeSpreadsheetCell(r.nisn),
      neutralizeSpreadsheetCell(r.fullName),
      neutralizeSpreadsheetCell(r.ttl),
      neutralizeSpreadsheetCell(r.genderLabel),
      neutralizeSpreadsheetCell(r.previousSchool),
      neutralizeSpreadsheetCell(r.parentName),
      neutralizeSpreadsheetCell(r.whatsapp),
      neutralizeSpreadsheetCell(r.address),
      neutralizeSpreadsheetCell(r.waveTitle),
      neutralizeSpreadsheetCell(r.paymentMethodLabel),
      neutralizeSpreadsheetCell(r.paymentStatusLabel),
      neutralizeSpreadsheetCell(r.selectionStatusLabel),
      neutralizeSpreadsheetCell(r.convertedLabel),
    ]),
  ];

  const wsMain = XLSX.utils.aoa_to_sheet(aoa);
  wsMain['!cols'] = [
    { wch: 5 },
    { wch: 11 },
    { wch: 14 },
    { wch: 24 },
    { wch: 22 },
    { wch: 14 },
    { wch: 28 },
    { wch: 22 },
    { wch: 14 },
    { wch: 24 },
    { wch: 24 },
    { wch: 18 },
    { wch: 36 },
    { wch: 24 },
    { wch: 16 },
    { wch: 16 },
    { wch: 22 },
    { wch: 18 },
  ];

  const summaryAoa: Array<Array<string | number>> = [
    [neutralizeSpreadsheetCell(`RINGKASAN STATISTIK PENDAFTAR SPMB — ${schoolName}`)],
    [neutralizeSpreadsheetCell(`Tanggal Cetak: ${todayIndo.fullLabel}`)],
    [neutralizeSpreadsheetCell(`Filter Aktif: ${filterSummary}`)],
    [],
    ['Kategori', 'Jumlah'],
    ['Total Calon Pendaftar (Sesuai Filter)', summary.total],
    ['Laki-laki (L)', summary.lakiLaki],
    ['Perempuan (P)', summary.perempuan],
    ['Pembayaran Lunas', summary.lunas],
    ['Pembayaran Menunggu', summary.menungguBayar],
    ['Status: Menunggu Verifikasi', summary.menungguVerifikasi],
    ['Status: Terverifikasi', summary.terverifikasi],
    ['Status: Lulus Seleksi', summary.lulusSeleksi],
    ['Status: Daftar Ulang Selesai', summary.daftarUlangSelesai],
    ['Status: Tidak Lulus', summary.tidakLulus],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryAoa);
  wsSummary['!cols'] = [{ wch: 36 }, { wch: 14 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsMain, 'Data Pendaftar SPMB');
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan Statistik');

  const fileName = `Laporan_Pendaftar_SPMB_${todayIso}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
}
