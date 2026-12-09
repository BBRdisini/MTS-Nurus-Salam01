export type UserRole =
  | 'super_admin'
  | 'admin_madrasah'
  | 'panitia_spmb'
  | 'guru'
  | 'siswa'
  | 'wali_murid';

export type AccountApprovalStatus = 'pending' | 'approved' | 'rejected';

export type PortalModule =
  | 'super_admin_control'
  | 'user_management'
  | 'cms'
  | 'media'
  | 'spmb_admin'
  | 'academic_admin'
  | 'grading'
  | 'student_portal'
  | 'fonnte_security';

export interface SpmbFormInput {
  fullName: string;
  nisn: string;
  birthPlace: string;
  birthDate: string;
  gender: 'L' | 'P';
  previousSchool: string;
  parentName: string;
  whatsapp: string;
  address: string;
  waveId: string;
  paymentMethod: 'transfer' | 'qris' | 'tunai';
  docKK: string;
  docAkta: string;
  docFoto: string;
  docIjazah: string;
}

export interface NewAccountRegistrationInput {
  fullName: string;
  username: string;
  email: string;
  whatsapp: string;
  password: string;
  role: UserRole;
  linkedNisn?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

/**
 * Normalizes Indonesian / international phone input into clean wa.me digits.
 * Handles formats like '+06282326110578', '+62 823-2611-0578', '082326110578', '6282326110578'.
 */
export function normalizeWhatsappNumber(raw: string): string {
  const digits = (raw || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('062')) {
    return `62${digits.slice(3)}`;
  }
  if (digits.startsWith('62')) {
    return digits;
  }
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

/**
 * Builds a valid WhatsApp click-to-chat URL with optional pre-filled message.
 */
export function buildWhatsappChatUrl(phone: string, message?: string): string {
  const normalized = normalizeWhatsappNumber(phone);
  if (!normalized) return 'https://wa.me/6282326110578';
  const base = `https://wa.me/${normalized}`;
  return message && message.trim()
    ? `${base}?text=${encodeURIComponent(message.trim())}`
    : base;
}

/**
 * Validates SPMB 2027/2028 registration form against firebase-blueprint.json constraints.
 */
export function validateSpmbForm(input: SpmbFormInput): ValidationResult {
  const errors: Record<string, string> = {};

  const fullName = input.fullName.trim();
  if (fullName.length < 2 || fullName.length > 150) {
    errors.fullName = 'Nama lengkap wajib diisi (2–150 karakter).';
  }

  const nisn = input.nisn.trim();
  if (!/^[0-9]{5,20}$/.test(nisn)) {
    errors.nisn = 'NISN wajib berupa angka (5–20 digit).';
  }

  const birthPlace = input.birthPlace.trim();
  if (birthPlace.length < 2 || birthPlace.length > 100) {
    errors.birthPlace = 'Tempat lahir wajib diisi (2–100 karakter).';
  }

  const birthDate = input.birthDate.trim();
  if (birthDate.length < 8 || birthDate.length > 20) {
    errors.birthDate = 'Tanggal lahir wajib dipilih.';
  }

  if (input.gender !== 'L' && input.gender !== 'P') {
    errors.gender = 'Jenis kelamin wajib dipilih (L/P).';
  }

  const previousSchool = input.previousSchool.trim();
  if (previousSchool.length < 2 || previousSchool.length > 150) {
    errors.previousSchool = 'Asal SD/MI wajib diisi (2–150 karakter).';
  }

  const parentName = input.parentName.trim();
  if (parentName.length < 2 || parentName.length > 150) {
    errors.parentName = 'Nama orang tua/wali wajib diisi (2–150 karakter).';
  }

  const whatsapp = input.whatsapp.trim();
  if (!/^[0-9+\-\s]{8,24}$/.test(whatsapp) || normalizeWhatsappNumber(whatsapp).length < 9) {
    errors.whatsapp = 'Nomor WhatsApp wajib berupa angka valid (8–24 digit).';
  }

  const address = input.address.trim();
  if (address.length < 5 || address.length > 500) {
    errors.address = 'Alamat lengkap wajib diisi (5–500 karakter).';
  }

  if (!input.waveId || input.waveId.trim().length < 2) {
    errors.waveId = 'Gelombang pendaftaran wajib dipilih.';
  }

  if (!['transfer', 'qris', 'tunai'].includes(input.paymentMethod)) {
    errors.paymentMethod = 'Metode pembayaran wajib dipilih.';
  }

  if (!input.docKK.trim()) {
    errors.docKK = 'Berkas Kartu Keluarga (KK) wajib diunggah.';
  }
  if (!input.docAkta.trim()) {
    errors.docAkta = 'Berkas Akta Kelahiran wajib diunggah.';
  }
  if (!input.docFoto.trim()) {
    errors.docFoto = 'Berkas Pas Foto wajib diunggah.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validates new account registration inputs before creating a pending account.
 * Requires an active WhatsApp number so Guru and Admin can contact the user directly.
 */
export function validateAccountRegistration(
  input: NewAccountRegistrationInput,
  options?: { isPublicRegistration?: boolean }
): ValidationResult {
  const errors: Record<string, string> = {};

  const fullName = input.fullName.trim();
  if (fullName.length < 3 || fullName.length > 120) {
    errors.fullName = 'Nama lengkap wajib diisi (3–120 karakter).';
  }

  const username = input.username.trim();
  if (!/^[a-zA-Z0-9._\-]{3,40}$/.test(username)) {
    errors.username = 'Username wajib 3–40 karakter (huruf, angka, titik, atau strip).';
  }

  const email = input.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Alamat email tidak valid.';
  }

  const whatsapp = (input.whatsapp || '').trim();
  const normalizedWa = normalizeWhatsappNumber(whatsapp);
  if (!whatsapp || !/^[0-9+\-\s]{9,24}$/.test(whatsapp) || normalizedWa.length < 9 || normalizedWa.length > 16) {
    errors.whatsapp = 'Nomor WhatsApp aktif wajib diisi (contoh: 082326110578 atau +06282326110578).';
  }

  if (!input.password || input.password.length < 6 || input.password.length > 64) {
    errors.password = 'Password wajib minimal 6 karakter.';
  }

  const allowedRoles: UserRole[] = options?.isPublicRegistration
    ? ['guru', 'siswa', 'wali_murid']
    : [
        'super_admin',
        'admin_madrasah',
        'panitia_spmb',
        'guru',
        'siswa',
        'wali_murid',
      ];
  if (!allowedRoles.includes(input.role)) {
    errors.role = options?.isPublicRegistration
      ? 'Pendaftaran mandiri hanya tersedia untuk peran Wali Murid, Siswa, atau Guru.'
      : 'Role akun tidak valid.';
  }

  if ((input.role === 'siswa' || input.role === 'wali_murid') && (!input.linkedNisn || !input.linkedNisn.trim())) {
    errors.linkedNisn = 'NISN siswa/anak didik wajib dipilih untuk akun Siswa atau Wali Murid.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Blocks javascript:, vbscript:, data:text/html and other unsafe URI schemes in external links.
 */
export function sanitizeExternalUrl(rawUrl: string | undefined | null, fallback = '#'): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) {
    return trimmed;
  }
  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

/**
 * Validates image/media src values, allowing relative paths, https/http URLs,
 * and safe raster data:image/* URIs (blocking SVG HTML/script payloads and javascript: URLs).
 */
export function sanitizeMediaUrl(rawUrl: string | undefined | null, fallback = ''): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  if (/^data:image\/(png|jpe?g|webp|gif|avif|bmp);base64,[a-zA-Z0-9+/=\s]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^data:video\/(mp4|webm|ogg);base64,[a-zA-Z0-9+/=\s]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

/**
 * Strips path traversal tokens, control characters, and caps uploaded file names.
 */
export function sanitizeUploadedFileName(rawName: string | undefined | null, maxLen = 120): string {
  const cleaned = (rawName || '')
    .replace(/[/\\]/g, '_')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\.\.+/g, '.')
    .trim();
  return (cleaned || 'berkas').slice(0, maxLen);
}

const FORBIDDEN_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Recursively clones plain JSON structures while omitting prototype-pollution keys.
 */
export function stripDangerousKeys<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeys(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const cleanObj: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_PROTO_KEYS.has(key)) continue;
      cleanObj[key] = stripDangerousKeys(val);
    }
    return cleanObj as T;
  }
  return value;
}

/**
 * Safely parses JSON while stripping __proto__, constructor, and prototype keys.
 */
export function safeJsonParse<T>(rawText: string | null | undefined, fallback: T): T {
  if (!rawText || typeof rawText !== 'string') return fallback;
  try {
    const parsed = JSON.parse(rawText, (key, val) =>
      FORBIDDEN_PROTO_KEYS.has(key) ? undefined : val
    );
    return (parsed === undefined ? fallback : stripDangerousKeys(parsed)) as T;
  } catch {
    return fallback;
  }
}

/**
 * Neutralizes spreadsheet/CSV formula injection prefixes (=, +, -, @, Tab, CR).
 */
export function neutralizeSpreadsheetCell(value: string | number | null | undefined): string | number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const text = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    return `'${text}`;
  }
  return text;
}

