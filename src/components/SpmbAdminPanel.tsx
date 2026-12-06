import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileDown,
  FileSpreadsheet,
  Filter,
  Printer,
  RotateCcw,
  Search,
} from 'lucide-react';
import { SpmbApplicantRecord } from '../context/SchoolContext';
import {
  DEFAULT_SPMB_FILTERS,
  describeActiveSpmbFilters,
  filterSpmbApplicants,
  formatIndonesianDayAndDate,
  formatSpmbPaymentStatusLabel,
  formatSpmbSelectionLabel,
  paginateItems,
  SpmbFilterCriteria,
  summarizeSpmbApplicants,
  toJakartaIsoDate,
} from '../utils/schoolLogic';
import {
  buildSpmbReportRows,
  exportSpmbReportExcel,
  exportSpmbReportPdf,
} from '../utils/spmbReportExport';
import { WhatsAppIcon } from './WhatsAppIcon';
import { WhatsappContactTarget } from './WhatsappContactModal';

interface SpmbAdminPanelProps {
  spmbList: SpmbApplicantRecord[];
  waves: Array<{ id: string; title: string }>;
  schoolName: string;
  schoolAddress: string;
  printedByName: string;
  onUpdateStatus: (
    id: string,
    paymentStatus: SpmbApplicantRecord['paymentStatus'],
    selectionStatus: SpmbApplicantRecord['selectionStatus']
  ) => Promise<void>;
  onConvertToStudent: (id: string, targetClass: string) => Promise<void>;
  onOpenWhatsapp: (target: WhatsappContactTarget) => void;
  onToast: (msg: string) => void;
}

