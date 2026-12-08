import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Copy,
  Database,
  Download,
  FileJson,
  Globe,
  LogIn,
  Power,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import {
  buildSuperAdminJsonBundle,
  canAccessSuperAdminTools,
  filterLoginActivities,
  LoginAttemptStatus,
  summarizeLoginActivities,
  SuperAdminJsonScope,
  validateSuperAdminJsonImport,
} from '../utils/schoolLogic';

interface SuperAdminControlPanelProps {
  onSuccessToast: (msg: string) => void;
  onErrorToast: (msg: string) => void;
}

const SCOPE_OPTIONS: { id: SuperAdminJsonScope; label: string; desc: string }[] = [
  {
    id: 'full_system',
    label: 'Seluruh Sistem (Full Backup JSON)',
    desc: 'CMS, Status Web, Akun Portal, Log Login, SPMB, Data SIAKAD & Audit Log',
  },
  {
    id: 'cms_only',
    label: 'CMS & Status Website Saja',
    desc: 'Konfigurasi seluruh konten website & mode pemeliharaan',
  },
  {
    id: 'accounts_and_logs',
    label: 'Akun Portal & Log Percobaan Login',
    desc: 'Daftar akun 6-role, riwayat login berhasil/gagal & audit keamanan',
  },
  {
    id: 'academic_and_spmb',
    label: 'Data Akademik (SIAKAD) & SPMB',
    desc: 'Data siswa, guru, kelas, mapel, nilai rapor & pendaftar SPMB',
  },
];

const STATUS_BADGE_MAP: Record<
  LoginAttemptStatus,
  { label: string; cls: string }