/**
 * Generates a unique SPMB registration number matching ^[A-Z0-9\-]+$
 */
export function generateSpmbRegNumber(nisn: string, sequence: number): string {
  const cleanNisn = nisn.replace(/[^0-9]/g, '').slice(-4).padStart(4, '0');
  const seqStr = String(Math.max(1, sequence)).padStart(3, '0');
  return `SPMB-2027-${cleanNisn}-${seqStr}`;
}

/**
 * Calculates final weighted academic score and predicate for Rapor Digital.
 */
export function calculateFinalGrade(scores: {
  tugas: number;
  uts: number;
  uas: number;
  praktik: number;
  weights?: { tugas: number; uts: number; uas: number; praktik: number };
}): { finalScore: number; predicate: 'A' | 'B' | 'C' | 'D'; description: string } {
  const w = scores.weights || { tugas: 0.25, uts: 0.25, uas: 0.3, praktik: 0.2 };
  const raw =
    scores.tugas * w.tugas +
    scores.uts * w.uts +
    scores.uas * w.uas +
    scores.praktik * w.praktik;
  const finalScore = Math.round(Math.min(100, Math.max(0, raw)) * 10) / 10;

  if (finalScore >= 88) {
    return {
      finalScore,
      predicate: 'A',
      description: 'Sangat Baik — Menguasai seluruh kompetensi dengan sangat memuaskan.',
    };
  }
  if (finalScore >= 78) {
    return {
      finalScore,
      predicate: 'B',
      description: 'Baik — Menguasai kompetensi utama dengan konsisten.',
    };
  }
  if (finalScore >= 68) {
    return {
      finalScore,
      predicate: 'C',
      description: 'Cukup — Memenuhi batas ketuntasan minimal, perlu penguatan.',
    };
  }
  return {
    finalScore,
    predicate: 'D',
    description: 'Perlu Bimbingan — Memerlukan pendampingan remedial terfokus.',
  };
}

/**
 * Enforces Role-Based Access Control (RBAC) across the 6 madrasah roles,
 * taking into account account approval status ('pending' accounts cannot access workspace modules).
 */
export function canRoleAccessModule(
  role: UserRole,
  module: PortalModule,
  approvalStatus: AccountApprovalStatus = 'approved'
): boolean {
  if (approvalStatus !== 'approved') {
    return false;
  }

  const matrix: Record<UserRole, PortalModule[]> = {
    super_admin: [
      'super_admin_control',
      'user_management',
      'cms',
      'media',
      'spmb_admin',
      'academic_admin',
      'grading',
      'student_portal',
      'fonnte_security',
    ],
    admin_madrasah: [
      'user_management',
      'cms',
      'media',
      'spmb_admin',
      'academic_admin',
      'grading',
      'student_portal',
    ],
    panitia_spmb: ['spmb_admin', 'media'],
    guru: ['grading', 'academic_admin'],
    siswa: ['student_portal'],
    wali_murid: ['student_portal'],
  };

  return matrix[role]?.includes(module) ?? false;
}

/**
 * Checks whether an actor role has permission to approve, manage, view, and edit
 * the password & credentials of a target user role.
 * - super_admin and admin_madrasah can manage all accounts including viewing/editing passwords
 *   for guru, siswa, wali_murid, panitia_spmb, and admin_madrasah.
 */
export function canManageAccountAndPassword(
  actorRole: UserRole,
  targetRole: UserRole,
  actorApprovalStatus: AccountApprovalStatus = 'approved'
): boolean {
  if (actorApprovalStatus !== 'approved') {
    return false;
  }
  if (actorRole === 'super_admin' || actorRole === 'admin_madrasah') {
    return Boolean(targetRole);
  }
  return false;
}

export interface StudentSummaryForRanking {
  nisn: string;
  fullName: string;
  className: string;
  parentName?: string;
}

export interface GradeSummaryForRanking {
  studentNisn: string;
  subjectCode: string;
  subjectName: string;
  tugas: number;
  uts: number;
  uas: number;
  praktik: number;
  finalScore: number;
  predicate: 'A' | 'B' | 'C' | 'D';
  description: string;
  attendanceHadir?: number;
  attendanceIzin?: number;
  attendanceSakit?: number;
}

export interface ClassRankingEntry {
  rank: number;
  nisn: string;
  fullName: string;
  className: string;
  parentName: string;
  subjectCount: number;
  totalScore: number;
  averageScore: number;
  predicate: 'A' | 'B' | 'C' | 'D';
  grades: GradeSummaryForRanking[];
}

/**
 * Calculates full class learning result rankings sorted by highest averageScore & totalScore.
 * Allows Wali Murid and Siswa to see the entire class leaderboard and inspect their own child in detail.
 */
export function calculateClassRankings(
  students: StudentSummaryForRanking[],
  grades: GradeSummaryForRanking[],
  className: string
): ClassRankingEntry[] {
  const classStudents = students.filter(
    (s) => !className || s.className.toUpperCase() === className.toUpperCase()
  );

  const computed = classStudents.map((stu) => {
    const stuGrades = grades.filter((g) => g.studentNisn === stu.nisn);
    const subjectCount = stuGrades.length;
    const rawTotal = stuGrades.reduce((sum, g) => sum + Number(g.finalScore || 0), 0);
    const totalScore = Math.round(rawTotal * 10) / 10;
    const averageScore =
      subjectCount > 0 ? Math.round((rawTotal / subjectCount) * 10) / 10 : 0;

    let predicate: 'A' | 'B' | 'C' | 'D' = 'D';
    if (averageScore >= 88) predicate = 'A';
    else if (averageScore >= 78) predicate = 'B';
    else if (averageScore >= 68) predicate = 'C';

    return {
      rank: 0,
      nisn: stu.nisn,
      fullName: stu.fullName,
      className: stu.className,
      parentName: stu.parentName || '-',
      subjectCount,
      totalScore,
      averageScore,
      predicate,
      grades: stuGrades,
    };
  });

  computed.sort((a, b) => {
    if (b.averageScore !== a.averageScore) {
      return b.averageScore - a.averageScore;
    }
    if (b.totalScore !== a.totalScore) {
      return b.totalScore - a.totalScore;
    }
    return a.fullName.localeCompare(b.fullName, 'id');
  });

  return computed.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}

/**
 * Formats official WhatsApp messages sent via the server-side Fonnte gateway.
 */
export function formatFonnteNotificationMessage(params: {
  type: 'registration' | 'payment_verified' | 'selection_result' | 'academic_report';
  recipientName: string;
  regNumber?: string;
  statusLabel?: string;
}): string {
  const header = `*MTs NU NURUSSALAM KUDUS*\n_Jl. Raya Besito No. 47 A, Gebog, Kudus_\n\nAssalamu'alaikum Wr. Wb., Yth. *${params.recipientName}*,`;
  const footer = `\n\nAdmin Resmi Madrasah: https://wa.me/6282326110578\nWassalamu'alaikum Wr. Wb.`;

  switch (params.type) {
    case 'registration':
      return `${header}\n\nPendaftaran SPMB Tahun Ajaran 2027/2028 telah kami terima dengan Nomor Pendaftaran: *${params.regNumber || '-'}*.\nSilakan simpan bukti pendaftaran dan pantau status verifikasi melalui portal SPMB.${footer}`;
    case 'payment_verified':
      return `${header}\n\nPembayaran dan berkas pendaftaran SPMB Nomor *${params.regNumber || '-'}* telah *TERVERIFIKASI* oleh Panitia SPMB MTs NU NURUSSALAM KUDUS.${footer}`;
    case 'selection_result':
      return `${header}\n\nHasil Seleksi SPMB 2027/2028 untuk Nomor *${params.regNumber || '-'}*: *${params.statusLabel || 'TERVERIFIKASI'}*.\nSilakan buka portal SPMB untuk tahapan daftar ulang.${footer}`;
    case 'academic_report':
      return `${header}\n\nPembaruan data akademik dan Rapor Digital peserta didik telah diterbitkan di Portal Akademik MTs NU NURUSSALAM KUDUS (${params.statusLabel || 'Semester Aktif'}).${footer}`;
  }
}

