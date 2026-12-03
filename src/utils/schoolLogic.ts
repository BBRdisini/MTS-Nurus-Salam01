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
export function validateAccountRegistration(input: NewAccountRegistrationInput): ValidationResult {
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

  const allowedRoles: UserRole[] = [
    'super_admin',
    'admin_madrasah',
    'panitia_spmb',
    'guru',
    'siswa',
    'wali_murid',
  ];
  if (!allowedRoles.includes(input.role)) {
    errors.role = 'Role akun tidak valid.';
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

  // Direct uploaded or encoded video file
  if (/^data:video\//i.test(trimmed) || /^blob:/i.test(trimmed)) {
    return {
      kind: 'direct_video',
      playableUrl: trimmed,
      providerLabel: 'File Video Unggahan Langsung',
      isEmbeddable: true,
    };
  }

  // Try parsing as URL (allow missing protocol like youtube.com/... or youtu.be/...)
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const pathParts = parsed.pathname.split('/').filter(Boolean);

    // Direct video file URL (.mp4, .webm, .ogg, .m4v)
    if (/\.(mp4|webm|ogg|m4v)$/i.test(parsed.pathname)) {
      return {
        kind: 'direct_video',
        playableUrl: candidate,
        providerLabel: 'Video MP4 / WebM Langsung',
        isEmbeddable: true,
      };
    }

    // youtu.be/<id>
    if (host === 'youtu.be' && pathParts[0]) {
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

      if (videoId) {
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
    if (host === 'vimeo.com' && /^\d+$/.test(pathParts[0] || '')) {
      return {
        kind: 'iframe_embed',
        playableUrl: `https://player.vimeo.com/video/${pathParts[0]}`,
        providerLabel: 'Vimeo (Auto-Embed)',
        videoId: pathParts[0],
        isEmbeddable: true,
      };
    }
    if (host === 'player.vimeo.com' && pathParts[0] === 'video' && pathParts[1]) {
      return {
        kind: 'iframe_embed',
        playableUrl: candidate,
        providerLabel: 'Vimeo Embed',
        videoId: pathParts[1],
        isEmbeddable: true,
      };
    }

    // Google Drive file share -> preview
    if (host === 'drive.google.com' && pathParts[0] === 'file' && pathParts[1] === 'd' && pathParts[2]) {
      return {
        kind: 'iframe_embed',
        playableUrl: `https://drive.google.com/file/d/${pathParts[2]}/preview`,
        providerLabel: 'Google Drive Video (Auto-Preview)',
        videoId: pathParts[2],
        isEmbeddable: true,
      };
    }

    // Generic embed path
    if (parsed.pathname.toLowerCase().includes('embed')) {
      return {
        kind: 'iframe_embed',
        playableUrl: candidate,
        providerLabel: 'Tautan Embed Eksternal',
        isEmbeddable: true,
      };
    }

    return {
      kind: 'external',
      playableUrl: candidate,
      providerLabel: 'Tautan Video / Kanal Eksternal',
      isEmbeddable: false,
    };
  } catch {
    return {
      kind: 'external',
      playableUrl: trimmed,
      providerLabel: 'Tautan Video Eksternal',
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

  if (params.scope === 'accounts_and_logs') {
    return {
      ...baseHeader,
      siteControl: params.siteControl,
      accounts: params.accounts,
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
    accounts: params.accounts,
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
  try {
    const parsed = JSON.parse(rawText);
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
  } catch {
    return {
      ok: false,
      error: 'Sintaks JSON tidak valid. Periksa tanda kurung, kutip, atau koma.',
      detectedSections: [],
    };
  }
}