> = {
  success: {
    label: 'Berhasil Login',
    cls: 'bg-emerald-50 text-[#087A48] border-emerald-200',
  },
  failed_password: {
    label: 'Gagal · Password Salah',
    cls: 'bg-red-50 text-red-700 border-red-200',
  },
  failed_unknown: {
    label: 'Gagal · Akun Tidak Dikenal',
    cls: 'bg-red-50 text-red-700 border-red-200',
  },
  pending_account: {
    label: 'Pending Approval',
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  rejected_account: {
    label: 'Ditolak (Rejected)',
    cls: 'bg-rose-50 text-rose-800 border-rose-200',
  },
  blocked_maintenance: {
    label: 'Diblokir Pemeliharaan',
    cls: 'bg-slate-100 text-slate-700 border-slate-300',
  },
};

export const SuperAdminControlPanel: React.FC<SuperAdminControlPanelProps> = ({
  onSuccessToast,
  onErrorToast,
}) => {
  const {
    cms,
    siteControl,
    loginActivities,
    userAccounts,
    spmbList,
    students,
    teachers,
    classes,
    subjects,
    grades,
    auditLogs,
    activeRole,
    activeApprovalStatus,
    firebaseUser,
    isCloudSyncing,
    detectedCloudDummySpmbCount,
    signInWithGoogle,
    updateSiteControl,
    applySuperAdminJsonImport,
    clearLoginActivities,
    cleanupAllDummyData,
    resetAllOperationalData,
  } = useSchool();

  // Maintenance editor draft
  const [maintTitle, setMaintTitle] = useState(siteControl.maintenanceTitle);
  const [maintMessage, setMaintMessage] = useState(siteControl.maintenanceMessage);
  const [maintEstimate, setMaintEstimate] = useState(siteControl.estimatedReopen);
  const [blockPortalLogin, setBlockPortalLogin] = useState(
    siteControl.blockNonSuperAdminPortalLogin
  );

  // Login monitor filter states
  const [logFilter, setLogFilter] = useState<'all' | 'success' | 'attempts'>('all');
  const [logSearch, setLogSearch] = useState('');
  const [confirmClearLogs, setConfirmClearLogs] = useState(false);
  const [confirmResetOps, setConfirmResetOps] = useState(false);

  // JSON generator / importer states
  const [jsonScope, setJsonScope] = useState<SuperAdminJsonScope>('full_system');
  const [jsonText, setJsonText] = useState('');
  const [isCustomJsonDirty, setIsCustomJsonDirty] = useState(false);

  useEffect(() => {
    setMaintTitle(siteControl.maintenanceTitle);
    setMaintMessage(siteControl.maintenanceMessage);
    setMaintEstimate(siteControl.estimatedReopen);
    setBlockPortalLogin(siteControl.blockNonSuperAdminPortalLogin);
  }, [siteControl]);

  const buildFormattedJson = (scopeToUse: SuperAdminJsonScope) => {
    const bundle = buildSuperAdminJsonBundle({
      scope: scopeToUse,
      siteControl,
      cms: cms as unknown as Record<string, unknown>,
      accounts: userAccounts,
      loginActivities,
      spmbRegistrations: spmbList,
      students,
      teachers,
      classes,
      subjects,
      grades,
      auditLogs,
    });
    return JSON.stringify(bundle, null, 2);
  };

  useEffect(() => {
    if (!isCustomJsonDirty) {
      setJsonText(buildFormattedJson(jsonScope));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    jsonScope,
    siteControl,
    cms,
    userAccounts,
    loginActivities,
    spmbList,
    students,
    teachers,
    classes,
    subjects,
    grades,
    auditLogs,
  ]);

  const activitySummary = useMemo(
    () => summarizeLoginActivities(loginActivities),
    [loginActivities]
  );

  const filteredActivities = useMemo(
    () => filterLoginActivities(loginActivities, logFilter, logSearch),
    [loginActivities, logFilter, logSearch]
  );

  const jsonValidation = useMemo(
    () => validateSuperAdminJsonImport(jsonText),
    [jsonText]
  );

  if (!canAccessSuperAdminTools(activeRole, activeApprovalStatus)) {
    return null;
  }

  const handleToggleMaintenance = async () => {
    const nextState = !siteControl.isMaintenanceMode;
    const res = await updateSiteControl({
      isMaintenanceMode: nextState,
      maintenanceTitle: maintTitle.trim() || siteControl.maintenanceTitle,
      maintenanceMessage: maintMessage.trim() || siteControl.maintenanceMessage,
      estimatedReopen: maintEstimate.trim() || siteControl.estimatedReopen,
      blockNonSuperAdminPortalLogin: blockPortalLogin,
    });
    if (res.ok) onSuccessToast(res.message);
    else onErrorToast(res.message);
  };

  const handleSaveMaintenanceDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await updateSiteControl({
      maintenanceTitle: maintTitle.trim() || siteControl.maintenanceTitle,
      maintenanceMessage: maintMessage.trim() || siteControl.maintenanceMessage,
      estimatedReopen: maintEstimate.trim() || siteControl.estimatedReopen,
      blockNonSuperAdminPortalLogin: blockPortalLogin,
    });
    if (res.ok) {
      onSuccessToast('Pesan & pengaturan mode pemeliharaan berhasil disimpan.');
    } else {
      onErrorToast(res.message);
    }
  };

  const handleGenerateFreshJson = () => {
    setIsCustomJsonDirty(false);
    setJsonText(buildFormattedJson(jsonScope));
    onSuccessToast(`JSON sistem (${jsonScope}) berhasil diperbarui dari data terbaru.`);
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonText);
      onSuccessToast('Isi JSON berhasil disalin ke clipboard.');
    } catch {
      onErrorToast('Gagal menyalin otomatis. Silakan blok dan salin teks JSON secara manual.');
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mts-nu-nurussalam-${jsonScope}-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onSuccessToast('File konfigurasi JSON berhasil diunduh.');
  };

  const handleUploadJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      onErrorToast('Ukuran file JSON melebihi batas maksimal 4 MB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setIsCustomJsonDirty(true);
        setJsonText(reader.result);
        onSuccessToast(
          `File ${file.name} berhasil dimuat. Klik "Terapkan JSON ke Sistem" untuk menyimpan.`
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleApplyJson = async () => {
    const check = validateSuperAdminJsonImport(jsonText);
    if (!check.ok || !check.parsed) {
      onErrorToast(check.error || 'Format JSON tidak valid.');
      return;
    }
    const res = await applySuperAdminJsonImport(check.parsed);
    if (res.ok) {
      setIsCustomJsonDirty(false);
      onSuccessToast(res.message);
    } else {
      onErrorToast(res.message);
    }
  };

  return (
    <div className="space-y-6" data-testid="superadmin-control-panel">
      {/* CARD 1: KONTROL AKTIF / NONAKTIF WEBSITE SEMENTARA */}
      <div
        className={`bg-white rounded-2xl p-6 space-y-5 border-2 ${
          siteControl.isMaintenanceMode ? 'border-amber-500' : 'border-slate-200'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#087A48]">
              <Globe className="w-4 h-4" />
              <span>KONTROL EKSKLUSIF SUPER ADMIN · STATUS WEBSITE</span>
            </div>
            <h2 className="text-lg font-extrabold text-[#102B3F]">
              Nonaktifkan &amp; Aktifkan Website Sementara
            </h2>
            <p className="text-xs text-slate-600">
              Saat dinonaktifkan, seluruh halaman publik (/ &amp; /spmb) akan menampilkan layar pemeliharaan resmi, sedangkan jalur <strong className="font-mono-tabular">/portal</strong> tetap terbuka khusus untuk Super Admin mengaktifkan kembali.
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
            <span
              data-testid="site-status-badge"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                siteControl.isMaintenanceMode
                  ? 'bg-amber-50 text-amber-900 border-amber-300'
                  : 'bg-emerald-50 text-[#087A48] border-emerald-200'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>
                {siteControl.isMaintenanceMode
                  ? 'STATUS: NONAKTIF SEMENTARA'
                  : 'STATUS: WEBSITE AKTIF (ONLINE)'}
              </span>
            </span>

            <button
              type="button"
              data-testid="toggle-maintenance-btn"
              onClick={handleToggleMaintenance}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white cursor-pointer transition-colors ${
                siteControl.isMaintenanceMode
                  ? 'bg-[#087A48] hover:bg-[#064D32]'
                  : 'bg-red-700 hover:bg-red-800'
              }`}
            >
              <Power className="w-4 h-4" />
              <span>
                {siteControl.isMaintenanceMode
                  ? 'Aktifkan Website Sekarang'
                  : 'Nonaktifkan Web Sementara'}
              </span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveMaintenanceDetails} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="maint-title"
                className="block text-xs font-bold text-[#102B3F] mb-1"
              >
                Judul Layar Pemeliharaan
              </label>
              <input
                id="maint-title"
                type="text"
                value={maintTitle}
                onChange={(e) => setMaintTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F5F7F5] border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48]"
              />
            </div>

            <div>
              <label
                htmlFor="maint-estimate"
                className="block text-xs font-bold text-[#102B3F] mb-1"
              >
                Perkiraan Waktu Aktif Kembali
              </label>
              <input
                id="maint-estimate"
                type="text"
                value={maintEstimate}
                onChange={(e) => setMaintEstimate(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F5F7F5] border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48]"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="maint-message"
                className="block text-xs font-bold text-[#102B3F] mb-1"
              >
                Pesan Informasi untuk Pengunjung &amp; Wali Murid
              </label>
              <textarea
                id="maint-message"
                rows={2}
                value={maintMessage}
                onChange={(e) => setMaintMessage(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F5F7F5] border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48]"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102B3F] cursor-pointer">
              <input
                type="checkbox"
                checked={blockPortalLogin}
                onChange={(e) => setBlockPortalLogin(e.target.checked)}
                className="w-4 h-4 accent-[#087A48]"
              />
              <span>
                Tahan juga login akun selain Super Admin di Portal saat Mode Pemeliharaan aktif
              </span>
            </label>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-[#102B3F] bg-[#F5F7F5] hover:bg-slate-200 border border-slate-300 rounded-xl cursor-pointer shrink-0"
            >
              <ShieldCheck className="w-4 h-4 text-[#087A48]" />
              <span>Simpan Teks Pemeliharaan</span>
            </button>
          </div>
        </form>
      </div>

      {/* CARD 2: MONITOR AKUN BARU LOGIN & PERCOBAAN MASUK */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#087A48]">
              <Activity className="w-4 h-4" />
              <span>MONITOR KEAMANAN AKSES PORTAL</span>
            </div>
            <h2 className="text-lg font-extrabold text-[#102B3F] mt-0.5">
              Akun Baru Login &amp; Riwayat Percobaan Masuk ({loginActivities.length})
            </h2>
            <p className="text-xs text-slate-500">
              Mencatat otomatis setiap akun yang baru login, pendaftaran akun baru, maupun pihak yang berusaha masuk dengan password salah atau username tidak dikenal.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {confirmClearLogs ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const res = clearLoginActivities();
                    setConfirmClearLogs(false);
                    if (res.ok) onSuccessToast(res.message);
                    else onErrorToast(res.message);
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-red-700 hover:bg-red-800 cursor-pointer"
                >
                  Ya, Hapus Semua Log
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearLogs(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={loginActivities.length === 0}
                onClick={() => setConfirmClearLogs(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Bersihkan Log</span>
              </button>
            )}
          </div>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#F5F7F5] border border-slate-200">
            <div className="text-slate-500 font-semibold">Total Aktivitas</div>
            <div className="text-xl font-extrabold font-mono-tabular text-[#102B3F] mt-1">
              {activitySummary.total}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <div className="text-[#087A48] font-semibold">Berhasil Login</div>
            <div className="text-xl font-extrabold font-mono-tabular text-[#087A48] mt-1">
              {activitySummary.successCount}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-red-50/70 border border-red-200">
            <div className="text-red-700 font-semibold">Berusaha Login / Gagal</div>
            <div className="text-xl font-extrabold font-mono-tabular text-red-700 mt-1">
              {activitySummary.failedAttemptCount}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
            <div className="text-amber-800 font-semibold">Pending / Diblokir</div>
            <div className="text-xl font-extrabold font-mono-tabular text-amber-800 mt-1">
              {activitySummary.pendingBlockedCount}
            </div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all' as const, label: `Semua (${activitySummary.total})` },
              {
                id: 'success' as const,
                label: `Berhasil Login (${activitySummary.successCount})`,
              },
              {
                id: 'attempts' as const,
                label: `Berusaha Login / Gagal (${activitySummary.failedAttemptCount})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLogFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  logFilter === tab.id
                    ? 'bg-[#087A48] text-white'
                    : 'bg-[#F5F7F5] text-[#102B3F] border border-slate-200 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Cari username, nama, atau status..."
              aria-label="Cari log aktivitas login"
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F5F7F5] border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48]"
            />
          </div>
        </div>

        {/* Log Table */}
        {filteredActivities.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#F5F7F5] border border-slate-200 text-center text-xs text-slate-500">
            Belum ada catatan aktivitas login yang sesuai dengan filter ini.
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table
              data-testid="login-activities-table"
              className="w-full text-left border-collapse text-xs"
            >
              <thead>
                <tr className="bg-[#F5F7F5] border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-3 font-bold">Waktu &amp; Perangkat</th>
                  <th className="py-2.5 px-3 font-bold">Identitas / Akun</th>
                  <th className="py-2.5 px-3 font-bold">Status Percobaan</th>
                  <th className="py-2.5 px-3 font-bold">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {filteredActivities.map((item) => {
                  const badge = STATUS_BADGE_MAP[item.status];
                  return (
                    <tr
                      key={item.id}
                      className={
                        item.status === 'success' ? 'bg-white' : 'bg-red-50/25'
                      }
                    >
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="font-mono-tabular font-bold text-[#102B3F]">
                          {item.timestamp}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {item.deviceInfo} · {item.method}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-mono-tabular font-bold text-[#102B3F]">
                          {item.identifierUsed}
                        </div>
                        <div className="text-[11px] text-slate-600">
                          {item.matchedFullName
                            ? `${item.matchedFullName} (${item.role || '-'})`
                            : 'Tidak cocok dengan akun terdaftar'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${badge.cls}`}
                        >
                          {item.status === 'success' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : item.status === 'pending_account' ||
                            item.status === 'blocked_maintenance' ? (
                            <ShieldAlert className="w-3 h-3" />
                          ) : (
                            <XCircle className="w-3 h-3" />
                          )}
                          <span>{badge.label}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 max-w-xs">
                        {item.reason}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CARD 3: GENERATOR, EDITOR & IMPOR JSON SISTEM SUPER ADMIN */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#087A48]">
              <FileJson className="w-4 h-4" />
              <span>SUPER ADMIN JSON STUDIO</span>
            </div>
            <h2 className="text-lg font-extrabold text-[#102B3F] mt-0.5">
              Buat, Ekspor &amp; Terapkan JSON Sistem
            </h2>
            <p className="text-xs text-slate-500">
              Hasilkan struktur JSON lengkap untuk backup, integrasi eksternal, atau pemulihan cepat seluruh data madrasah (CMS, status web, akun, log login, SPMB, dan SIAKAD).
            </p>
          </div>
        </div>

        {/* Scope Selector & Action Buttons */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-5">
            <label
              htmlFor="superadmin-json-scope"
              className="block text-xs font-bold text-[#102B3F] mb-1"
            >
              Pilih Cakupan Data JSON
            </label>
            <select
              id="superadmin-json-scope"
              value={jsonScope}
              onChange={(e) => {
                setIsCustomJsonDirty(false);
                setJsonScope(e.target.value as SuperAdminJsonScope);
              }}
              className="w-full px-3 py-2 text-xs font-semibold bg-[#F5F7F5] border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48]"
            >
              {SCOPE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-7 flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="generate-json-btn"
              onClick={handleGenerateFreshJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Buat / Perbarui JSON</span>
            </button>

            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#102B3F] bg-[#F5F7F5] hover:bg-slate-200 border border-slate-300 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Salin JSON</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#102B3F] bg-[#F5F7F5] hover:bg-slate-200 border border-slate-300 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh .JSON</span>
            </button>

            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#102B3F] bg-[#F5F7F5] hover:bg-slate-200 border border-slate-300 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Unggah .JSON</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleUploadJsonFile}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Scope hint + validation badge */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-600">
            {SCOPE_OPTIONS.find((o) => o.id === jsonScope)?.desc}
          </span>
          {jsonValidation.ok ? (
            <span className="font-mono-tabular text-[11px] font-bold text-[#087A48]">
              JSON Valid · Bagian: {jsonValidation.detectedSections.join(', ')}
            </span>
          ) : (
            <span className="text-[11px] font-bold text-red-700">
              {jsonValidation.error}
            </span>
          )}
        </div>

        <textarea
          data-testid="superadmin-json-textarea"
          rows={14}
          value={jsonText}
          onChange={(e) => {
            setIsCustomJsonDirty(true);
            setJsonText(e.target.value);
          }}
          spellCheck={false}
          aria-label="Editor dan hasil JSON Super Admin"
          className="w-full p-4 rounded-xl bg-slate-900 text-emerald-300 font-mono text-xs leading-relaxed border border-slate-700 focus:outline-none focus:border-[#087A48]"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500">
            Anda dapat mengedit JSON di atas atau menempelkan JSON cadangan lalu klik tombol terapkan.
          </span>
          <button
            type="button"
            disabled={!jsonValidation.ok}
            onClick={handleApplyJson}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#102B3F] hover:bg-[#064D32] disabled:opacity-40 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Validasi &amp; Terapkan JSON ke Sistem</span>
          </button>
        </div>
      </div>

      {/* CARD 4: PEMBERSIHAN DATA UJI & RESET DATABASE OPERASIONAL */}
      <div
        data-testid="superadmin-cleanup-panel"
        className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#087A48]">
              <Database className="w-4 h-4" />
              <span>PEMBERSIHAN DATABASE &amp; KESIAPAN PRODUKSI</span>
            </div>
            <h2 className="text-lg font-extrabold text-[#102B3F] mt-0.5">
              Bersihkan Sisa Data Uji &amp; Reset Operasional
            </h2>
            <p className="text-xs text-slate-500">
              Menghapus permanen sisa dokumen uji coba di Firebase Firestore serta mengosongkan data operasional bila ingin memulai tahun ajaran baru dari nol.
            </p>
          </div>

          <div className="text-xs font-mono-tabular shrink-0">
            {firebaseUser ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[#087A48] font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Google Admin: {firebaseUser.email}</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  const res = await signInWithGoogle();
                  if (res.ok) onSuccessToast(res.message);
                  else onErrorToast(res.message);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#102B3F] hover:bg-slate-800 text-white font-bold cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login Google Admin (kg18rn@gmail.com)</span>
              </button>
            )}
          </div>
        </div>

        {detectedCloudDummySpmbCount > 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-3">
            <span>
              Terdeteksi{' '}
              <strong className="font-mono-tabular">{detectedCloudDummySpmbCount}</strong>{' '}
              dokumen uji coba lama di koleksi Firebase SPMB (sudah disembunyikan dari layar). Login dengan Google Admin untuk menghapusnya permanen dari cloud.
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={isCloudSyncing}
            onClick={async () => {
              const res = await cleanupAllDummyData();
              if (res.ok) onSuccessToast(res.message);
              else onErrorToast(res.message);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>
              {isCloudSyncing ? 'Membersihkan...' : 'Bersihkan Sisa Data Uji & Log'}
            </span>
          </button>

          {confirmResetOps ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-red-700">
                Yakin kosongkan semua pendaftar, siswa, guru &amp; log?
              </span>
              <button
                type="button"
                disabled={isCloudSyncing}
                onClick={async () => {
                  const res = await resetAllOperationalData();
                  setConfirmResetOps(false);
                  if (res.ok) onSuccessToast(res.message);
                  else onErrorToast(res.message);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-red-700 hover:bg-red-800 cursor-pointer disabled:opacity-50"
              >
                Ya, Reset Sekarang
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetOps(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isCloudSyncing}
              onClick={() => setConfirmResetOps(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 cursor-pointer disabled:opacity-50"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Reset Kosongkan Semua Data Operasional</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