export const SpmbAdminPanel: React.FC<SpmbAdminPanelProps> = ({
  spmbList,
  waves,
  schoolName,
  schoolAddress,
  printedByName,
  onUpdateStatus,
  onConvertToStudent,
  onOpenWhatsapp,
  onToast,
}) => {
  const [filters, setFilters] = useState<SpmbFilterCriteria>(DEFAULT_SPMB_FILTERS);
  const [spmbPage, setSpmbPage] = useState(1);
  const [spmbPageSize, setSpmbPageSize] = useState(25);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const filteredList = useMemo(
    () => filterSpmbApplicants(spmbList, filters),
    [spmbList, filters]
  );

  const pagedSpmb = useMemo(
    () => paginateItems(filteredList, spmbPage, spmbPageSize),
    [filteredList, spmbPage, spmbPageSize]
  );

  const summary = useMemo(
    () => summarizeSpmbApplicants(filteredList),
    [filteredList]
  );

  const reportRows = useMemo(
    () => buildSpmbReportRows(filteredList, waves),
    [filteredList, waves]
  );

  const activeFilterDescription = useMemo(
    () => describeActiveSpmbFilters(filters, waves),
    [filters, waves]
  );

  const hasActiveFilters =
    filters.query.trim() !== '' ||
    filters.waveId !== 'all' ||
    filters.selectionStatus !== 'all' ||
    filters.paymentStatus !== 'all' ||
    filters.paymentMethod !== 'all' ||
    filters.gender !== 'all' ||
    filters.dateFrom !== '' ||
    filters.dateTo !== '';

  const todayIndo = formatIndonesianDayAndDate(toJakartaIsoDate());

  const handleResetFilters = () => {
    setFilters(DEFAULT_SPMB_FILTERS);
    setSpmbPage(1);
  };

  const handleDownloadPdf = () => {
    setIsExportingPdf(true);
    try {
      const fileName = exportSpmbReportPdf({
        applicants: filteredList,
        filters,
        waves,
        schoolName,
        schoolAddress,
        printedBy: printedByName,
      });
      onToast(
        `Laporan PDF berhasil dibuat (${fileName}) untuk ${filteredList.length} pendaftar.`
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleDownloadExcel = () => {
    setIsExportingExcel(true);
    try {
      const fileName = exportSpmbReportExcel({
        applicants: filteredList,
        filters,
        waves,
        schoolName,
        schoolAddress,
        printedBy: printedByName,
      });
      onToast(
        `Laporan Excel berhasil diunduh (${fileName}) untuk ${filteredList.length} pendaftar.`
      );
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handlePrintReport = () => {
    onToast(
      `Menyiapkan tampilan Printout Laporan SPMB (${filteredList.length} pendaftar)...`
    );
    window.setTimeout(() => {
      window.print();
    }, 100);
  };

  return (
    <>
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 no-print">
        {/* Header & Export Report Actions */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-[#102B3F]">
              Dashboard Panitia SPMB 2027/2028 — Verifikasi, Filter &amp; Laporan Pendaftar
            </h2>
            <p className="text-xs text-slate-500">
              Verifikasi berkas dan pembayaran, pantau hari &amp; tanggal pendaftar masuk, filter data, serta buat laporan PDF, Excel (.xlsx), dan Printout.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-700 text-white text-xs font-bold hover:bg-red-800 transition-colors cursor-pointer disabled:opacity-60"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{isExportingPdf ? 'Membuat PDF...' : 'Laporan PDF'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadExcel}
              disabled={isExportingExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#087A48] text-white text-xs font-bold hover:bg-[#064D32] transition-colors cursor-pointer disabled:opacity-60"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{isExportingExcel ? 'Membuat Excel...' : 'Laporan Excel (.xlsx)'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrintReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#102B3F] text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / Printout</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#F5F7F5] border border-slate-200 px-4 py-3">
            <div className="text-[11px] font-bold text-slate-500 uppercase">
              Pendaftar Ditampilkan
            </div>
            <div className="text-lg font-extrabold font-mono-tabular text-[#102B3F] mt-0.5">
              {summary.total}{' '}
              <span className="text-xs font-semibold text-slate-500">
                / {spmbList.length} Total
              </span>
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-4 py-3">
            <div className="text-[11px] font-bold text-emerald-800 uppercase">
              Pembayaran Lunas
            </div>
            <div className="text-lg font-extrabold font-mono-tabular text-[#087A48] mt-0.5">
              {summary.lunas}{' '}
              <span className="text-xs font-semibold text-emerald-700">
                (Menunggu: {summary.menungguBayar})
              </span>
            </div>
          </div>
          <div className="rounded-xl bg-amber-50/70 border border-amber-200 px-4 py-3">
            <div className="text-[11px] font-bold text-amber-800 uppercase">
              Menunggu Verifikasi
            </div>
            <div className="text-lg font-extrabold font-mono-tabular text-amber-800 mt-0.5">
              {summary.menungguVerifikasi}{' '}
              <span className="text-xs font-semibold text-amber-700">Calon Siswa</span>
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
            <div className="text-[11px] font-bold text-slate-600 uppercase">
              Lulus / Daftar Ulang
            </div>
            <div className="text-lg font-extrabold font-mono-tabular text-[#102B3F] mt-0.5">
              {summary.lulusSeleksi + summary.daftarUlangSelesai}{' '}
              <span className="text-xs font-semibold text-slate-500">
                (L: {summary.lakiLaki} · P: {summary.perempuan})
              </span>
            </div>
          </div>
        </div>

        {/* Multi-Criteria Filter Panel */}
        <div className="rounded-2xl bg-[#F5F7F5] border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#102B3F]">
              <Filter className="w-4 h-4 text-[#087A48]" />
              <span>Filter Data &amp; Laporan Pendaftar</span>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Filter</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label
                htmlFor="spmb-filter-query"
                className="block text-[11px] font-bold text-slate-600 mb-1"
              >
                Cari Pendaftar (Nama, No. Pendaftaran, NISN, SD/MI, Hari/Tanggal)
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="spmb-filter-query"
                  type="text"
                  value={filters.query}
                  onChange={(e) => {
                    setFilters((prev) => ({ ...prev, query: e.target.value }));
                    setSpmbPage(1);
                  }}
                  placeholder="Ketik nama, NISN, asal sekolah, atau hari..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-[#102B3F] focus:outline-none focus:border-[#087A48]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="spmb-filter-wave"
                className="block text-[11px] font-bold text-slate-600 mb-1"
              >
                Gelombang Pendaftaran
              </label>
              <select
                id="spmb-filter-wave"
                value={filters.waveId}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, waveId: e.target.value }));
                  setSpmbPage(1);
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-[#102B3F]"
              >
                <option value="all">Semua Gelombang</option>
                {waves.map((wave) => (
                  <option key={wave.id} value={wave.id}>
                    {wave.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="spmb-filter-selection"
                className="block text-[11px] font-bold text-slate-600 mb-1"
              >
                Status Seleksi
              </label>
              <select
                id="spmb-filter-selection"
                value={filters.selectionStatus}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, selectionStatus: e.target.value }));
                  setSpmbPage(1);
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-[#102B3F]"
              >
                <option value="all">Semua Status Seleksi</option>
                <option value="menunggu_verifikasi">Menunggu Verifikasi</option>
                <option value="terverifikasi">Terverifikasi</option>
                <option value="lulus_seleksi">Lulus Seleksi</option>
                <option value="daftar_ulang_selesai">Daftar Ulang Selesai</option>
                <option value="tidak_lulus">Tidak Lulus</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="spmb-filter-payment-status"
                className="block text-[11px] font-bold text-slate-600 mb-1"
              >
                Status Pembayaran
              </label>
              <select
                id="spmb-filter-payment-status"
                value={filters.paymentStatus}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, paymentStatus: e.target.value }));
                  setSpmbPage(1);
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-[#102B3F]"
              >
                <option value="all">Semua Status Pembayaran</option>
                <option value="lunas">Lunas</option>
                <option value="menunggu">Menunggu</option>
                <option value="ditolak">Ditolak</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="spmb-filter-gender"
                className="block text-[11px] font-bold text-slate-600 mb-1"
              >
                Jenis Kelamin
              </label>
              <select
                id="spmb-filter-gender"
                value={filters.gender}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, gender: e.target.value }));
                  setSpmbPage(1);
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-[#102B3F]"
              >
                <option value="all">Semua (L / P)</option>
                <option value="L">Laki-laki (L)</option>
                <option value="P">Perempuan (P)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="spmb-filter-date-from"
                className="block text-[11px] font-bold text-slate-600 mb-1"
              >
                Dari Tanggal Masuk
              </label>
              <input
                id="spmb-filter-date-from"
                type="date"
                value={filters.dateFrom}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, dateFrom: e.target.value }));
                  setSpmbPage(1);
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-[#102B3F] font-mono-tabular"
              />
            </div>

            <div>
              <label
                htmlFor="spmb-filter-date-to"
                className="block text-[11px] font-bold text-slate-600 mb-1"
              >
                Sampai Tanggal Masuk
              </label>
              <input
                id="spmb-filter-date-to"
                type="date"
                value={filters.dateTo}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, dateTo: e.target.value }));
                  setSpmbPage(1);
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-[#102B3F] font-mono-tabular"
              />
            </div>
          </div>

          <div className="pt-1 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Filter Aktif:</strong> {activeFilterDescription}
            </span>
            <span className="font-mono-tabular font-bold text-[#087A48]">
              Menampilkan {filteredList.length} dari {spmbList.length} Calon Siswa
            </span>
          </div>
        </div>

        {/* Interactive Applicant Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-3 px-3 font-bold">Hari &amp; Tanggal Masuk</th>
                <th className="py-3 px-3 font-bold">No. Pendaftaran</th>
                <th className="py-3 px-3 font-bold">Nama &amp; NISN</th>
                <th className="py-3 px-3 font-bold">Asal Sekolah &amp; WA</th>
                <th className="py-3 px-3 font-bold">Pembayaran</th>
                <th className="py-3 px-3 font-bold">Status Seleksi</th>
                <th className="py-3 px-3 font-bold text-right">Tindakan Panitia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {pagedSpmb.pageItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center space-y-3">
                    <p className="text-sm font-bold text-[#102B3F]">
                      Tidak ada pendaftar yang sesuai dengan filter saat ini.
                    </p>
                    <p className="text-xs text-slate-500">
                      Silakan ubah kata kunci, rentang tanggal masuk, atau reset filter untuk menampilkan semua pendaftar.
                    </p>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#087A48] text-white text-xs font-bold hover:bg-[#064D32] cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Tampilkan Semua Pendaftar</span>
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                pagedSpmb.pageItems.map((app) => {
                  const dt = formatIndonesianDayAndDate(app.createdAt);
                  return (
                    <tr key={app.id} className="hover:bg-slate-50 align-top">
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 font-extrabold text-[#102B3F]">
                          <CalendarDays className="w-3.5 h-3.5 text-[#087A48] shrink-0" />
                          <span>{dt.dayName}</span>
                        </div>
                        <div className="text-[11px] text-slate-600 font-medium mt-0.5">
                          {dt.dateFormatted}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono-tabular font-bold text-[#087A48]">
                        <div>{app.regNumber}</div>
                        <div className="text-[11px] font-sans font-semibold text-slate-500 mt-0.5">
                          {waves.find((w) => w.id === app.waveId)?.title || app.waveId}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-[#102B3F]">
                          {app.fullName}{' '}
                          <span className="text-[11px] font-mono-tabular text-slate-500">
                            ({app.gender})
                          </span>
                        </div>
                        <div className="font-mono-tabular text-slate-500 mt-0.5">
                          NISN: {app.nisn}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-[#102B3F] font-medium">
                          {app.previousSchool}
                        </div>
                        <div className="font-mono-tabular text-[#16A34A] font-bold flex items-center gap-1 mt-0.5">
                          <WhatsAppIcon className="w-3 h-3 shrink-0" />
                          <span>{app.whatsapp}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 uppercase font-semibold whitespace-nowrap">
                        <div>{app.paymentMethod}</div>
                        <div
                          className={`text-[11px] font-bold mt-0.5 ${
                            app.paymentStatus === 'lunas'
                              ? 'text-[#087A48]'
                              : app.paymentStatus === 'ditolak'
                              ? 'text-red-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {formatSpmbPaymentStatusLabel(app.paymentStatus)}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-bold text-[#087A48] uppercase">
                        {formatSpmbSelectionLabel(app.selectionStatus)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenWhatsapp({
                                recipientName: app.parentName || app.fullName,
                                recipientRoleLabel: 'Calon Wali / Siswa SPMB',
                                phone: app.whatsapp,
                                studentName: app.fullName,
                                defaultTemplateId: 'spmb_info',
                              })
                            }
                            aria-label={`Chat WhatsApp ${app.fullName}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#16A34A] text-white font-bold hover:bg-[#15803D] cursor-pointer whitespace-nowrap"
                          >
                            <WhatsAppIcon className="w-3 h-3 text-white" />
                            <span>Chat WA</span>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await onUpdateStatus(
                                app.id,
                                'lunas',
                                'lulus_seleksi'
                              );
                              onToast(
                                `Pendaftar ${app.fullName} diverifikasi LUNAS & LULUS SELEKSI (Notifikasi WA dikirim).`
                              );
                            }}
                            className="px-2.5 py-1.5 rounded-md bg-[#087A48] text-white font-bold hover:bg-[#064D32] cursor-pointer whitespace-nowrap"
                          >
                            Verifikasi &amp; Luluskan
                          </button>
                          {!app.convertedToStudent ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await onConvertToStudent(app.id, 'VII-A');
                                onToast(
                                  `${app.fullName} berhasil dikonversi ke Database Siswa Aktif (Kelas VII-A).`
                                );
                              }}
                              className="px-2.5 py-1.5 rounded-md bg-[#C8A44D] text-[#102B3F] font-bold hover:bg-[#b8933e] cursor-pointer whitespace-nowrap"
                            >
                              Konversi Siswa Aktif
                            </button>
                          ) : (
                            <span className="px-2 py-1 rounded-md bg-slate-100 text-[11px] font-bold text-slate-600 whitespace-nowrap">
                              Sudah Siswa Aktif
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* SPMB Table Pagination Bar (Optimized for 500+ Registrants) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs">
          <div className="text-slate-600">
            Menampilkan{' '}
            <span className="font-mono-tabular font-bold text-[#102B3F]">
              {pagedSpmb.startIndex}–{pagedSpmb.endIndex}
            </span>{' '}
            dari{' '}
            <span className="font-mono-tabular font-bold text-[#087A48]">
              {pagedSpmb.totalItems}
            </span>{' '}
            pendaftar terfilter (Total di database: {spmbList.length} · Kapasitas 500+ Firebase)
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="spmb-page-size"
              className="text-[11px] font-bold text-slate-600"
            >
              Baris:
            </label>
            <select
              id="spmb-page-size"
              value={spmbPageSize}
              onChange={(e) => {
                setSpmbPageSize(Number(e.target.value));
                setSpmbPage(1);
              }}
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-mono-tabular"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>

            <button
              type="button"
              onClick={() => setSpmbPage((p) => Math.max(1, p - 1))}
              disabled={pagedSpmb.currentPage <= 1}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-[#102B3F] hover:bg-slate-50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Sebelumnya</span>
            </button>

            <span className="px-2.5 py-1.5 rounded-lg bg-[#F5F7F5] border border-slate-200 font-mono-tabular font-bold text-[#102B3F]">
              Hal {pagedSpmb.currentPage} / {pagedSpmb.totalPages}
            </span>

            <button
              type="button"
              onClick={() =>
                setSpmbPage((p) => Math.min(pagedSpmb.totalPages, p + 1))
              }
              disabled={pagedSpmb.currentPage >= pagedSpmb.totalPages}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-[#102B3F] hover:bg-slate-50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* DEDICATED A4 PRINTOUT REPORT (VISIBLE ONLY WHEN PRINTING) */}
      <section
        aria-label="Laporan Printout Pendaftar SPMB"
        className="hidden print:block bg-white text-[#102B3F] p-4 space-y-4"
      >
        <div className="border-b-2 border-[#064D32] pb-3 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#087A48]">
              LAPORAN RESMI PENERIMAAN PESERTA DIDIK BARU (SPMB) TA 2027/2028
            </div>
            <h2 className="text-xl font-extrabold text-[#102B3F]">{schoolName}</h2>
            <p className="text-[11px] text-slate-700">
              {schoolAddress} · NPSN: 20364157 · Akreditasi A
            </p>
          </div>
          <div className="text-right text-[11px] space-y-0.5 shrink-0">
            <div>
              <strong>Hari, Tanggal Cetak:</strong> {todayIndo.fullLabel}
            </div>
            <div>
              <strong>Dicetak Oleh:</strong> {printedByName}
            </div>
            <div>
              <strong>Total Pendaftar:</strong> {summary.total} Calon Siswa
            </div>
          </div>
        </div>

        <div className="text-[11px] bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 space-y-1">
          <div>
            <strong>Filter Laporan:</strong> {activeFilterDescription}
          </div>
          <div>
            <strong>Ringkasan:</strong> Laki-laki: {summary.lakiLaki} · Perempuan:{' '}
            {summary.perempuan} · Pembayaran Lunas: {summary.lunas} · Menunggu Bayar:{' '}
            {summary.menungguBayar} · Lulus Seleksi: {summary.lulusSeleksi} · Daftar Ulang:{' '}
            {summary.daftarUlangSelesai}
          </div>
        </div>

        <table className="w-full text-left border-collapse border border-slate-300 text-[10px]">
          <thead>
            <tr className="bg-[#064D32] text-white">
              <th className="border border-slate-300 px-2 py-1.5 text-center">No</th>
              <th className="border border-slate-300 px-2 py-1.5">
                Hari &amp; Tanggal Masuk
              </th>
              <th className="border border-slate-300 px-2 py-1.5">No. Pendaftaran</th>
              <th className="border border-slate-300 px-2 py-1.5">Nama &amp; NISN</th>
              <th className="border border-slate-300 px-2 py-1.5 text-center">JK</th>
              <th className="border border-slate-300 px-2 py-1.5">Asal SD/MI</th>
              <th className="border border-slate-300 px-2 py-1.5">
                Orang Tua &amp; WhatsApp
              </th>
              <th className="border border-slate-300 px-2 py-1.5">Gelombang</th>
              <th className="border border-slate-300 px-2 py-1.5">Pembayaran</th>
              <th className="border border-slate-300 px-2 py-1.5">Status Seleksi</th>
            </tr>
          </thead>
          <tbody>
            {reportRows.length === 0 ? (
              <tr>
                <td
                  colSpan={10}
                  className="border border-slate-300 px-3 py-4 text-center text-slate-600"
                >
                  Tidak ada data pendaftar yang sesuai filter.
                </td>
              </tr>
            ) : (
              reportRows.map((row) => (
                <tr key={row.regNumber} className="even:bg-slate-50">
                  <td className="border border-slate-300 px-2 py-1.5 text-center">
                    {row.no}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 font-semibold">
                    {row.dayAndDateLabel}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 font-mono-tabular font-bold">
                    {row.regNumber}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5">
                    <div className="font-bold">{row.fullName}</div>
                    <div className="font-mono-tabular">NISN: {row.nisn}</div>
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 text-center">
                    {row.genderLabel === 'Perempuan' ? 'P' : 'L'}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5">
                    {row.previousSchool}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5">
                    <div>{row.parentName}</div>
                    <div className="font-mono-tabular">{row.whatsapp}</div>
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5">
                    {row.waveTitle}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5">
                    {row.paymentLabel}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 font-bold">
                    {row.selectionStatusLabel}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="pt-6 flex justify-end">
          <div className="text-[11px] text-center min-w-[220px] space-y-12">
            <div>
              <div>Gebog, Kudus, {todayIndo.dateFormatted}</div>
              <div>Admin / Ketua Panitia SPMB,</div>
            </div>
            <div className="font-bold underline">{printedByName}</div>
          </div>
        </div>
      </section>
    </>
  );
};