export type IslamicWaTemplateId =
  | 'account_approved'
  | 'account_verification'
  | 'academic_progress'
  | 'attendance_check'
  | 'exam_reminder'
  | 'spmb_info'
  | 'teacher_coord'
  | 'contact_admin';

export interface IslamicWaTemplate {
  id: IslamicWaTemplateId;
  title: string;
  category: 'Admin & Akun' | 'Guru & Akademik' | 'SPMB & Umum';
  audience: string;
  buildMessage: (params: {
    recipientName: string;
    studentName?: string;
    senderName?: string;
  }) => string;
}

export const ISLAMIC_WA_TEMPLATES: IslamicWaTemplate[] = [
  {
    id: 'account_approved',
    title: 'Persetujuan Akun Portal',
    category: 'Admin & Akun',
    audience: 'Pengguna Baru (Guru / Siswa / Wali Murid)',
    buildMessage: ({ recipientName, senderName }) =>
      `Assalamu'alaikum Wr. Wb.\n\nYth. Bapak/Ibu/Ananda *${recipientName}*,\nKami dari ${senderName || 'Admin MTs NU NURUSSALAM KUDUS'} menginformasikan bahwa pendaftaran akun Portal Anda telah disetujui dan aktif. Silakan masuk kembali menggunakan username terdaftar.\n\nJazakumullahu khairan katsiran.\nWassalamu'alaikum Wr. Wb.`,
  },
  {
    id: 'account_verification',
    title: 'Verifikasi Akun Baru (Pending)',
    category: 'Admin & Akun',
    audience: 'Pendaftar Akun Pending',
    buildMessage: ({ recipientName, senderName }) =>
      `Assalamu'alaikum Wr. Wb.\n\nYth. *${recipientName}*,\nKami dari ${senderName || 'Admin MTs NU NURUSSALAM KUDUS'} bermaksud memverifikasi data pendaftaran akun Portal Anda agar segera dapat diaktifkan. Mohon konfirmasi kesesuaian nama lengkap dan peran/NISN terkait.\n\nTerima kasih atas perhatiannya.\nWassalamu'alaikum Wr. Wb.`,
  },
  {
    id: 'academic_progress',
    title: 'Laporan Perkembangan Belajar',
    category: 'Guru & Akademik',
    audience: 'Wali Murid / Orang Tua',
    buildMessage: ({ recipientName, studentName, senderName }) =>
      `Assalamu'alaikum Wr. Wb.\n\nYth. *${recipientName}*${studentName ? ` (Wali dari *${studentName}*)` : ''},\nKami dari ${senderName || 'Dewan Guru MTs NU NURUSSALAM KUDUS'} bermaksud menyampaikan perkembangan belajar serta pembinaan akhlak Ananda di madrasah. Semoga Allah SWT senantiasa memudahkan ikhtiar pendidikan kita.\n\nMohon berkenan meluangkan waktu untuk berkoordinasi.\nWassalamu'alaikum Wr. Wb.`,
  },
  {
    id: 'attendance_check',
    title: 'Konfirmasi Kehadiran Siswa',
    category: 'Guru & Akademik',
    audience: 'Wali Murid / Siswa',
    buildMessage: ({ recipientName, studentName, senderName }) =>
      `Assalamu'alaikum Wr. Wb.\n\nYth. *${recipientName}*${studentName ? ` (Wali dari *${studentName}*)` : ''},\nKami dari ${senderName || 'Guru/Wali Kelas MTs NU NURUSSALAM KUDUS'} mengonfirmasi kehadiran Ananda pada pembelajaran hari ini. Mohon berkenan memberi kabar apabila berhalangan hadir. Semoga senantiasa diberi kesehatan dan keberkahan.\n\nWassalamu'alaikum Wr. Wb.`,
  },
  {
    id: 'exam_reminder',
    title: 'Pengingat Tugas & Evaluasi',
    category: 'Guru & Akademik',
    audience: 'Siswa / Wali Murid',
    buildMessage: ({ recipientName, studentName, senderName }) =>
      `Assalamu'alaikum Wr. Wb.\n\nYth. *${recipientName}*${studentName ? ` / Ananda *${studentName}*` : ''},\nMengingatkan penyelesaian tugas dan persiapan evaluasi belajar di MTs NU NURUSSALAM KUDUS. Semoga Allah SWT karuniakan ilmu yang bermanfaat dan kemudahan dalam belajar.\n\nSalam takzim,\n${senderName || 'Guru MTs NU NURUSSALAM KUDUS'}\nWassalamu'alaikum Wr. Wb.`,
  },
  {
    id: 'spmb_info',
    title: 'Informasi & Verifikasi SPMB',
    category: 'SPMB & Umum',
    audience: 'Calon Wali / Siswa Baru',
    buildMessage: ({ recipientName }) =>
      `Assalamu'alaikum Wr. Wb.\n\nYth. Bapak/Ibu *${recipientName}*,\nTerima kasih atas kepercayaan mendaftar di *MTs NU NURUSSALAM KUDUS* (Jl. Raya Besito No. 47 A, Gebog, Kudus). Silakan melengkapi berkas atau memantau status SPMB TA 2027/2028 melalui portal resmi kami.\n\nJazakumullahu khairan.\nWassalamu'alaikum Wr. Wb.`,
  },
  {
    id: 'teacher_coord',
    title: 'Koordinasi Dewan Guru & Staf',
    category: 'Guru & Akademik',
    audience: 'Sesama Guru / Admin',
    buildMessage: ({ recipientName, senderName }) =>
      `Assalamu'alaikum Wr. Wb.\n\nYth. *${recipientName}*,\nMohon izin berkoordinasi terkait agenda akademik dan kegiatan pembelajaran di MTs NU NURUSSALAM KUDUS. Mohon konfirmasinya apabila telah berkenan.\n\nJazakumullahu khairan,\n${senderName || 'Admin MTs NU NURUSSALAM KUDUS'}\nWassalamu'alaikum Wr. Wb.`,
  },
  {
    id: 'contact_admin',
    title: 'Sapaan ke Admin Madrasah',
    category: 'SPMB & Umum',
    audience: 'Menghubungi Admin (+06282326110578)',
    buildMessage: ({ recipientName, senderName }) =>
      `Assalamu'alaikum Wr. Wb.\n\nYth. ${recipientName || 'Admin MTs NU NURUSSALAM KUDUS'},\nPerkenalkan saya *${senderName || 'Pengguna Portal'}*, mohon izin menanyakan informasi layanan madrasah / persetujuan akun Portal MTs NU NURUSSALAM KUDUS.\n\nTerima kasih atas bantuannya.\nWassalamu'alaikum Wr. Wb.`,
  },
];

export function formatIslamicWaTemplate(
  templateId: IslamicWaTemplateId,
  params: {
    recipientName: string;
    studentName?: string;
    senderName?: string;
  }
): string {
  const tpl =
    ISLAMIC_WA_TEMPLATES.find((t) => t.id === templateId) || ISLAMIC_WA_TEMPLATES[0];
  return tpl.buildMessage(params);
}

export interface VideoSourceInfo {
  kind: 'empty' | 'iframe_embed' | 'direct_video' | 'external';
  playableUrl: string;
  providerLabel: string;
  videoId?: string;
  isEmbeddable: boolean;
}

/**
 * Normalizes any video URL entered by Admin in CMS (YouTube watch/shorts/live/embed,
 * youtu.be, Vimeo, Google Drive, direct MP4/WebM/Ogg, or data:video URI) into a
 * browser-playable embed or <video> source without throwing on malformed input.
 */
