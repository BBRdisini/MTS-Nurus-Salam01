export type UserRole =
  | 'super_admin'
  | 'admin_madrasah'
  | 'panitia_spmb'
  | 'guru'
  | 'siswa'
  | 'wali_murid';

export type PortalModule =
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
 * Enforces Role-Based Access Control (RBAC) across the 6 madrasah roles.
 */
export function canRoleAccessModule(role: UserRole, module: PortalModule): boolean {
  const matrix: Record<UserRole, PortalModule[]> = {
    super_admin: [
      'cms',
      'media',
      'spmb_admin',
      'academic_admin',
      'grading',
      'student_portal',
      'fonnte_security',
    ],
    admin_madrasah: [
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
 * Formats official WhatsApp messages sent via the server-side Fonnte gateway.
 */
export function formatFonnteNotificationMessage(params: {
  type: 'registration' | 'payment_verified' | 'selection_result' | 'academic_report';
  recipientName: string;
  regNumber?: string;
  statusLabel?: string;
}): string {
  const header = `*MTs NURUS SALAM KUDUS*\n_Gebog, Kudus, Jawa Tengah_\n\nAssalamu'alaikum Wr. Wb., Yth. *${params.recipientName}*,`;
  const footer = `\n\nInformasi resmi: https://wa.me/6285700178277\nWassalamu'alaikum Wr. Wb.`;

  switch (params.type) {
    case 'registration':
      return `${header}\n\nPendaftaran SPMB Tahun Ajaran 2027/2028 telah kami terima dengan Nomor Pendaftaran: *${params.regNumber || '-'}*.\nSilakan simpan bukti pendaftaran dan pantau status verifikasi melalui portal SPMB.${footer}`;
    case 'payment_verified':
      return `${header}\n\nPembayaran dan berkas pendaftaran SPMB Nomor *${params.regNumber || '-'}* telah *TERVERIFIKASI* oleh Panitia SPMB MTs Nurus Salam Kudus.${footer}`;
    case 'selection_result':
      return `${header}\n\nHasil Seleksi SPMB 2027/2028 untuk Nomor *${params.regNumber || '-'}*: *${params.statusLabel || 'TERVERIFIKASI'}*.\nSilakan buka portal SPMB untuk tahapan daftar ulang.${footer}`;
    case 'academic_report':
      return `${header}\n\nPembaruan data akademik dan Rapor Digital peserta didik telah diterbitkan di Portal Akademik MTs Nurus Salam Kudus (${params.statusLabel || 'Semester Aktif'}).${footer}`;
  }
}
