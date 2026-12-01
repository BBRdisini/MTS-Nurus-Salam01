export type UserRole =
  | 'super_admin'
  | 'admin_madrasah'
  | 'panitia_spmb'
  | 'guru'
  | 'siswa'
  | 'wali_murid';

export type AccountApprovalStatus = 'pending' | 'approved' | 'rejected';

export type PortalModule =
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
  password: string;
  role: UserRole;
  linkedNisn?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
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
  if (!/^[0-9+\-]{8,24}$/.test(whatsapp)) {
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
  const header = `*MTs NU NURUSSALAM KUDUS*\n_Gebog, Kudus, Jawa Tengah_\n\nAssalamu'alaikum Wr. Wb., Yth. *${params.recipientName}*,`;
  const footer = `\n\nInformasi resmi: https://wa.me/6285700178277\nWassalamu'alaikum Wr. Wb.`;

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