export function parseVideoSource(rawUrl: string): VideoSourceInfo {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return {
      kind: 'empty',
      playableUrl: '',
      providerLabel: 'Belum ada video disematkan',
      isEmbeddable: false,
    };
  }

  // Reject dangerous URI schemes immediately
  if (/^(javascript|vbscript|data:text\/html):/i.test(trimmed)) {
    return {
      kind: 'empty',
      playableUrl: '',
      providerLabel: 'URL video tidak valid / ditolak demi keamanan',
      isEmbeddable: false,
    };
  }

  // Direct uploaded or encoded video file (allow only video mime types and blob URLs)
  if (
    /^data:video\/(mp4|webm|ogg);base64,/i.test(trimmed) ||
    /^blob:https?:\/\//i.test(trimmed)
  ) {
    return {
      kind: 'direct_video',
      playableUrl: trimmed,
      providerLabel: 'File Video Unggahan Langsung',
      isEmbeddable: true,
    };
  }

  // Try parsing as URL (allow missing protocol like youtube.com/... or youtu.be/...)
  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  if (hasScheme && !/^https?:/i.test(trimmed)) {
    return {
      kind: 'empty',
      playableUrl: '',
      providerLabel: 'Skema URL video harus HTTP atau HTTPS',
      isEmbeddable: false,
    };
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        kind: 'empty',
        playableUrl: '',
        providerLabel: 'Skema URL video harus HTTP atau HTTPS',
        isEmbeddable: false,
      };
    }

    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const pathParts = parsed.pathname.split('/').filter(Boolean);

    // Direct video file URL (.mp4, .webm, .ogg, .m4v)
    if (/\.(mp4|webm|ogg|m4v)$/i.test(parsed.pathname)) {
      return {
        kind: 'direct_video',
        playableUrl: parsed.toString(),
        providerLabel: 'Video MP4 / WebM Langsung',
        isEmbeddable: true,
      };
    }

    // youtu.be/<id>
    if (host === 'youtu.be' && pathParts[0] && /^[a-zA-Z0-9_-]{6,24}$/.test(pathParts[0])) {
      const videoId = pathParts[0];
      return {
        kind: 'iframe_embed',
        playableUrl: `https://www.youtube.com/embed/${videoId}?rel=0`,
        providerLabel: 'YouTube (Auto-Embed)',
        videoId,
        isEmbeddable: true,
      };
    }

    // youtube.com / m.youtube.com / youtube-nocookie.com
    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      let videoId = '';
      if (parsed.pathname === '/watch' || parsed.pathname === '/') {
        videoId = parsed.searchParams.get('v') || '';
      } else if (
        pathParts[0] === 'embed' ||
        pathParts[0] === 'shorts' ||
        pathParts[0] === 'live' ||
        pathParts[0] === 'v'
      ) {
        videoId = pathParts[1] || '';
      }

      if (videoId && /^[a-zA-Z0-9_-]{6,24}$/.test(videoId)) {
        const cleanHost =
          host === 'youtube-nocookie.com' ? 'www.youtube-nocookie.com' : 'www.youtube.com';
        return {
          kind: 'iframe_embed',
          playableUrl: `https://${cleanHost}/embed/${videoId}?rel=0`,
          providerLabel: 'YouTube (Auto-Embed)',
          videoId,
          isEmbeddable: true,
        };
      }
    }

    // Vimeo: vimeo.com/<id> or player.vimeo.com/video/<id>
    if (host === 'vimeo.com' && /^\d{4,20}$/.test(pathParts[0] || '')) {
      return {
        kind: 'iframe_embed',
        playableUrl: `https://player.vimeo.com/video/${pathParts[0]}`,
        providerLabel: 'Vimeo (Auto-Embed)',
        videoId: pathParts[0],
        isEmbeddable: true,
      };
    }
    if (host === 'player.vimeo.com' && pathParts[0] === 'video' && /^\d{4,20}$/.test(pathParts[1] || '')) {
      return {
        kind: 'iframe_embed',
        playableUrl: `https://player.vimeo.com/video/${pathParts[1]}`,
        providerLabel: 'Vimeo Embed',
        videoId: pathParts[1],
        isEmbeddable: true,
      };
    }

    // Google Drive file share -> preview
    if (
      host === 'drive.google.com' &&
      pathParts[0] === 'file' &&
      pathParts[1] === 'd' &&
      /^[a-zA-Z0-9_-]{8,120}$/.test(pathParts[2] || '')
    ) {
      return {
        kind: 'iframe_embed',
        playableUrl: `https://drive.google.com/file/d/${pathParts[2]}/preview`,
        providerLabel: 'Google Drive Video (Auto-Preview)',
        videoId: pathParts[2],
        isEmbeddable: true,
      };
    }

    return {
      kind: 'external',
      playableUrl: parsed.toString(),
      providerLabel: 'Tautan Video / Kanal Eksternal',
      isEmbeddable: false,
    };
  } catch {
    return {
      kind: 'empty',
      playableUrl: '',
      providerLabel: 'Tautan Video Tidak Valid',
      isEmbeddable: false,
    };
  }
}

export interface SearchableStudentItem {
  id: string;
  nisn: string;
  fullName: string;
  className: string;
  parentName?: string;
}

/**
 * Searches students quickly by NISN, full name, class name, or parent name.
 * Prioritizes exact NISN match and prefix matches for fast lookup.
 */
export function filterStudentsByQuery<T extends SearchableStudentItem>(
  students: T[],
  rawQuery: string,
  limit = 12
): T[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return students.slice(0, limit);
  }

  const scored: Array<{ student: T; score: number }> = [];
  for (const s of students) {
    const nisn = s.nisn.trim().toLowerCase();
    const name = s.fullName.trim().toLowerCase();
    const cls = s.className.trim().toLowerCase();
    const parent = (s.parentName || '').trim().toLowerCase();

    if (nisn === q) {
      scored.push({ student: s, score: 100 });
    } else if (nisn.startsWith(q)) {
      scored.push({ student: s, score: 85 });
    } else if (name === q) {
      scored.push({ student: s, score: 80 });
    } else if (name.startsWith(q)) {
      scored.push({ student: s, score: 70 });
    } else if (name.includes(q)) {
      scored.push({ student: s, score: 55 });
    } else if (nisn.includes(q)) {
      scored.push({ student: s, score: 50 });
    } else if (cls.includes(q) || parent.includes(q)) {
      scored.push({ student: s, score: 30 });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.student.fullName.localeCompare(b.student.fullName));
  return scored.slice(0, limit).map((item) => item.student);
}

/**
 * Resolves an unambiguous student match when the user types an exact NISN
 * or an exact unique full name.
 */
export function findExactStudentByQuery<T extends SearchableStudentItem>(
  students: T[],
  rawQuery: string
): T | undefined {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return undefined;

  const exactNisn = students.find((s) => s.nisn.trim().toLowerCase() === q);
  if (exactNisn) return exactNisn;

  const exactNameMatches = students.filter((s) => s.fullName.trim().toLowerCase() === q);
  if (exactNameMatches.length === 1) {
    return exactNameMatches[0];
  }
  return undefined;
}

export type LoginAttemptStatus =
  | 'success'
  | 'failed_password'
  | 'failed_unknown'
  | 'pending_account'
  | 'rejected_account'
  | 'blocked_maintenance';

export interface LoginActivityRecord {
  id: string;
  identifierUsed: string;
  matchedAccountId?: string;
  matchedUsername?: string;
  matchedFullName?: string;
  role?: UserRole;
  status: LoginAttemptStatus;
  method: 'Kredensial Portal' | 'Google Auth' | 'Pendaftaran Akun';
  reason: string;
  timestamp: string;
  isoTimestamp: string;
  deviceInfo: string;
}

export interface SiteMaintenanceConfig {
  isMaintenanceMode: boolean;
  maintenanceTitle: string;
  maintenanceMessage: string;
  estimatedReopen: string;
  blockNonSuperAdminPortalLogin: boolean;
  updatedAt: string;
  updatedBy: string;
}

export const DEFAULT_SITE_MAINTENANCE: SiteMaintenanceConfig = {
  isMaintenanceMode: false,
  maintenanceTitle: 'Website Sedang Dalam Pemeliharaan Sementara',
  maintenanceMessage:
    'Mohon maaf atas ketidaknyamanannya. Portal publik MTs NU NURUSSALAM KUDUS sedang dinonaktifkan sementara oleh Super Admin untuk pembaruan data dan peningkatan layanan.',
  estimatedReopen: 'InsyaAllah segera aktif kembali dalam waktu dekat',
  blockNonSuperAdminPortalLogin: false,
  updatedAt: '',
  updatedBy: 'Super Admin',
};

/**
 * Only an approved Super Admin has access to Super Admin control features
 * (JSON system generator, temporary website toggle, and login activity monitor).
 */
export function canAccessSuperAdminTools(
  role: UserRole,
  approvalStatus: AccountApprovalStatus = 'approved'
): boolean {
  return role === 'super_admin' && approvalStatus === 'approved';
}

export function isAttemptFailureStatus(status: LoginAttemptStatus): boolean {
  return status !== 'success';
}

export function filterLoginActivities(
  logs: LoginActivityRecord[],
  filter: 'all' | 'success' | 'attempts',
  rawQuery = ''
): LoginActivityRecord[] {
  const q = rawQuery.trim().toLowerCase();
  return logs.filter((entry) => {
    if (filter === 'success' && entry.status !== 'success') return false;
    if (filter === 'attempts' && entry.status === 'success') return false;
    if (!q) return true;
    const haystack = [
      entry.identifierUsed,
      entry.matchedUsername || '',
      entry.matchedFullName || '',
      entry.role || '',
      entry.reason,
      entry.method,
      entry.timestamp,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function summarizeLoginActivities(logs: LoginActivityRecord[]): {
  total: number;
  successCount: number;
  failedAttemptCount: number;
  pendingBlockedCount: number;
  latestSuccess?: LoginActivityRecord;
  latestAttempt?: LoginActivityRecord;
} {
  let successCount = 0;
  let failedAttemptCount = 0;
  let pendingBlockedCount = 0;
  let latestSuccess: LoginActivityRecord | undefined;
  let latestAttempt: LoginActivityRecord | undefined;

  for (const log of logs) {
    if (log.status === 'success') {
      successCount += 1;
      if (!latestSuccess) latestSuccess = log;
    } else {
      failedAttemptCount += 1;
      if (!latestAttempt) latestAttempt = log;
      if (log.status === 'pending_account' || log.status === 'blocked_maintenance') {
        pendingBlockedCount += 1;
      }
    }
  }

  return {
    total: logs.length,
    successCount,
    failedAttemptCount,
    pendingBlockedCount,
    latestSuccess,
    latestAttempt,
  };
}

/**
 * Determines whether public routes should display the maintenance screen.
 * /portal always remains accessible so Super Admin can sign in and re-enable the website.
 */
export function isSiteBlockedForVisitor(params: {
  siteControl: SiteMaintenanceConfig;
  pathname: string;
  isLoggedIn: boolean;
  activeRole: UserRole;
  approvalStatus: AccountApprovalStatus;
}): boolean {
  if (!params.siteControl.isMaintenanceMode) return false;
  if (params.pathname.startsWith('/portal')) return false;
  if (
    params.isLoggedIn &&
    params.activeRole === 'super_admin' &&
    params.approvalStatus === 'approved'
  ) {
    return false;
  }
  return true;
}

export type SuperAdminJsonScope =
  | 'full_system'
  | 'cms_only'
  | 'accounts_and_logs'
  | 'academic_and_spmb';

export function redactAccountSecretsForExport(accounts: unknown[]): unknown[] {
  return accounts.map((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return entry;
    const obj = stripDangerousKeys(entry as Record<string, unknown>);
    if ('password' in obj) {
      return {
        ...obj,
        password: '••••••••',
      };
    }
    return obj;
  });
}

export function buildSuperAdminJsonBundle(params: {
  scope: SuperAdminJsonScope;
  siteControl: SiteMaintenanceConfig;
  cms: Record<string, unknown>;
  accounts: unknown[];
  loginActivities: LoginActivityRecord[];
  spmbRegistrations: unknown[];
  students: unknown[];
  teachers: unknown[];
  classes: unknown[];
  subjects: unknown[];
  grades: unknown[];
  auditLogs: unknown[];
}): Record<string, unknown> {
  const baseHeader = {
    schemaVersion: '1.0',
    application: 'MTs NU NURUSSALAM KUDUS — Portal Terpadu',
    npsn: '20364157',
    scope: params.scope,
    generatedAt: new Date().toISOString(),
    generatedByRole: 'super_admin',
  };

  if (params.scope === 'cms_only') {
    return {
      ...baseHeader,
      siteControl: params.siteControl,
      cms: params.cms,
    };
  }

  const sanitizedAccounts = redactAccountSecretsForExport(params.accounts);

  if (params.scope === 'accounts_and_logs') {
    return {
      ...baseHeader,
      siteControl: params.siteControl,
      accounts: sanitizedAccounts,
      loginActivities: params.loginActivities,
      auditLogs: params.auditLogs,
    };
  }

  if (params.scope === 'academic_and_spmb') {
    return {
      ...baseHeader,
      spmbRegistrations: params.spmbRegistrations,
      academic: {
        students: params.students,
        teachers: params.teachers,
        classes: params.classes,
        subjects: params.subjects,
        grades: params.grades,
      },
    };
  }

  return {
    ...baseHeader,
    siteControl: params.siteControl,
    cms: params.cms,
    accounts: sanitizedAccounts,
    loginActivities: params.loginActivities,
    spmbRegistrations: params.spmbRegistrations,
    academic: {
      students: params.students,
      teachers: params.teachers,
      classes: params.classes,
      subjects: params.subjects,
      grades: params.grades,
    },
    auditLogs: params.auditLogs,
  };
}

export function validateSuperAdminJsonImport(rawText: string): {
  ok: boolean;
  error?: string;
  parsed?: Record<string, unknown>;
  detectedSections: string[];
} {
  if (!rawText || rawText.length > 4 * 1024 * 1024) {
    return {
      ok: false,
      error: 'Ukuran teks JSON melebihi batas maksimal 4 MB.',
      detectedSections: [],
    };
  }
  const parsed = safeJsonParse<unknown>(rawText, null);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'JSON harus berupa objek konfigurasi yang valid.',
      detectedSections: [],
    };
  }

  const obj = parsed as Record<string, unknown>;
  const detectedSections: string[] = [];
  if (obj.siteControl && typeof obj.siteControl === 'object') detectedSections.push('siteControl');
  if (obj.cms && typeof obj.cms === 'object') detectedSections.push('cms');
  if (obj.hero && typeof obj.hero === 'object') detectedSections.push('cms_direct');
  if (Array.isArray(obj.accounts)) detectedSections.push('accounts');
  if (Array.isArray(obj.loginActivities)) detectedSections.push('loginActivities');
  if (Array.isArray(obj.spmbRegistrations)) detectedSections.push('spmbRegistrations');
  if (obj.academic && typeof obj.academic === 'object') detectedSections.push('academic');

  if (detectedSections.length === 0) {
    return {
      ok: false,
      error:
        'Struktur JSON tidak mengenali bagian sistem (cms, siteControl, accounts, academic, atau spmbRegistrations).',
      detectedSections: [],
    };
  }

  return {
    ok: true,
    parsed: obj,
    detectedSections,
  };
}

/**
 * Sanitizes phone / WhatsApp numbers to strictly match Firestore regex ^[0-9+\-]+$ (max 24 chars).
 */
export function sanitizePhoneForDb(rawPhone: string, maxLen = 24): string {
  const cleaned = (rawPhone || '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/[^0-9+\-]/g, '')
    .slice(0, maxLen);
  return cleaned;
}

/**
 * Merges Firestore SPMB records with local/seed records keyed by regNumber.
 * Remote records supersede local records so Admin/Panitia status updates reflect immediately,
 * while non-seed registrations always sort above the default seed record.
 */
export function mergeRemoteAndLocalSpmb<
  T extends { id: string; regNumber: string; createdAt?: string }
>(remoteItems: T[], localItems: T[]): T[] {
  const byReg = new Map<string, T>();
  for (const item of localItems) {
    if (item && item.regNumber) {
      byReg.set(item.regNumber, item);
    }
  }
  for (const remote of remoteItems) {
    if (remote && remote.regNumber) {
      byReg.set(remote.regNumber, remote);
    }
  }

  return Array.from(byReg.values()).sort((a, b) => {
    const aIsSeed = a.id === 'spmb-seed-001';
    const bIsSeed = b.id === 'spmb-seed-001';
    if (aIsSeed !== bIsSeed) return aIsSeed ? 1 : -1;
    const dateCmp = (b.createdAt || '').localeCompare(a.createdAt || '');
    if (dateCmp !== 0) return dateCmp;
    return b.regNumber.localeCompare(a.regNumber);
  });
}

/**
 * Merges remote Firestore records with local/seed items keyed by id, placing remote-added/updated
 * items first while keeping seed items intact unless explicitly deleted remotely.
 */
export function mergeRemoteAndLocalById<T extends { id: string }>(
  remoteItems: T[],
  localItems: T[],
  removedIds?: Iterable<string>
): T[] {
  const removed = new Set(removedIds || []);
  const byId = new Map<string, T>();

  for (const remote of remoteItems) {
    if (remote && remote.id && !removed.has(remote.id)) {
      byId.set(remote.id, remote);
    }
  }
  for (const local of localItems) {
    if (local && local.id && !removed.has(local.id) && !byId.has(local.id)) {
      byId.set(local.id, local);
    }
  }

  return Array.from(byId.values());
}

const INDONESIAN_DAYS = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const;

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

/**
 * Converts a Date (default now) into YYYY-MM-DD in Asia/Jakarta (WIB, UTC+7).
 */
export function toJakartaIsoDate(date: Date = new Date()): string {
  const wibMs = date.getTime() + 7 * 60 * 60 * 1000;
  return new Date(wibMs).toISOString().slice(0, 10);
}

/**
 * Formats an ISO date string (YYYY-MM-DD or timestamp ISO) into Indonesian Day & Date
 * (e.g., "Senin, 30 November 2026") deterministically without browser timezone drift.
 */
export function formatIndonesianDayAndDate(rawDate: string | undefined | null): {
  dayName: string;
  dateFormatted: string;
  shortDate: string;
  fullLabel: string;
  isoDate: string;
} {
  const clean = (rawDate || '').trim();
  const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) {
    return {
      dayName: '-',
      dateFormatted: '-',
      shortDate: '-',
      fullLabel: '-',
      isoDate: '',
    };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(utcDate.getTime()) ||
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return {
      dayName: '-',
      dateFormatted: '-',
      shortDate: '-',
      fullLabel: '-',
      isoDate: '',
    };
  }

  const dayName = INDONESIAN_DAYS[utcDate.getUTCDay()];
  const monthName = INDONESIAN_MONTHS[month - 1];
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  const dateFormatted = `${dd} ${monthName} ${year}`;
  const shortDate = `${dd}/${mm}/${year}`;
  return {
    dayName,
    dateFormatted,
    shortDate,
    fullLabel: `${dayName}, ${dateFormatted}`,
    isoDate: `${year}-${mm}-${dd}`,
  };
}

export interface SpmbFilterCriteria {
  query: string;
  waveId: string;
  selectionStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  gender: string;
  dateFrom: string;
  dateTo: string;
}

export const DEFAULT_SPMB_FILTERS: SpmbFilterCriteria = {
  query: '',
  waveId: 'all',
  selectionStatus: 'all',
  paymentStatus: 'all',
  paymentMethod: 'all',
  gender: 'all',
  dateFrom: '',
  dateTo: '',
};

export interface SpmbFilterableRecord {
  id: string;
  regNumber: string;
  fullName: string;
  nisn: string;
  gender: 'L' | 'P';
  previousSchool: string;
  parentName: string;
  whatsapp: string;
  address: string;
  waveId: string;
  paymentMethod: 'transfer' | 'qris' | 'tunai';
  paymentStatus: 'menunggu' | 'lunas' | 'ditolak';
  selectionStatus:
    | 'menunggu_verifikasi'
    | 'terverifikasi'
    | 'lulus_seleksi'
    | 'daftar_ulang_selesai'
    | 'tidak_lulus';
  convertedToStudent?: boolean;
  createdAt: string;
}

export function filterSpmbApplicants<T extends SpmbFilterableRecord>(
  items: T[],
  filters: SpmbFilterCriteria
): T[] {
  const q = (filters.query || '').trim().toLowerCase();

  return items.filter((item) => {
    if (filters.waveId && filters.waveId !== 'all' && item.waveId !== filters.waveId) {
      return false;
    }
    if (
      filters.selectionStatus &&
      filters.selectionStatus !== 'all' &&
      item.selectionStatus !== filters.selectionStatus
    ) {
      return false;
    }
    if (
      filters.paymentStatus &&
      filters.paymentStatus !== 'all' &&
      item.paymentStatus !== filters.paymentStatus
    ) {
      return false;
    }
    if (
      filters.paymentMethod &&
      filters.paymentMethod !== 'all' &&
      item.paymentMethod !== filters.paymentMethod
    ) {
      return false;
    }
    if (filters.gender && filters.gender !== 'all' && item.gender !== filters.gender) {
      return false;
    }

    const { isoDate, fullLabel } = formatIndonesianDayAndDate(item.createdAt);
    if (filters.dateFrom && (!isoDate || isoDate < filters.dateFrom)) {
      return false;
    }
    if (filters.dateTo && (!isoDate || isoDate > filters.dateTo)) {
      return false;
    }

    if (q) {
      const haystack = [
        item.regNumber,
        item.fullName,
        item.nisn,
        item.previousSchool,
        item.parentName,
        item.whatsapp,
        item.address,
        fullLabel,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) {
        return false;
      }
    }

    return true;
  });
}

export function summarizeSpmbApplicants(items: SpmbFilterableRecord[]): {
  total: number;
  menungguVerifikasi: number;
  terverifikasi: number;
  lulusSeleksi: number;
  daftarUlangSelesai: number;
  tidakLulus: number;
  lunas: number;
  menungguBayar: number;
  lakiLaki: number;
  perempuan: number;
} {
  let menungguVerifikasi = 0;
  let terverifikasi = 0;
  let lulusSeleksi = 0;
  let daftarUlangSelesai = 0;
  let tidakLulus = 0;
  let lunas = 0;
  let menungguBayar = 0;
  let lakiLaki = 0;
  let perempuan = 0;

  for (const item of items) {
    if (item.selectionStatus === 'menunggu_verifikasi') menungguVerifikasi += 1;
    else if (item.selectionStatus === 'terverifikasi') terverifikasi += 1;
    else if (item.selectionStatus === 'lulus_seleksi') lulusSeleksi += 1;
    else if (item.selectionStatus === 'daftar_ulang_selesai') daftarUlangSelesai += 1;
    else if (item.selectionStatus === 'tidak_lulus') tidakLulus += 1;

    if (item.paymentStatus === 'lunas') lunas += 1;
    else if (item.paymentStatus === 'menunggu') menungguBayar += 1;

    if (item.gender === 'L') lakiLaki += 1;
    else if (item.gender === 'P') perempuan += 1;
  }

  return {
    total: items.length,
    menungguVerifikasi,
    terverifikasi,
    lulusSeleksi,
    daftarUlangSelesai,
    tidakLulus,
    lunas,
    menungguBayar,
    lakiLaki,
    perempuan,
  };
}

export function formatSpmbSelectionLabel(
  status: SpmbFilterableRecord['selectionStatus']
): string {
  switch (status) {
    case 'menunggu_verifikasi':
      return 'Menunggu Verifikasi';
    case 'terverifikasi':
      return 'Terverifikasi';
    case 'lulus_seleksi':
      return 'Lulus Seleksi';
    case 'daftar_ulang_selesai':
      return 'Daftar Ulang Selesai';
    case 'tidak_lulus':
      return 'Tidak Lulus';
    default:
      return String(status).replace(/_/g, ' ');
  }
}

export function formatSpmbPaymentStatusLabel(
  status: SpmbFilterableRecord['paymentStatus']
): string {
  switch (status) {
    case 'lunas':
      return 'Lunas';
    case 'menunggu':
      return 'Menunggu';
    case 'ditolak':
      return 'Ditolak';
    default:
      return String(status);
  }
}

export function describeActiveSpmbFilters(
  filters: SpmbFilterCriteria,
  waves: Array<{ id: string; title: string }> = []
): string {
  const parts: string[] = [];
  if (filters.query.trim()) parts.push(`Pencarian: "${filters.query.trim()}"`);
  if (filters.waveId !== 'all') {
    const wave = waves.find((w) => w.id === filters.waveId);
    parts.push(`Gelombang: ${wave ? wave.title : filters.waveId}`);
  }
  if (filters.selectionStatus !== 'all') {
    parts.push(
      `Status Seleksi: ${formatSpmbSelectionLabel(
        filters.selectionStatus as SpmbFilterableRecord['selectionStatus']
      )}`
    );
  }
  if (filters.paymentStatus !== 'all') {
    parts.push(
      `Pembayaran: ${formatSpmbPaymentStatusLabel(
        filters.paymentStatus as SpmbFilterableRecord['paymentStatus']
      )}`
    );
  }
  if (filters.paymentMethod !== 'all') {
    parts.push(`Metode: ${filters.paymentMethod.toUpperCase()}`);
  }
  if (filters.gender !== 'all') {
    parts.push(`JK: ${filters.gender === 'L' ? 'Laki-laki' : 'Perempuan'}`);
  }
  if (filters.dateFrom || filters.dateTo) {
    const fromLabel = filters.dateFrom
      ? formatIndonesianDayAndDate(filters.dateFrom).shortDate
      : 'Awal';
    const toLabel = filters.dateTo
      ? formatIndonesianDayAndDate(filters.dateTo).shortDate
      : 'Sekarang';
    parts.push(`Tanggal Masuk: ${fromLabel} s.d. ${toLabel}`);
  }

  return parts.length > 0 ? parts.join(' · ') : 'Semua Data Pendaftar (Tanpa Filter)';
}

export interface PaginationResult<T> {
  pageItems: T[];
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
}

/**
 * Slices large collections (1,000+ accounts or 500+ SPMB registrants) into bounded UI pages
 * while preserving deterministic bounds.
 */
export function paginateItems<T>(
  items: T[],
  requestedPage: number,
  pageSize = 25
): PaginationResult<T> {
  const safePageSize = Math.max(1, Math.min(200, Math.floor(pageSize) || 25));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const currentPage = Math.max(1, Math.min(totalPages, Math.floor(requestedPage) || 1));
  const startOffset = (currentPage - 1) * safePageSize;
  const pageItems = items.slice(startOffset, startOffset + safePageSize);
  return {
    pageItems,
    currentPage,
    pageSize: safePageSize,
    totalItems,
    totalPages,
    startIndex: totalItems === 0 ? 0 : startOffset + 1,
    endIndex: startOffset + pageItems.length,
  };
}

/**
 * Splits large arrays into deterministic chunks (e.g. 400 docs/batch for Firestore writeBatch limit 500).
 */
export function chunkArray<T>(items: T[], chunkSize = 400): T[][] {
  const size = Math.max(1, Math.floor(chunkSize) || 400);
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export interface SearchablePortalAccount {
  id: string;
  username: string;
  email: string;
  whatsapp: string;
  fullName: string;
  role: UserRole;
  approvalStatus: AccountApprovalStatus;
  linkedNisn?: string;
}

export function filterPortalAccounts<T extends SearchablePortalAccount>(
  accounts: T[],
  rawQuery = '',
  roleFilter = 'ALL',
  statusFilter = 'ALL'
): T[] {
  const q = rawQuery.trim().toLowerCase();
  return accounts.filter((acc) => {
    if (roleFilter !== 'ALL' && acc.role !== roleFilter) return false;
    if (statusFilter !== 'ALL' && acc.approvalStatus !== statusFilter) return false;
    if (!q) return true;
    const haystack = [
      acc.fullName,
      acc.username,
      acc.email,
      acc.whatsapp,
      acc.linkedNisn || '',
      acc.role,
      acc.approvalStatus,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export interface ParsedBulkAccountRow {
  fullName: string;
  username: string;
  email: string;
  whatsapp: string;
  role: UserRole;
  password: string;
  linkedNisn?: string;
}

const ALLOWED_BULK_ROLES: ReadonlySet<UserRole> = new Set([
  'wali_murid',
  'siswa',
  'guru',
  'panitia_spmb',
  'admin_madrasah',
]);

/**
 * Parses bulk CSV/TSV or JSON input into validated portal account rows ready for batched Firestore persistence.
 * CSV column order: fullName, username, email, whatsapp, role, password, linkedNisn
 */
export function parseBulkAccountsInput(rawText: string): {
  ok: boolean;
  accounts: ParsedBulkAccountRow[];
  skippedCount: number;
  errors: string[];
} {
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    return {
      ok: false,
      accounts: [],
      skippedCount: 0,
      errors: ['Isi data CSV atau JSON akun terlebih dahulu.'],
    };
  }
  if (trimmed.length > 2 * 1024 * 1024) {
    return {
      ok: false,
      accounts: [],
      skippedCount: 0,
      errors: ['Ukuran input impor massal melebihi batas aman 2 MB.'],
    };
  }

  const MAX_BULK_ROWS = 2500;

  const normalizeRow = (raw: Record<string, unknown>): ParsedBulkAccountRow | null => {
    const fullName = String(raw.fullName || raw.nama || '').trim().slice(0, 150);
    const rawUsername = String(raw.username || '').trim().toLowerCase().replace(/[^a-z0-9._\-]/g, '');
    const email = String(raw.email || '').trim().slice(0, 254);
    const whatsapp = sanitizePhoneForDb(String(raw.whatsapp || raw.wa || '082326110578'), 24) || '082326110578';
    const rawRole = String(raw.role || 'siswa').trim().toLowerCase() as UserRole;
    const role: UserRole = ALLOWED_BULK_ROLES.has(rawRole) ? rawRole : 'siswa';
    const password = String(raw.password || 'Nurussalam2027').trim().slice(0, 128);
    const linkedNisn = String(raw.linkedNisn || raw.nisn || '').trim().replace(/[^0-9]/g, '').slice(0, 20);

    if (fullName.length < 2 || rawUsername.length < 3 || !email.includes('@') || password.length < 6) {
      return null;
    }

    return {
      fullName,
      username: rawUsername.slice(0, 64),
      email,
      whatsapp: whatsapp.length >= 6 ? whatsapp : '082326110578',
      role,
      password,
      linkedNisn: linkedNisn || undefined,
    };
  };

  const results: ParsedBulkAccountRow[] = [];
  const seenKeys = new Set<string>();
  let skippedCount = 0;
  const errors: string[] = [];

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = safeJsonParse<unknown>(trimmed, null);
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray((parsed as Record<string, unknown> | null)?.accounts)
      ? ((parsed as Record<string, unknown>).accounts as unknown[])
      : null;

    if (!list) {
      return {
        ok: false,
        accounts: [],
        skippedCount: 0,
        errors: ['Format JSON harus berupa array akun [...] atau objek { "accounts": [...] }.'],
      };
    }

    for (const item of list.slice(0, MAX_BULK_ROWS)) {
      if (!item || typeof item !== 'object') {
        skippedCount += 1;
        continue;
      }
      const row = normalizeRow(item as Record<string, unknown>);
      if (!row) {
        skippedCount += 1;
        continue;
      }
      const key = row.username.toLowerCase();
      if (seenKeys.has(key)) {
        skippedCount += 1;
        continue;
      }
      seenKeys.add(key);
      results.push(row);
    }
  } else {
    const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, MAX_BULK_ROWS + 1);
    lines.forEach((line, idx) => {
      const sep = line.includes(';') ? ';' : line.includes('\t') ? '\t' : ',';
      const cols = line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
      if (
        idx === 0 &&
        cols[0]?.toLowerCase().includes('nama') &&
        (cols[1]?.toLowerCase().includes('username') || cols[2]?.toLowerCase().includes('email'))
      ) {
        return; // skip header row
      }
      const row = normalizeRow({
        fullName: cols[0] || '',
        username: cols[1] || '',
        email: cols[2] || '',
        whatsapp: cols[3] || '082326110578',
        role: cols[4] || 'siswa',
        password: cols[5] || 'Nurussalam2027',
        linkedNisn: cols[6] || '',
      });
      if (!row) {
        skippedCount += 1;
        if (errors.length < 5) {
          errors.push(`Baris ${idx + 1}: pastikan Nama, Username (>=3), Email valid, dan Password (>=6) terisi.`);
        }
        return;
      }
      const key = row.username.toLowerCase();
      if (seenKeys.has(key)) {
        skippedCount += 1;
        return;
      }
      seenKeys.add(key);
      results.push(row);
    });
  }

  return {
    ok: results.length > 0,
    accounts: results,
    skippedCount,
    errors,
  };
}

/**
 * Serializes a bounded slice of items for localStorage so 1,000+ accounts & 500+ registrants
 * never exceed the 5MB browser localStorage quota while full data remains in Firebase Firestore.
 */
export function buildCompactStorageJson<T>(
  items: T[],
  maxItems = 250,
  maxBytes = 750000
): string {
  const capped = items.slice(0, maxItems);
  const serialized = JSON.stringify(capped);
  if (serialized.length <= maxBytes) {
    return serialized;
  }
  const smaller = items.slice(0, Math.min(80, maxItems));
  return JSON.stringify(smaller);
}

/**
 * Identifies strictly synthetic/dummy test SPMB entries (seed + automated capacity/sync test docs)
 * so real applicant records are never misclassified.
 */
export function isSyntheticDummySpmbRecord(item: {
  id?: string;
  regNumber?: string;
  fullName?: string;
}): boolean {
  const id = (item.id || '').trim();
  const reg = (item.regNumber || '').trim();
  const name = (item.fullName || '').trim();

  if (
    id === 'spmb-seed-001' ||
    (reg === 'SPMB-2027-1001-001' && name === 'Muhammad Zidan Al-Faruq')
  ) {
    return true;
  }
  if (reg === 'SPMB-2027-7788-002' && name === 'Siti Aminah Test Sync') {
    return true;
  }
  if (/^SPMB-2027-990\d{3}$/.test(reg) && /^Calon Siswa Uji \d+$/.test(name)) {
    return true;
  }
  if (/^SPMB-SCALE-\d+$/.test(reg) && /^Calon Santri \d+$/.test(name)) {
    return true;
  }
  return false;
}

export function filterOutSyntheticDummySpmb<
  T extends { id?: string; regNumber?: string; fullName?: string }
>(items: T[]): T[] {
  return items.filter((item) => !isSyntheticDummySpmbRecord(item));
}

export interface SpmbTrackingStep {
  stepNumber: 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
  state: 'done' | 'active' | 'pending' | 'error';
}

export interface SpmbTrackingSummary {
  currentStep: 1 | 2 | 3 | 4;
  isRejected: boolean;
  selectionLabel: string;
  paymentLabel: string;
  nextInstruction: string;
  steps: SpmbTrackingStep[];
}

/**
 * Computes a deterministic 4-stage tracking timeline and next-step instruction
 * for an SPMB applicant record based on payment, selection, and SIAKAD conversion states.
 */
export function getSpmbTrackingSummary(record: {
  selectionStatus: SpmbFilterableRecord['selectionStatus'];
  paymentStatus: SpmbFilterableRecord['paymentStatus'];
  paymentMethod: SpmbFilterableRecord['paymentMethod'];
  convertedToStudent?: boolean;
}): SpmbTrackingSummary {
  const isPaymentPaid = record.paymentStatus === 'lunas';
  const isPaymentRejected = record.paymentStatus === 'ditolak';
  const isSelectionRejected = record.selectionStatus === 'tidak_lulus';
  const isRejected = isPaymentRejected || isSelectionRejected;
  const isConverted = Boolean(record.convertedToStudent);

  let selectionLabel = 'Menunggu Verifikasi Panitia';
  if (record.selectionStatus === 'terverifikasi') {
    selectionLabel = 'Berkas & Data Terverifikasi';
  } else if (record.selectionStatus === 'lulus_seleksi') {
    selectionLabel = 'Lulus Seleksi SPMB 2027/2028';
  } else if (record.selectionStatus === 'daftar_ulang_selesai') {
    selectionLabel = 'Daftar Ulang Selesai';
  } else if (record.selectionStatus === 'tidak_lulus') {
    selectionLabel = 'Belum Memenuhi Kriteria Seleksi';
  }

  let paymentLabel = 'Menunggu Pembayaran / Verifikasi';
  if (isPaymentPaid) {
    paymentLabel = 'Lunas / Terverifikasi';
  } else if (isPaymentRejected) {
    paymentLabel = 'Perlu Konfirmasi Ulang Pembayaran';
  }

  let currentStep: 1 | 2 | 3 | 4 = 2;
  if (isConverted || record.selectionStatus === 'daftar_ulang_selesai') {
    currentStep = 4;
  } else if (record.selectionStatus === 'lulus_seleksi') {
    currentStep = 3;
  } else if (record.selectionStatus === 'terverifikasi') {
    currentStep = 3;
  } else if (record.selectionStatus === 'tidak_lulus') {
    currentStep = 3;
  } else {
    currentStep = 2;
  }

  let nextInstruction =
    'Formulir pendaftaran Anda sudah masuk ke server Panitia SPMB. Tim panitia sedang memeriksa kelengkapan berkas dan konfirmasi pembayaran Anda.';
  if (isPaymentRejected) {
    nextInstruction =
      'Bukti atau status pembayaran Anda perlu dikonfirmasi ulang. Silakan hubungi Panitia SPMB melalui WhatsApp resmi dengan menyertakan Nomor Pendaftaran.';
  } else if (isSelectionRejected) {
    nextInstruction =
      'Mohon maaf, hasil seleksi belum memenuhi kriteria penerimaan pada gelombang ini. Silakan hubungi Sekretariat Panitia SPMB untuk informasi lebih lanjut.';
  } else if (isConverted) {
    nextInstruction =
      'Selamat! Ananda telah terdaftar aktif di Sistem Akademik (SIAKAD) MTs NU NURUSSALAM KUDUS. Wali Murid dan Siswa dapat mendaftarkan akun di Portal Madrasah menggunakan NISN.';
  } else if (record.selectionStatus === 'daftar_ulang_selesai') {
    nextInstruction =
      'Proses daftar ulang Anda telah selesai dicatat oleh panitia. Data ananda sedang disinkronkan ke daftar siswa aktif SIAKAD Madrasah.';
  } else if (record.selectionStatus === 'lulus_seleksi') {
    nextInstruction =
      'Alhamdulillah! Ananda dinyatakan LULUS SELEKSI. Silakan segera melakukan daftar ulang ke Sekretariat SPMB atau menghubungi Panitia melalui WhatsApp resmi.';
  } else if (record.selectionStatus === 'terverifikasi') {
    nextInstruction =
      'Berkas dan administrasi pendaftaran telah terverifikasi oleh Panitia SPMB. Mohon menunggu pengumuman hasil seleksi resmi di halaman ini atau melalui WhatsApp.';
  } else if (!isPaymentPaid) {
    nextInstruction = `Formulir sudah diterima di database Panitia SPMB. Bila sudah melakukan pembayaran (${record.paymentMethod.toUpperCase()}), Anda dapat mengonfirmasi ke Panitia via WhatsApp agar verifikasi lebih cepat.`;
  }

  const step1State: SpmbTrackingStep['state'] = 'done';

  let step2State: SpmbTrackingStep['state'] = 'active';
  if (isPaymentRejected) {
    step2State = 'error';
  } else if (
    record.selectionStatus === 'terverifikasi' ||
    record.selectionStatus === 'lulus_seleksi' ||
    record.selectionStatus === 'daftar_ulang_selesai' ||
    isConverted
  ) {
    step2State = 'done';
  } else if (isSelectionRejected) {
    step2State = 'done';
  }

  let step3State: SpmbTrackingStep['state'] = 'pending';
  if (isSelectionRejected) {
    step3State = 'error';
  } else if (
    record.selectionStatus === 'lulus_seleksi' ||
    record.selectionStatus === 'daftar_ulang_selesai' ||
    isConverted
  ) {
    step3State = 'done';
  } else if (record.selectionStatus === 'terverifikasi') {
    step3State = 'active';
  }

  let step4State: SpmbTrackingStep['state'] = 'pending';
  if (isConverted || record.selectionStatus === 'daftar_ulang_selesai') {
    step4State = 'done';
  } else if (record.selectionStatus === 'lulus_seleksi') {
    step4State = 'active';
  }

  const steps: SpmbTrackingStep[] = [
    {
      stepNumber: 1,
      title: 'Formulir Diterima',
      subtitle: 'Data & dokumen masuk sistem',
      state: step1State,
    },
    {
      stepNumber: 2,
      title: 'Verifikasi Panitia',
      subtitle: isPaymentPaid ? 'Berkas & biaya lunas' : 'Cek berkas & pembayaran',
      state: step2State,
    },
    {
      stepNumber: 3,
      title: 'Hasil Seleksi',
      subtitle: isSelectionRejected
        ? 'Tidak lulus seleksi'
        : step3State === 'done'
        ? 'Lulus seleksi SPMB'
        : 'Penetapan kelulusan',
      state: step3State,
    },
    {
      stepNumber: 4,
      title: 'Daftar Ulang & SIAKAD',
      subtitle: isConverted ? 'Siswa aktif SIAKAD' : 'Registrasi ulang final',
      state: step4State,
    },
  ];

  return {
    currentStep,
    isRejected,
    selectionLabel,
    paymentLabel,
    nextInstruction,
    steps,
  };
}




