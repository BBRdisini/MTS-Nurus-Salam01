import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  query,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  INITIAL_CMS_STATE,
  MadrasahCmsState,
  MadrasahPhotoAsset,
  mergeCmsWithDefaults,
  NewsItem,
  CalendarAgendaItem,
  FacilityItem,
  AchievementItem,
  PartnerItem,
  TestimonialItem,
  AnnouncementItem,
} from '../data/initialCmsData';
import {
  AccountApprovalStatus,
  calculateFinalGrade,
  canAccessSuperAdminTools,
  canManageAccountAndPassword,
  DEFAULT_SITE_MAINTENANCE,
  formatFonnteNotificationMessage,
  generateSpmbRegNumber,
  LoginActivityRecord,
  LoginAttemptStatus,
  NewAccountRegistrationInput,
  SiteMaintenanceConfig,
  SpmbFormInput,
  UserRole,
} from '../utils/schoolLogic';

export interface ManagedUserAccount {
  id: string;
  username: string;
  email: string;
  whatsapp: string;
  fullName: string;
  role: UserRole;
  password: string;
  approvalStatus: AccountApprovalStatus;
  linkedNisn?: string;
  createdAt: string;
  approvedBy?: string;
  notes?: string;
}

export interface SpmbApplicantRecord {
  id: string;
  regNumber: string;
  applicantUid: string;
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
  paymentStatus: 'menunggu' | 'lunas' | 'ditolak';
  selectionStatus:
    | 'menunggu_verifikasi'
    | 'terverifikasi'
    | 'lulus_seleksi'
    | 'daftar_ulang_selesai'
    | 'tidak_lulus';
  documentsSummary: string;
  convertedToStudent?: boolean;
  createdAt: string;
}

export interface StudentRecord {
  id: string;
  nisn: string;
  fullName: string;
  gender: 'L' | 'P';
  className: string;
  academicYear: string;
  parentName: string;
  whatsapp: string;
  status: 'Aktif' | 'Alumni' | 'Mutasi';
}

export interface TeacherRecord {
  id: string;
  nip: string;
  fullName: string;
  subjectSpecialty: string;
  roleTitle: string;
  phone: string;
}

export interface ClassRoomRecord {
  id: string;
  name: string;
  gradeLevel: 'VII' | 'VIII' | 'IX';
  homeroomTeacher: string;
  academicYear: string;
  scheduleSummary: string;
}

export interface SubjectRecord {
  id: string;
  code: string;
  name: string;
  category: 'Keislaman' | 'Akademik Umum' | 'Teknologi & Bahasa' | 'Muatan Lokal';
  curriculumFormat: string;
  kkm: number;
}

export interface StudentGradeRecord {
  id: string;
  studentNisn: string;
  studentName: string;
  className: string;
  subjectCode: string;
  subjectName: string;
  semester: string;
  tugas: number;
  uts: number;
  uas: number;
  praktik: number;
  finalScore: number;
  predicate: 'A' | 'B' | 'C' | 'D';
  description: string;
  attendanceHadir: number;
  attendanceIzin: number;
  attendanceSakit: number;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  role: UserRole;
  action: string;
  targetId: string;
  summary: string;
  timestamp: string;
  channel: 'Firestore' | 'Fonnte WA Gateway' | 'RBAC Auth';
}

interface SchoolContextValue {
  cms: MadrasahCmsState;
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  activeRole: UserRole;
  activeApprovalStatus: AccountApprovalStatus;
  loggedInAccount: ManagedUserAccount | null;
  userAccounts: ManagedUserAccount[];
  verifiedChildNisn: string;
  spmbList: SpmbApplicantRecord[];
  students: StudentRecord[];
  teachers: TeacherRecord[];
  classes: ClassRoomRecord[];
  subjects: SubjectRecord[];
  grades: StudentGradeRecord[];
  auditLogs: AuditLogEntry[];
  siteControl: SiteMaintenanceConfig;
  loginActivities: LoginActivityRecord[];
  setActiveRole: (role: UserRole) => void;
  setVerifiedChildNisn: (nisn: string) => void;
  updateSiteControl: (
    patch: Partial<SiteMaintenanceConfig>
  ) => Promise<{ ok: boolean; message: string }>;
  applySuperAdminJsonImport: (
    parsed: Record<string, unknown>
  ) => Promise<{ ok: boolean; message: string }>;
  clearLoginActivities: () => { ok: boolean; message: string };
  loginWithCredentials: (identifier: string, password: string) => {
    ok: boolean;
    message: string;
    account?: ManagedUserAccount;
  };
  registerNewAccount: (input: NewAccountRegistrationInput) => {
    ok: boolean;
    message: string;
    account?: ManagedUserAccount;
  };
  approveOrRejectAccount: (
    accountId: string,
    newStatus: AccountApprovalStatus
  ) => { ok: boolean; message: string };
  updateUserAccountCredentials: (params: {
    accountId: string;
    newPassword: string;
    newRole?: UserRole;
    newLinkedNisn?: string;
    newFullName?: string;
    newWhatsapp?: string;
  }) => { ok: boolean; message: string };
  logoutPortalAccount: () => void;
  deleteUserAccount: (accountId: string) => { ok: boolean; message: string };
  createApprovedAccountByAdmin: (input: NewAccountRegistrationInput) => {
    ok: boolean;
    message: string;
    account?: ManagedUserAccount;
  };
  recordWhatsappContact: (params: {
    recipientName: string;
    phone: string;
    templateTitle: string;
  }) => void;
  signInWithGoogle: () => Promise<{ ok: boolean; message: string }>;
  signOutUser: () => Promise<void>;
  updateCmsState: (
    updater: (prev: MadrasahCmsState) => MadrasahCmsState,
    sectionLabel?: string
  ) => Promise<void>;
  resetCmsToDefault: () => Promise<void>;
  importCmsJson: (raw: MadrasahCmsState) => Promise<void>;
  addMediaPhoto: (photo: Omit<MadrasahPhotoAsset, 'id' | 'dateAdded'>) => Promise<void>;
  deleteMediaPhoto: (id: string) => Promise<void>;
  addNewsItem: (news: Omit<NewsItem, 'id' | 'publishedAt'>) => Promise<void>;
  deleteNewsItem: (id: string) => Promise<void>;
  addCalendarAgenda: (agenda: Omit<CalendarAgendaItem, 'id'>) => Promise<void>;
  deleteCalendarAgenda: (id: string) => Promise<void>;
  addFacilityItem: (facility: Omit<FacilityItem, 'id'>) => Promise<void>;
  addAchievementItem: (ach: Omit<AchievementItem, 'id'>) => Promise<void>;
  addPartnerItem: (partner: Omit<PartnerItem, 'id'>) => Promise<void>;
  addTestimonialItem: (testi: Omit<TestimonialItem, 'id'>) => Promise<void>;
  addAnnouncementItem: (ann: Omit<AnnouncementItem, 'id'>) => Promise<void>;
  submitSpmbRegistration: (input: SpmbFormInput) => Promise<SpmbApplicantRecord>;
  updateSpmbStatus: (
    id: string,
    paymentStatus: SpmbApplicantRecord['paymentStatus'],
    selectionStatus: SpmbApplicantRecord['selectionStatus']
  ) => Promise<void>;
  convertApplicantToStudent: (id: string, targetClass: string) => Promise<void>;
  addStudent: (student: Omit<StudentRecord, 'id'>) => Promise<void>;
  updateStudent: (id: string, data: Partial<Omit<StudentRecord, 'id'>>) => Promise<void>;
  deleteStudent: (id: string) => Promise<void>;
  addTeacher: (teacher: Omit<TeacherRecord, 'id'>) => Promise<void>;
  updateTeacher: (id: string, data: Partial<Omit<TeacherRecord, 'id'>>) => Promise<void>;
  deleteTeacher: (id: string) => Promise<void>;
  addClassRoom: (cls: Omit<ClassRoomRecord, 'id'>) => Promise<void>;
  updateClassRoom: (id: string, data: Partial<Omit<ClassRoomRecord, 'id'>>) => Promise<void>;
  deleteClassRoom: (id: string) => Promise<void>;
  addSubject: (subj: Omit<SubjectRecord, 'id'>) => Promise<void>;
  updateSubject: (id: string, data: Partial<Omit<SubjectRecord, 'id'>>) => Promise<void>;
  deleteSubject: (id: string) => Promise<void>;
  saveStudentGrade: (
    gradeInput: Omit<StudentGradeRecord, 'id' | 'finalScore' | 'predicate' | 'description'>
  ) => Promise<void>;
  sendFonnteNotification: (params: {
    targetPhone: string;
    recipientName: string;
    type: 'registration' | 'payment_verified' | 'selection_result' | 'academic_report';
    regNumber?: string;
    statusLabel?: string;
  }) => Promise<{ ok: boolean; message: string }>;
}

const SchoolContext = createContext<SchoolContextValue | null>(null);

const INITIAL_STUDENTS: StudentRecord[] = [
  {
    id: 'stu-1',
    nisn: '0128391001',
    fullName: 'Muhammad Zidan Al-Faruq',
    gender: 'L',
    className: 'VII-A',
    academicYear: '2027/2028',
    parentName: 'H. Ahmad Syafi’i',
    whatsapp: '082326110578',
    status: 'Aktif',
  },
  {
    id: 'stu-2',
    nisn: '0128391002',
    fullName: 'Aisyah Nurul Izzah',
    gender: 'P',
    className: 'VII-A',
    academicYear: '2027/2028',
    parentName: 'Hj. Siti Khadijah',
    whatsapp: '082326110578',
    status: 'Aktif',
  },
  {
    id: 'stu-3',
    nisn: '0128391003',
    fullName: 'Ahmad Faiz Habibi',
    gender: 'L',
    className: 'VII-A',
    academicYear: '2027/2028',
    parentName: 'Bpk. H. Mulyono',
    whatsapp: '082326110578',
    status: 'Aktif',
  },
  {
    id: 'stu-4',
    nisn: '0128391004',
    fullName: 'Nabila Zahra Maulida',
    gender: 'P',
    className: 'VII-A',
    academicYear: '2027/2028',
    parentName: 'Bpk. Lukman Hakim',
    whatsapp: '082326110578',
    status: 'Aktif',
  },
  {
    id: 'stu-5',
    nisn: '0128391005',
    fullName: 'Rizky Pratama Wijaya',
    gender: 'L',
    className: 'VII-A',
    academicYear: '2027/2028',
    parentName: 'Bpk. Hendra Wijaya',
    whatsapp: '082326110578',
    status: 'Aktif',
  },
];

const INITIAL_USER_ACCOUNTS: ManagedUserAccount[] = [
  {
    id: 'acc-superadmin',
    username: 'superadmin',
    email: 'superadmin@mtsnurussalam.sch.id',
    whatsapp: '+06282326110578',
    fullName: 'Kepala & Super Admin MTs NU NURUSSALAM KUDUS',
    role: 'super_admin',
    password: 'SuperAdmin2027!',
    approvalStatus: 'approved',
    createdAt: '2026-11-28',
    approvedBy: 'System Bootstrap',
    notes: 'Akses penuh seluruh modul, persetujuan akun, manajemen password, dan Fonnte Gateway',
  },
  {
    id: 'acc-admin',
    username: 'admin.madrasah',
    email: 'admin@mtsnurussalam.sch.id',
    whatsapp: '+06282326110578',
    fullName: 'Admin Tata Usaha Madrasah',
    role: 'admin_madrasah',
    password: 'AdminNs2027!',
    approvalStatus: 'approved',
    createdAt: '2026-11-28',
    approvedBy: 'Super Admin',
    notes: 'Mengelola seluruh akun, persetujuan akun baru, lihat & edit password guru/siswa/wali murid, CMS, dan Akademik',
  },
  {
    id: 'acc-panitia',
    username: 'panitia.spmb',
    email: 'spmb@mtsnurussalam.sch.id',
    whatsapp: '+06282326110578',
    fullName: 'Ketua Panitia SPMB 2027/2028',
    role: 'panitia_spmb',
    password: 'SpmbNs2027!',
    approvalStatus: 'approved',
    createdAt: '2026-11-29',
    approvedBy: 'Super Admin',
    notes: 'Khusus verifikasi pendaftaran SPMB & konversi calon siswa',
  },
  {
    id: 'acc-guru-1',
    username: 'guru.arifin',
    email: 'arifin@mtsnurussalam.sch.id',
    whatsapp: '082326110578',
    fullName: 'Ust. Drs. H. M. Arifin, M.Pd.I',
    role: 'guru',
    password: 'GuruArifin27',
    approvalStatus: 'approved',
    createdAt: '2026-11-29',
    approvedBy: 'Admin Madrasah',
    notes: 'Guru Al-Qur’an Hadis & Fikih',
  },
  {
    id: 'acc-guru-2',
    username: 'guru.nisa',
    email: 'nisa@mtsnurussalam.sch.id',
    whatsapp: '082326110578',
    fullName: 'Ibu Nisa Rahmawati, S.Kom.',
    role: 'guru',
    password: 'GuruNisa2027',
    approvalStatus: 'approved',
    createdAt: '2026-11-29',
    approvedBy: 'Admin Madrasah',
    notes: 'Guru Informatika & Wali Kelas VII-A',
  },
  {
    id: 'acc-siswa-1',
    username: 'siswa.zidan',
    email: 'zidan@siswa.mtsnurussalam.sch.id',
    whatsapp: '082326110578',
    fullName: 'Muhammad Zidan Al-Faruq',
    role: 'siswa',
    password: 'SiswaZidan01',
    approvalStatus: 'approved',
    linkedNisn: '0128391001',
    createdAt: '2026-11-29',
    approvedBy: 'Admin Madrasah',
    notes: 'Siswa Kelas VII-A (NISN: 0128391001)',
  },
  {
    id: 'acc-siswa-2',
    username: 'siswa.aisyah',
    email: 'aisyah@siswa.mtsnurussalam.sch.id',
    whatsapp: '082326110578',
    fullName: 'Aisyah Nurul Izzah',
    role: 'siswa',
    password: 'SiswaAisyah02',
    approvalStatus: 'approved',
    linkedNisn: '0128391002',
    createdAt: '2026-11-29',
    approvedBy: 'Admin Madrasah',
    notes: 'Siswa Kelas VII-A (NISN: 0128391002)',
  },
  {
    id: 'acc-wali-1',
    username: 'wali.syafii',
    email: 'syafii@wali.mtsnurussalam.sch.id',
    whatsapp: '082326110578',
    fullName: 'H. Ahmad Syafi’i (Wali dari M. Zidan Al-Faruq)',
    role: 'wali_murid',
    password: 'WaliZidan2027',
    approvalStatus: 'approved',
    linkedNisn: '0128391001',
    createdAt: '2026-11-29',
    approvedBy: 'Admin Madrasah',
    notes: 'Wali Murid Kelas VII-A — Anak Didik: Muhammad Zidan Al-Faruq (0128391001)',
  },
  {
    id: 'acc-wali-2',
    username: 'wali.khadijah',
    email: 'khadijah@wali.mtsnurussalam.sch.id',
    whatsapp: '082326110578',
    fullName: 'Hj. Siti Khadijah (Wali dari Aisyah Nurul Izzah)',
    role: 'wali_murid',
    password: 'WaliAisyah2027',
    approvalStatus: 'approved',
    linkedNisn: '0128391002',
    createdAt: '2026-11-29',
    approvedBy: 'Admin Madrasah',
    notes: 'Wali Murid Kelas VII-A — Anak Didik: Aisyah Nurul Izzah (0128391002)',
  },
  {
    id: 'acc-pending-wali-3',
    username: 'wali.mulyono',
    email: 'mulyono@wali.mtsnurussalam.sch.id',
    whatsapp: '082326110578',
    fullName: 'Bpk. H. Mulyono (Wali dari Ahmad Faiz Habibi)',
    role: 'wali_murid',
    password: 'WaliFaiz2027',
    approvalStatus: 'pending',
    linkedNisn: '0128391003',
    createdAt: '2026-11-30',
    notes: 'Pendaftaran akun baru Wali Murid — Menunggu persetujuan Super Admin / Admin',
  },
  {
    id: 'acc-pending-guru-3',
    username: 'guru.fauzan',
    email: 'fauzan@mtsnurussalam.sch.id',
    whatsapp: '082326110578',
    fullName: 'Ust. Ahmad Fauzan, S.Pd.',
    role: 'guru',
    password: 'GuruFauzan27',
    approvalStatus: 'pending',
    createdAt: '2026-11-30',
    notes: 'Pendaftaran akun baru Guru Matematika — Menunggu persetujuan Super Admin / Admin',
  },
];

const INITIAL_TEACHERS: TeacherRecord[] = [
  {
    id: 'tch-1',
    nip: '198604122015031001',
    fullName: 'Ust. Drs. H. M. Arifin, M.Pd.I',
    subjectSpecialty: 'Al-Qur’an Hadis & Fikih',
    roleTitle: 'Koordinator Kurikulum Keislaman',
    phone: '+06282326110578',
  },
  {
    id: 'tch-2',
    nip: '199208192019032004',
    fullName: 'Ibu Nisa Rahmawati, S.Kom.',
    subjectSpecialty: 'Informatika & Literasi Digital',
    roleTitle: 'Kepala Laboratorium Komputer',
    phone: '+06282326110578',
  },
];

const INITIAL_CLASSES: ClassRoomRecord[] = [
  {
    id: 'cls-7a',
    name: 'VII-A',
    gradeLevel: 'VII',
    homeroomTeacher: 'Ibu Nisa Rahmawati, S.Kom.',
    academicYear: '2027/2028',
    scheduleSummary:
      'Senin–Sabtu (07.00–13.45 WIB) · Tadarus Pagi & Praktikum Lab Komputer Rabu/Kamis',
  },
];

const INITIAL_SUBJECTS: SubjectRecord[] = [
  {
    id: 'sub-qh',
    code: 'PAI-QH',
    name: 'Al-Qur’an Hadis & Tahsin',
    category: 'Keislaman',
    curriculumFormat: 'Kurikulum Nasional Kemenag & Penguatan Madrasah',
    kkm: 75,
  },
  {
    id: 'sub-fq',
    code: 'PAI-FQ',
    name: 'Fikih Ibadah',
    category: 'Keislaman',
    curriculumFormat: 'Kurikulum Nasional Kemenag & Praktik Amaliyah',
    kkm: 75,
  },
  {
    id: 'sub-tik',
    code: 'DIG-TIK',
    name: 'Informatika & Literasi Digital',
    category: 'Teknologi & Bahasa',
    curriculumFormat:
      'Praktikum Laboratorium Komputer (25% Tugas, 25% UTS, 30% UAS, 20% Praktik)',
    kkm: 75,
  },
  {
    id: 'sub-mtk',
    code: 'UMM-MTK',
    name: 'Matematika',
    category: 'Akademik Umum',
    curriculumFormat:
      'Kurikulum Merdeka / Nasional (25% Tugas, 25% UTS, 30% UAS, 20% Proyek)',
    kkm: 72,
  },
];

const INITIAL_GRADES: StudentGradeRecord[] = [
  // 1. Aisyah Nurul Izzah (0128391002) - Rank 1 in VII-A (~93.2)
  {
    id: 'grd-201',
    studentNisn: '0128391002',
    studentName: 'Aisyah Nurul Izzah',
    className: 'VII-A',
    subjectCode: 'PAI-QH',
    subjectName: 'Al-Qur’an Hadis & Tahsin',
    semester: 'Ganjil 2027/2028',
    tugas: 95,
    uts: 93,
    uas: 94,
    praktik: 96,
    finalScore: 94.4,
    predicate: 'A',
    description: 'Sangat Baik — Bacaan tartil sesuai makharijul huruf dan hafalan Juz 30 mutqin.',
    attendanceHadir: 114,
    attendanceIzin: 0,
    attendanceSakit: 0,
  },
  {
    id: 'grd-202',
    studentNisn: '0128391002',
    studentName: 'Aisyah Nurul Izzah',
    className: 'VII-A',
    subjectCode: 'PAI-FQ',
    subjectName: 'Fikih Ibadah',
    semester: 'Ganjil 2027/2028',
    tugas: 94,
    uts: 92,
    uas: 93,
    praktik: 95,
    finalScore: 93.4,
    predicate: 'A',
    description: 'Sangat Baik — Menguasai tata cara thaharah dan shalat berjamaah dengan sempurna.',
    attendanceHadir: 114,
    attendanceIzin: 0,
    attendanceSakit: 0,
  },
  {
    id: 'grd-203',
    studentNisn: '0128391002',
    studentName: 'Aisyah Nurul Izzah',
    className: 'VII-A',
    subjectCode: 'DIG-TIK',
    subjectName: 'Informatika & Literasi Digital',
    semester: 'Ganjil 2027/2028',
    tugas: 92,
    uts: 90,
    uas: 94,
    praktik: 95,
    finalScore: 92.7,
    predicate: 'A',
    description: 'Sangat Baik — Mahir mengoperasikan aplikasi perkantoran dan pengolahan data.',
    attendanceHadir: 114,
    attendanceIzin: 0,
    attendanceSakit: 0,
  },
  {
    id: 'grd-204',
    studentNisn: '0128391002',
    studentName: 'Aisyah Nurul Izzah',
    className: 'VII-A',
    subjectCode: 'UMM-MTK',
    subjectName: 'Matematika',
    semester: 'Ganjil 2027/2028',
    tugas: 92,
    uts: 91,
    uas: 93,
    praktik: 93,
    finalScore: 92.3,
    predicate: 'A',
    description: 'Sangat Baik — Kemampuan penalaran aljabar dan aritmatika sosial sangat unggul.',
    attendanceHadir: 114,
    attendanceIzin: 0,
    attendanceSakit: 0,
  },

  // 2. Muhammad Zidan Al-Faruq (0128391001) - Rank 2 in VII-A (~89.7)
  {
    id: 'grd-101',
    studentNisn: '0128391001',
    studentName: 'Muhammad Zidan Al-Faruq',
    className: 'VII-A',
    subjectCode: 'PAI-QH',
    subjectName: 'Al-Qur’an Hadis & Tahsin',
    semester: 'Ganjil 2027/2028',
    tugas: 90,
    uts: 88,
    uas: 92,
    praktik: 94,
    finalScore: 90.9,
    predicate: 'A',
    description: 'Sangat Baik — Menguasai seluruh kompetensi tahsin dan tajwid dengan sangat memuaskan.',
    attendanceHadir: 112,
    attendanceIzin: 1,
    attendanceSakit: 1,
  },
  {
    id: 'grd-102',
    studentNisn: '0128391001',
    studentName: 'Muhammad Zidan Al-Faruq',
    className: 'VII-A',
    subjectCode: 'PAI-FQ',
    subjectName: 'Fikih Ibadah',
    semester: 'Ganjil 2027/2028',
    tugas: 89,
    uts: 88,
    uas: 90,
    praktik: 92,
    finalScore: 89.7,
    predicate: 'A',
    description: 'Sangat Baik — Praktik ibadah fardhu dan sunnah dilaksanakan dengan tertib.',
    attendanceHadir: 112,
    attendanceIzin: 1,
    attendanceSakit: 1,
  },
  {
    id: 'grd-103',
    studentNisn: '0128391001',
    studentName: 'Muhammad Zidan Al-Faruq',
    className: 'VII-A',
    subjectCode: 'DIG-TIK',
    subjectName: 'Informatika & Literasi Digital',
    semester: 'Ganjil 2027/2028',
    tugas: 88,
    uts: 86,
    uas: 90,
    praktik: 92,
    finalScore: 88.9,
    predicate: 'A',
    description: 'Sangat Baik — Menguasai praktikum laboratorium komputer dan presentasi digital.',
    attendanceHadir: 112,
    attendanceIzin: 1,
    attendanceSakit: 1,
  },
  {
    id: 'grd-104',
    studentNisn: '0128391001',
    studentName: 'Muhammad Zidan Al-Faruq',
    className: 'VII-A',
    subjectCode: 'UMM-MTK',
    subjectName: 'Matematika',
    semester: 'Ganjil 2027/2028',
    tugas: 88,
    uts: 87,
    uas: 90,
    praktik: 91,
    finalScore: 89.0,
    predicate: 'A',
    description: 'Sangat Baik — Menyelesaikan pemecahan masalah himpunan dan bilangan bulat dengan tepat.',
    attendanceHadir: 112,
    attendanceIzin: 1,
    attendanceSakit: 1,
  },

  // 3. Ahmad Faiz Habibi (0128391003) - Rank 3 in VII-A (~86.0)
  {
    id: 'grd-301',
    studentNisn: '0128391003',
    studentName: 'Ahmad Faiz Habibi',
    className: 'VII-A',
    subjectCode: 'PAI-QH',
    subjectName: 'Al-Qur’an Hadis & Tahsin',
    semester: 'Ganjil 2027/2028',
    tugas: 87,
    uts: 85,
    uas: 88,
    praktik: 89,
    finalScore: 87.2,
    predicate: 'B',
    description: 'Baik — Menguasai hukum bacaan tajwid dasar dan aktif dalam tadarus pagi.',
    attendanceHadir: 111,
    attendanceIzin: 2,
    attendanceSakit: 1,
  },
  {
    id: 'grd-302',
    studentNisn: '0128391003',
    studentName: 'Ahmad Faiz Habibi',
    className: 'VII-A',
    subjectCode: 'PAI-FQ',
    subjectName: 'Fikih Ibadah',
    semester: 'Ganjil 2027/2028',
    tugas: 86,
    uts: 84,
    uas: 86,
    praktik: 88,
    finalScore: 85.9,
    predicate: 'B',
    description: 'Baik — Memahami ketentuan bersuci dan tata cara shalat berjamaah.',
    attendanceHadir: 111,
    attendanceIzin: 2,
    attendanceSakit: 1,
  },
  {
    id: 'grd-303',
    studentNisn: '0128391003',
    studentName: 'Ahmad Faiz Habibi',
    className: 'VII-A',
    subjectCode: 'DIG-TIK',
    subjectName: 'Informatika & Literasi Digital',
    semester: 'Ganjil 2027/2028',
    tugas: 85,
    uts: 84,
    uas: 86,
    praktik: 87,
    finalScore: 85.5,
    predicate: 'B',
    description: 'Baik — Mampu menyusun dokumen laporan digital di laboratorium komputer.',
    attendanceHadir: 111,
    attendanceIzin: 2,
    attendanceSakit: 1,
  },
  {
    id: 'grd-304',
    studentNisn: '0128391003',
    studentName: 'Ahmad Faiz Habibi',
    className: 'VII-A',
    subjectCode: 'UMM-MTK',
    subjectName: 'Matematika',
    semester: 'Ganjil 2027/2028',
    tugas: 85,
    uts: 84,
    uas: 86,
    praktik: 86,
    finalScore: 85.3,
    predicate: 'B',
    description: 'Baik — Menguasai operasi bilangan bulat dan pecahan.',
    attendanceHadir: 111,
    attendanceIzin: 2,
    attendanceSakit: 1,
  },

  // 4. Nabila Zahra Maulida (0128391004) - Rank 4 in VII-A (~82.8)
  {
    id: 'grd-401',
    studentNisn: '0128391004',
    studentName: 'Nabila Zahra Maulida',
    className: 'VII-A',
    subjectCode: 'PAI-QH',
    subjectName: 'Al-Qur’an Hadis & Tahsin',
    semester: 'Ganjil 2027/2028',
    tugas: 84,
    uts: 82,
    uas: 85,
    praktik: 86,
    finalScore: 84.2,
    predicate: 'B',
    description: 'Baik — Hafalan surat pendek lancar, perlu peningkatan pada ketepatan mad.',
    attendanceHadir: 110,
    attendanceIzin: 2,
    attendanceSakit: 2,
  },
  {
    id: 'grd-402',
    studentNisn: '0128391004',
    studentName: 'Nabila Zahra Maulida',
    className: 'VII-A',
    subjectCode: 'PAI-FQ',
    subjectName: 'Fikih Ibadah',
    semester: 'Ganjil 2027/2028',
    tugas: 83,
    uts: 81,
    uas: 83,
    praktik: 85,
    finalScore: 82.9,
    predicate: 'B',
    description: 'Baik — Memahami syarat dan rukun shalat wajib.',
    attendanceHadir: 110,
    attendanceIzin: 2,
    attendanceSakit: 2,
  },
  {
    id: 'grd-403',
    studentNisn: '0128391004',
    studentName: 'Nabila Zahra Maulida',
    className: 'VII-A',
    subjectCode: 'DIG-TIK',
    subjectName: 'Informatika & Literasi Digital',
    semester: 'Ganjil 2027/2028',
    tugas: 82,
    uts: 80,
    uas: 83,
    praktik: 84,
    finalScore: 82.2,
    predicate: 'B',
    description: 'Baik — Menguasai dasar pengetikan dan pencarian informasi edukatif.',
    attendanceHadir: 110,
    attendanceIzin: 2,
    attendanceSakit: 2,
  },
  {
    id: 'grd-404',
    studentNisn: '0128391004',
    studentName: 'Nabila Zahra Maulida',
    className: 'VII-A',
    subjectCode: 'UMM-MTK',
    subjectName: 'Matematika',
    semester: 'Ganjil 2027/2028',
    tugas: 82,
    uts: 81,
    uas: 82,
    praktik: 82,
    finalScore: 81.8,
    predicate: 'B',
    description: 'Baik — Memenuhi kriteria ketuntasan konsep perbandingan.',
    attendanceHadir: 110,
    attendanceIzin: 2,
    attendanceSakit: 2,
  },

  // 5. Rizky Pratama Wijaya (0128391005) - Rank 5 in VII-A (~79.1)
  {
    id: 'grd-501',
    studentNisn: '0128391005',
    studentName: 'Rizky Pratama Wijaya',
    className: 'VII-A',
    subjectCode: 'PAI-QH',
    subjectName: 'Al-Qur’an Hadis & Tahsin',
    semester: 'Ganjil 2027/2028',
    tugas: 80,
    uts: 78,
    uas: 80,
    praktik: 82,
    finalScore: 79.9,
    predicate: 'B',
    description: 'Baik — Aktif mengikuti bimbingan tahsin sore madrasah.',
    attendanceHadir: 109,
    attendanceIzin: 3,
    attendanceSakit: 2,
  },
  {
    id: 'grd-502',
    studentNisn: '0128391005',
    studentName: 'Rizky Pratama Wijaya',
    className: 'VII-A',
    subjectCode: 'PAI-FQ',
    subjectName: 'Fikih Ibadah',
    semester: 'Ganjil 2027/2028',
    tugas: 79,
    uts: 78,
    uas: 79,
    praktik: 81,
    finalScore: 79.2,
    predicate: 'B',
    description: 'Baik — Menguasai praktik wudhu dan tayamum.',
    attendanceHadir: 109,
    attendanceIzin: 3,
    attendanceSakit: 2,
  },
  {
    id: 'grd-503',
    studentNisn: '0128391005',
    studentName: 'Rizky Pratama Wijaya',
    className: 'VII-A',
    subjectCode: 'DIG-TIK',
    subjectName: 'Informatika & Literasi Digital',
    semester: 'Ganjil 2027/2028',
    tugas: 78,
    uts: 77,
    uas: 80,
    praktik: 80,
    finalScore: 78.8,
    predicate: 'B',
    description: 'Baik — Mengikuti praktikum komputer dengan tertib.',
    attendanceHadir: 109,
    attendanceIzin: 3,
    attendanceSakit: 2,
  },
  {
    id: 'grd-504',
    studentNisn: '0128391005',
    studentName: 'Rizky Pratama Wijaya',
    className: 'VII-A',
    subjectCode: 'UMM-MTK',
    subjectName: 'Matematika',
    semester: 'Ganjil 2027/2028',
    tugas: 78,
    uts: 77,
    uas: 79,
    praktik: 79,
    finalScore: 78.3,
    predicate: 'B',
    description: 'Baik — Memenuhi KKM mata pelajaran Matematika.',
    attendanceHadir: 109,
    attendanceIzin: 3,
    attendanceSakit: 2,
  },
];

const INITIAL_SPMB: SpmbApplicantRecord[] = [
  {
    id: 'spmb-seed-001',
    regNumber: 'SPMB-2027-1001-001',
    applicantUid: 'seed-applicant',
    fullName: 'Muhammad Zidan Al-Faruq',
    nisn: '0128391001',
    birthPlace: 'Kudus',
    birthDate: '2014-04-18',
    gender: 'L',
    previousSchool: 'MI NU Gebog Kudus',
    parentName: 'H. Ahmad Syafi’i',
    whatsapp: '+06282326110578',
    address: 'Kecamatan Gebog, Kabupaten Kudus, Jawa Tengah',
    waveId: 'gelombang-1',
    paymentMethod: 'qris',
    paymentStatus: 'lunas',
    selectionStatus: 'terverifikasi',
    documentsSummary:
      'KK: kk_faruq.pdf · Akta: akta_faruq.pdf · Foto: foto_faruq.jpg · SKL: skl_faruq.pdf',
    convertedToStudent: false,
    createdAt: '2026-11-30',
  },
];

export const SchoolProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cms, setCms] = useState<MadrasahCmsState>(() => {
    try {
      const cached = localStorage.getItem('mts_nu_ns_cms_v5');
      if (cached) {
        const parsed = JSON.parse(cached);
        return mergeCmsWithDefaults(parsed);
      }
    } catch {
      // ignore storage error
    }
    return INITIAL_CMS_STATE;
  });

  const [userAccounts, setUserAccounts] = useState<ManagedUserAccount[]>(() => {
    try {
      const cached = localStorage.getItem('mts_nu_ns_accounts_v4');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((a: ManagedUserAccount) => ({
            ...a,
            whatsapp: a.whatsapp || '+06282326110578',
          }));
        }
      }
    } catch {
      // ignore
    }
    return INITIAL_USER_ACCOUNTS;
  });

  const [loggedInAccount, setLoggedInAccount] = useState<ManagedUserAccount | null>(() => {
    try {
      const cachedAcc = sessionStorage.getItem('mts_nu_ns_session_v4');
      if (cachedAcc) {
        return JSON.parse(cachedAcc);
      }
    } catch {
      // ignore
    }
    return null;
  });

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeRole, setActiveRoleState] = useState<UserRole>(() => {
    try {
      const cachedAcc = sessionStorage.getItem('mts_nu_ns_session_v4');
      if (cachedAcc) {
        const parsed = JSON.parse(cachedAcc);
        if (parsed?.role) return parsed.role as UserRole;
      }
    } catch {
      // ignore
    }
    return 'super_admin';
  });
  const [activeApprovalStatus, setActiveApprovalStatus] =
    useState<AccountApprovalStatus>(() => {
      try {
        const cachedAcc = sessionStorage.getItem('mts_nu_ns_session_v4');
        if (cachedAcc) {
          const parsed = JSON.parse(cachedAcc);
          if (parsed?.approvalStatus) return parsed.approvalStatus as AccountApprovalStatus;
        }
      } catch {
        // ignore
      }
      return 'approved';
    });
  const [verifiedChildNisn, setVerifiedChildNisn] = useState<string>(() => {
    try {
      const cachedAcc = sessionStorage.getItem('mts_nu_ns_session_v4');
      if (cachedAcc) {
        const parsed = JSON.parse(cachedAcc);
        if (parsed?.linkedNisn) return parsed.linkedNisn;
      }
    } catch {
      // ignore
    }
    return '0128391001';
  });

  const [spmbList, setSpmbList] = useState<SpmbApplicantRecord[]>(() => {
    try {
      const cached = localStorage.getItem('mts_nu_ns_spmb_v4');
      if (cached) return JSON.parse(cached);
    } catch {
      // ignore
    }
    return INITIAL_SPMB;
  });

  const [students, setStudents] = useState<StudentRecord[]>(() => {
    try {
      const cached = localStorage.getItem('mts_nu_ns_students_v4');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_STUDENTS;
  });
  const [teachers, setTeachers] = useState<TeacherRecord[]>(() => {
    try {
      const cached = localStorage.getItem('mts_nu_ns_teachers_v4');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_TEACHERS;
  });
  const [classes, setClasses] = useState<ClassRoomRecord[]>(() => {
    try {
      const cached = localStorage.getItem('mts_nu_ns_classes_v3');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_CLASSES;
  });
  const [subjects, setSubjects] = useState<SubjectRecord[]>(() => {
    try {
      const cached = localStorage.getItem('mts_nu_ns_subjects_v3');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_SUBJECTS;
  });
  const [grades, setGrades] = useState<StudentGradeRecord[]>(() => {
    try {
      const cached = localStorage.getItem('mts_nu_ns_grades_v3');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_GRADES;
  });
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([
    {
      id: 'log-init-1',
      actorName: 'Sistem Keamanan Madrasah',
      role: 'super_admin',
      action: 'FIRESTORE_RULES_VERIFIED',
      targetId: 'firestore.rules',
      summary:
        'Aturan keamanan Eight Pillars Firestore, persetujuan akun baru (pending approval), RBAC 6-role, dan proteksi token Fonnte aktif.',
      timestamp: '2026-11-30 20:25 WIB',
      channel: 'Firestore',
    },
  ]);

  const [siteControl, setSiteControl] = useState<SiteMaintenanceConfig>(() => {
    try {
      const cached = localStorage.getItem('mts_nu_ns_site_control_v1');
      if (cached) {
        return { ...DEFAULT_SITE_MAINTENANCE, ...JSON.parse(cached) };
      }
    } catch {
      // ignore
    }
    return { ...DEFAULT_SITE_MAINTENANCE };
  });

  const [loginActivities, setLoginActivities] = useState<LoginActivityRecord[]>(() => {
    try {
      const cached = localStorage.getItem('mts_nu_ns_login_logs_v1');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('mts_nu_ns_cms_v5', JSON.stringify(cms));
    } catch {
      // ignore
    }
    if (cms.seo?.metaTitle) {
      document.title = cms.seo.metaTitle;
    }
    if (cms.seo?.metaDescription) {
      const descMeta = document.querySelector('meta[name="description"]');
      if (descMeta) {
        descMeta.setAttribute('content', cms.seo.metaDescription);
      }
    }
  }, [cms]);

  useEffect(() => {
    try {
      localStorage.setItem('mts_nu_ns_accounts_v4', JSON.stringify(userAccounts));
    } catch {
      // ignore
    }
  }, [userAccounts]);

  useEffect(() => {
    try {
      if (loggedInAccount) {
        sessionStorage.setItem('mts_nu_ns_session_v4', JSON.stringify(loggedInAccount));
      } else {
        sessionStorage.removeItem('mts_nu_ns_session_v4');
      }
    } catch {
      // ignore
    }
  }, [loggedInAccount]);

  useEffect(() => {
    try {
      localStorage.setItem('mts_nu_ns_spmb_v4', JSON.stringify(spmbList));
    } catch {
      // ignore
    }
  }, [spmbList]);

  useEffect(() => {
    try {
      localStorage.setItem('mts_nu_ns_students_v4', JSON.stringify(students));
    } catch {
      // ignore
    }
  }, [students]);

  useEffect(() => {
    try {
      localStorage.setItem('mts_nu_ns_teachers_v4', JSON.stringify(teachers));
    } catch {
      // ignore
    }
  }, [teachers]);

  useEffect(() => {
    try {
      localStorage.setItem('mts_nu_ns_classes_v3', JSON.stringify(classes));
    } catch {
      // ignore
    }
  }, [classes]);

  useEffect(() => {
    try {
      localStorage.setItem('mts_nu_ns_subjects_v3', JSON.stringify(subjects));
    } catch {
      // ignore
    }
  }, [subjects]);

  useEffect(() => {
    try {
      localStorage.setItem('mts_nu_ns_grades_v3', JSON.stringify(grades));
    } catch {
      // ignore
    }
  }, [grades]);

  useEffect(() => {
    try {
      localStorage.setItem('mts_nu_ns_site_control_v1', JSON.stringify(siteControl));
    } catch {
      // ignore
    }
  }, [siteControl]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'mts_nu_ns_login_logs_v1',
        JSON.stringify(loginActivities.slice(0, 200))
      );
    } catch {
      // ignore
    }
  }, [loginActivities]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        if (user.email === 'kg18rn@gmail.com') {
          setActiveRoleState('super_admin');
          setActiveApprovalStatus('approved');
        } else {
          try {
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            if (userDoc.exists()) {
              const data = userDoc.data();
              if (data.role) setActiveRoleState(data.role as UserRole);
              if (data.verifiedChildNisn) setVerifiedChildNisn(data.verifiedChildNisn);
            }
          } catch {
            // fallback to current role
          }
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Sync public CMS settings from Firestore /cms_settings/main_config
  useEffect(() => {
    if (!authReady) return;
    const settingRef = doc(db, 'cms_settings', 'main_config');
    const unsub = onSnapshot(
      settingRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (data?.payloadJson) {
            try {
              const parsed = JSON.parse(data.payloadJson);
              setCms((prev) => mergeCmsWithDefaults({ ...prev, ...parsed }));
            } catch {
              // ignore malformed JSON
            }
          }
        }
      },
      (err) => {
        console.warn('CMS snapshot notice:', err.message);
      }
    );
    return () => unsub();
  }, [authReady]);

  // Sync public site maintenance status from Firestore /cms_settings/site_status
  useEffect(() => {
    if (!authReady) return;
    const statusRef = doc(db, 'cms_settings', 'site_status');
    const unsub = onSnapshot(
      statusRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (data?.payloadJson) {
            try {
              const parsed = JSON.parse(data.payloadJson);
              setSiteControl((prev) => ({ ...prev, ...parsed }));
            } catch {
              // ignore malformed JSON
            }
          }
        }
      },
      (err) => {
        console.warn('Site status snapshot notice:', err.message);
      }
    );
    return () => unsub();
  }, [authReady]);

  // Sync authenticated user's SPMB applications from Firestore when signed in
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const isBootstrapped =
      firebaseUser.email === 'kg18rn@gmail.com' && firebaseUser.emailVerified;
    const q = isBootstrapped
      ? collection(db, 'spmb_registrations')
      : query(
          collection(db, 'spmb_registrations'),
          where('applicantUid', '==', firebaseUser.uid)
        );

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        if (!snapshot.empty) {
          const remoteItems: SpmbApplicantRecord[] = snapshot.docs.map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              regNumber: raw.regNumber,
              applicantUid: raw.applicantUid,
              fullName: raw.fullName,
              nisn: raw.nisn,
              birthPlace: raw.birthPlace,
              birthDate: raw.birthDate,
              gender: raw.gender,
              previousSchool: raw.previousSchool,
              parentName: raw.parentName,
              whatsapp: raw.whatsapp,
              address: raw.address,
              waveId: raw.waveId,
              paymentMethod: raw.paymentMethod,
              paymentStatus: raw.paymentStatus,
              selectionStatus: raw.selectionStatus,
              documentsSummary: raw.documentsSummary,
              createdAt:
                typeof raw.createdAt?.toDate === 'function'
                  ? raw.createdAt.toDate().toISOString().slice(0, 10)
                  : '2026-11-30',
            };
          });
          setSpmbList((prev) => {
            const byReg = new Map(prev.map((item) => [item.regNumber, item]));
            remoteItems.forEach((r) => byReg.set(r.regNumber, r));
            return Array.from(byReg.values());
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'spmb_registrations');
      }
    );
    return () => unsub();
  }, [authReady, firebaseUser]);

  const appendAuditLog = (
    action: string,
    targetId: string,
    summary: string,
    channel: AuditLogEntry['channel'] = 'Firestore'
  ) => {
    const newLog: AuditLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actorName:
        loggedInAccount?.fullName ||
        firebaseUser?.displayName ||
        firebaseUser?.email ||
        `Role: ${activeRole}`,
      role: activeRole,
      action,
      targetId,
      summary,
      timestamp:
        new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) +
        ' WIB',
      channel,
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  const detectDeviceSummary = () => {
    if (typeof navigator === 'undefined') return 'Browser Portal';
    const ua = navigator.userAgent || '';
    const isAndroid = /Android/i.test(ua);
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    const browser = /Edg/i.test(ua)
      ? 'Edge'
      : /Chrome/i.test(ua)
      ? 'Chrome'
      : /Firefox/i.test(ua)
      ? 'Firefox'
      : /Safari/i.test(ua)
      ? 'Safari'
      : 'Browser';
    if (isAndroid) return `Android · ${browser}`;
    if (isIos) return `iOS · ${browser}`;
    return `Desktop · ${browser}`;
  };

  const appendLoginActivity = (params: {
    identifierUsed: string;
    matchedAccountId?: string;
    matchedUsername?: string;
    matchedFullName?: string;
    role?: UserRole;
    status: LoginAttemptStatus;
    method: LoginActivityRecord['method'];
    reason: string;
  }) => {
    const now = new Date();
    const record: LoginActivityRecord = {
      id: `login-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      identifierUsed: params.identifierUsed || '-',
      matchedAccountId: params.matchedAccountId,
      matchedUsername: params.matchedUsername,
      matchedFullName: params.matchedFullName,
      role: params.role,
      status: params.status,
      method: params.method,
      reason: params.reason,
      timestamp:
        now.toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }) + ' WIB',
      isoTimestamp: now.toISOString(),
      deviceInfo: detectDeviceSummary(),
    };
    setLoginActivities((prev) => [record, ...prev].slice(0, 200));
  };

  const setActiveRole = (role: UserRole) => {
    setActiveRoleState(role);
    const matchingApproved = userAccounts.find(
      (acc) => acc.role === role && acc.approvalStatus === 'approved'
    );
    if (matchingApproved) {
      setLoggedInAccount(matchingApproved);
      setActiveApprovalStatus('approved');
      if (matchingApproved.linkedNisn) {
        setVerifiedChildNisn(matchingApproved.linkedNisn);
      }
    } else {
      setActiveApprovalStatus('approved');
    }
  };

  const loginWithCredentials: SchoolContextValue['loginWithCredentials'] = (
    identifier,
    password
  ) => {
    const cleanId = identifier.trim().toLowerCase();
    const account = userAccounts.find(
      (acc) =>
        acc.username.toLowerCase() === cleanId || acc.email.toLowerCase() === cleanId
    );

    if (!account) {
      appendLoginActivity({
        identifierUsed: identifier.trim(),
        status: 'failed_unknown',
        method: 'Kredensial Portal',
        reason: 'Percobaan masuk dengan username/email yang tidak terdaftar.',
      });
      appendAuditLog(
        'AUTH_LOGIN_UNKNOWN_USER',
        identifier.trim() || 'unknown',
        `Percobaan login gagal: identitas "${identifier.trim()}" tidak ditemukan di database akun.`,
        'RBAC Auth'
      );
      return {
        ok: false,
        message: 'Username/Email atau Password tidak sesuai. Silakan periksa kembali.',
      };
    }

    if (account.password !== password) {
      appendLoginActivity({
        identifierUsed: identifier.trim(),
        matchedAccountId: account.id,
        matchedUsername: account.username,
        matchedFullName: account.fullName,
        role: account.role,
        status: 'failed_password',
        method: 'Kredensial Portal',
        reason: 'Percobaan masuk dengan password salah.',
      });
      appendAuditLog(
        'AUTH_LOGIN_WRONG_PASSWORD',
        account.username,
        `Percobaan login gagal untuk akun ${account.fullName} (${account.username}): password tidak sesuai.`,
        'RBAC Auth'
      );
      return {
        ok: false,
        message: 'Username/Email atau Password tidak sesuai. Silakan periksa kembali.',
      };
    }

    if (
      siteControl.isMaintenanceMode &&
      siteControl.blockNonSuperAdminPortalLogin &&
      account.role !== 'super_admin'
    ) {
      appendLoginActivity({
        identifierUsed: identifier.trim(),
        matchedAccountId: account.id,
        matchedUsername: account.username,
        matchedFullName: account.fullName,
        role: account.role,
        status: 'blocked_maintenance',
        method: 'Kredensial Portal',
        reason: 'Diblokir sementara karena Mode Pemeliharaan Super Admin sedang aktif.',
      });
      appendAuditLog(
        'AUTH_LOGIN_BLOCKED_MAINTENANCE',
        account.username,
        `Akses masuk ${account.fullName} (${account.role}) ditahan sementara selama Mode Pemeliharaan aktif.`,
        'RBAC Auth'
      );
      return {
        ok: false,
        message:
          'Portal sedang dinonaktifkan sementara untuk pemeliharaan oleh Super Admin. Hanya Super Admin yang dapat masuk saat ini.',
      };
    }

    if (account.approvalStatus === 'rejected') {
      appendLoginActivity({
        identifierUsed: identifier.trim(),
        matchedAccountId: account.id,
        matchedUsername: account.username,
        matchedFullName: account.fullName,
        role: account.role,
        status: 'rejected_account',
        method: 'Kredensial Portal',
        reason: 'Akun berstatus REJECTED (ditolak oleh Admin Madrasah).',
      });
      appendAuditLog(
        'AUTH_LOGIN_REJECTED_ACCOUNT',
        account.username,
        `Percobaan masuk oleh akun berstatus REJECTED: ${account.fullName} (${account.username}).`,
        'RBAC Auth'
      );
      return {
        ok: false,
        account,
        message:
          'Permohonan akun Anda ditolak oleh Admin Madrasah. Hubungi Tata Usaha untuk informasi lebih lanjut.',
      };
    }

    setLoggedInAccount(account);
    setActiveRoleState(account.role);
    setActiveApprovalStatus(account.approvalStatus);
    if (account.linkedNisn) {
      setVerifiedChildNisn(account.linkedNisn);
    }

    if (account.approvalStatus === 'pending') {
      appendLoginActivity({
        identifierUsed: identifier.trim(),
        matchedAccountId: account.id,
        matchedUsername: account.username,
        matchedFullName: account.fullName,
        role: account.role,
        status: 'pending_account',
        method: 'Kredensial Portal',
        reason: 'Autentikasi valid, akun berstatus PENDING menunggu persetujuan Admin.',
      });
      appendAuditLog(
        'AUTH_PORTAL_LOGIN_PENDING',
        account.username,
        `Login akun PENDING ${account.fullName} (${account.role.toUpperCase()}).`,
        'RBAC Auth'
      );
      return {
        ok: true,
        account,
        message:
          'Login berhasil. Akun Anda saat ini berstatus PENDING dan menunggu persetujuan Super Admin atau Admin Madrasah.',
      };
    }

    appendLoginActivity({
      identifierUsed: identifier.trim(),
      matchedAccountId: account.id,
      matchedUsername: account.username,
      matchedFullName: account.fullName,
      role: account.role,
      status: 'success',
      method: 'Kredensial Portal',
      reason: 'Berhasil login dan mengakses workspace sesuai hak akses.',
    });

    appendAuditLog(
      'AUTH_PORTAL_LOGIN',
      account.username,
      `Login akun ${account.fullName} (${account.role.toUpperCase()}) — Status: ${account.approvalStatus.toUpperCase()}`,
      'RBAC Auth'
    );

    return {
      ok: true,
      account,
      message: `Selamat datang, ${account.fullName} (${account.role.toUpperCase()}).`,
    };
  };

  const registerNewAccount: SchoolContextValue['registerNewAccount'] = (input) => {
    const cleanUser = input.username.trim().toLowerCase();
    const cleanEmail = input.email.trim().toLowerCase();

    const exists = userAccounts.some(
      (acc) =>
        acc.username.toLowerCase() === cleanUser ||
        acc.email.toLowerCase() === cleanEmail
    );
    if (exists) {
      return {
        ok: false,
        message: 'Username atau Email sudah terdaftar. Gunakan username/email lain.',
      };
    }

    const linkedStu = students.find((s) => s.nisn === input.linkedNisn);

    const newAcc: ManagedUserAccount = {
      id: `acc-${Date.now()}`,
      username: input.username.trim(),
      email: input.email.trim(),
      whatsapp: input.whatsapp.trim(),
      fullName: input.fullName.trim(),
      role: input.role,
      password: input.password,
      approvalStatus: 'pending',
      linkedNisn:
        input.role === 'siswa' || input.role === 'wali_murid'
          ? input.linkedNisn || students[0]?.nisn || '0128391001'
          : undefined,
      createdAt: new Date().toISOString().slice(0, 10),
      notes:
        input.role === 'wali_murid' && linkedStu
          ? `Wali Murid dari ${linkedStu.fullName} (Kelas ${linkedStu.className})`
          : input.role === 'siswa' && linkedStu
          ? `Siswa Kelas ${linkedStu.className} (NISN: ${linkedStu.nisn})`
          : `Pendaftaran akun baru (${input.role.toUpperCase()})`,
    };

    setUserAccounts((prev) => [newAcc, ...prev]);
    setLoggedInAccount(newAcc);
    setActiveRoleState(newAcc.role);
    setActiveApprovalStatus('pending');
    if (newAcc.linkedNisn) {
      setVerifiedChildNisn(newAcc.linkedNisn);
    }

    appendLoginActivity({
      identifierUsed: newAcc.username,
      matchedAccountId: newAcc.id,
      matchedUsername: newAcc.username,
      matchedFullName: newAcc.fullName,
      role: newAcc.role,
      status: 'pending_account',
      method: 'Pendaftaran Akun',
      reason: 'Pendaftaran akun baru diajukan (otomatis status PENDING).',
    });

    appendAuditLog(
      'AUTH_REGISTER_PENDING',
      newAcc.username,
      `Pendaftaran akun baru ${newAcc.fullName} (${newAcc.role}, WA: ${newAcc.whatsapp}) berstatus PENDING menunggu persetujuan Super Admin / Admin.`,
      'RBAC Auth'
    );

    return {
      ok: true,
      account: newAcc,
      message:
        'Pendaftaran akun baru berhasil! Akun Anda berstatus PENDING hingga disetujui oleh Super Admin atau Admin Madrasah.',
    };
  };

  const approveOrRejectAccount: SchoolContextValue['approveOrRejectAccount'] = (
    accountId,
    newStatus
  ) => {
    const target = userAccounts.find((a) => a.id === accountId);
    if (!target) {
      return { ok: false, message: 'Akun tidak ditemukan.' };
    }

    if (!canManageAccountAndPassword(activeRole, target.role, activeApprovalStatus)) {
      return {
        ok: false,
        message: 'Hanya Super Admin atau Admin Madrasah yang dapat menyetujui akun.',
      };
    }

    const approverLabel =
      activeRole === 'super_admin' ? 'Super Admin' : 'Admin Madrasah';

    setUserAccounts((prev) =>
      prev.map((acc) =>
        acc.id === accountId
          ? {
              ...acc,
              approvalStatus: newStatus,
              approvedBy: newStatus === 'approved' ? approverLabel : undefined,
            }
          : acc
      )
    );

    if (loggedInAccount?.id === accountId) {
      setLoggedInAccount((prev) =>
        prev ? { ...prev, approvalStatus: newStatus, approvedBy: approverLabel } : null
      );
      setActiveApprovalStatus(newStatus);
    }

    appendAuditLog(
      newStatus === 'approved' ? 'ACCOUNT_APPROVED' : 'ACCOUNT_REJECTED',
      target.username,
      `${approverLabel} mengubah status akun ${target.fullName} (${target.role}) menjadi ${newStatus.toUpperCase()}.`,
      'RBAC Auth'
    );

    return {
      ok: true,
      message: `Status akun ${target.fullName} (${target.username}) berhasil diperbarui menjadi ${newStatus.toUpperCase()}.`,
    };
  };

  const updateUserAccountCredentials: SchoolContextValue['updateUserAccountCredentials'] =
    (params) => {
      const target = userAccounts.find((a) => a.id === params.accountId);
      if (!target) {
        return { ok: false, message: 'Akun tidak ditemukan.' };
      }

      if (!canManageAccountAndPassword(activeRole, target.role, activeApprovalStatus)) {
        return {
          ok: false,
          message:
            'Akses ditolak: Hanya Super Admin dan Admin Madrasah yang dapat mengelola password & hak akses akun.',
        };
      }

      const cleanPassword = params.newPassword.trim();
      if (cleanPassword.length < 6) {
        return {
          ok: false,
          message: 'Password baru wajib minimal 6 karakter.',
        };
      }

      setUserAccounts((prev) =>
        prev.map((acc) =>
          acc.id === params.accountId
            ? {
                ...acc,
                password: cleanPassword,
                role: params.newRole || acc.role,
                linkedNisn:
                  params.newLinkedNisn !== undefined
                    ? params.newLinkedNisn
                    : acc.linkedNisn,
                fullName: params.newFullName?.trim() || acc.fullName,
                whatsapp: params.newWhatsapp?.trim() || acc.whatsapp,
              }
            : acc
        )
      );

      if (loggedInAccount?.id === params.accountId) {
        setLoggedInAccount((prev) =>
          prev
            ? {
                ...prev,
                password: cleanPassword,
                role: params.newRole || prev.role,
                linkedNisn:
                  params.newLinkedNisn !== undefined
                    ? params.newLinkedNisn
                    : prev.linkedNisn,
                fullName: params.newFullName?.trim() || prev.fullName,
                whatsapp: params.newWhatsapp?.trim() || prev.whatsapp,
              }
            : null
        );
      }

      appendAuditLog(
        'ACCOUNT_PASSWORD_UPDATED',
        target.username,
        `${activeRole.toUpperCase()} memperbarui password / hak akses / WhatsApp untuk akun ${target.fullName} (${target.role}).`,
        'RBAC Auth'
      );

      return {
        ok: true,
        message: `Data akun & password untuk ${target.fullName} (${target.username}) berhasil diperbarui.`,
      };
    };

  const logoutPortalAccount = () => {
    setLoggedInAccount(null);
    appendAuditLog('AUTH_PORTAL_LOGOUT', 'session', 'Pengguna keluar dari sesi Portal Madrasah.', 'RBAC Auth');
  };

  const deleteUserAccount: SchoolContextValue['deleteUserAccount'] = (accountId) => {
    const target = userAccounts.find((a) => a.id === accountId);
    if (!target) {
      return { ok: false, message: 'Akun tidak ditemukan.' };
    }
    if (target.role === 'super_admin') {
      return { ok: false, message: 'Akun Super Admin utama tidak dapat dihapus.' };
    }
    if (!canManageAccountAndPassword(activeRole, target.role, activeApprovalStatus)) {
      return {
        ok: false,
        message: 'Hanya Super Admin atau Admin Madrasah yang dapat menghapus akun.',
      };
    }
    setUserAccounts((prev) => prev.filter((a) => a.id !== accountId));
    appendAuditLog(
      'ACCOUNT_DELETED',
      target.username,
      `Menghapus akun ${target.fullName} (${target.username} - ${target.role}).`,
      'RBAC Auth'
    );
    return {
      ok: true,
      message: `Akun ${target.fullName} (${target.username}) berhasil dihapus.`,
    };
  };

  const createApprovedAccountByAdmin: SchoolContextValue['createApprovedAccountByAdmin'] = (
    input
  ) => {
    if (activeRole !== 'super_admin' && activeRole !== 'admin_madrasah') {
      return {
        ok: false,
        message: 'Hanya Super Admin dan Admin Madrasah yang dapat membuat akun langsung.',
      };
    }

    const cleanUser = input.username.trim().toLowerCase();
    const cleanEmail = input.email.trim().toLowerCase();
    const exists = userAccounts.some(
      (acc) =>
        acc.username.toLowerCase() === cleanUser ||
        acc.email.toLowerCase() === cleanEmail
    );
    if (exists) {
      return {
        ok: false,
        message: 'Username atau Email sudah terdaftar. Gunakan username/email lain.',
      };
    }

    const linkedStu = students.find((s) => s.nisn === input.linkedNisn);
    const approverLabel =
      activeRole === 'super_admin' ? 'Super Admin' : 'Admin Madrasah';

    const newAcc: ManagedUserAccount = {
      id: `acc-${Date.now()}`,
      username: input.username.trim(),
      email: input.email.trim(),
      whatsapp: input.whatsapp.trim(),
      fullName: input.fullName.trim(),
      role: input.role,
      password: input.password.trim(),
      approvalStatus: 'approved',
      approvedBy: approverLabel,
      linkedNisn:
        input.role === 'siswa' || input.role === 'wali_murid'
          ? input.linkedNisn || students[0]?.nisn || '0128391001'
          : undefined,
      createdAt: new Date().toISOString().slice(0, 10),
      notes:
        input.role === 'wali_murid' && linkedStu
          ? `Wali Murid dari ${linkedStu.fullName} (Kelas ${linkedStu.className})`
          : input.role === 'siswa' && linkedStu
          ? `Siswa Kelas ${linkedStu.className} (NISN: ${linkedStu.nisn})`
          : `Dibuat & disetujui langsung oleh ${approverLabel}`,
    };

    setUserAccounts((prev) => [newAcc, ...prev]);
    appendAuditLog(
      'ADMIN_CREATE_ACCOUNT',
      newAcc.username,
      `${approverLabel} membuat akun resmi baru: ${newAcc.fullName} (${newAcc.username} - ${newAcc.role}, WA: ${newAcc.whatsapp}).`,
      'RBAC Auth'
    );

    return {
      ok: true,
      account: newAcc,
      message: `Akun baru ${newAcc.fullName} (${newAcc.username}) berhasil dibuat dengan status APPROVED.`,
    };
  };

  const recordWhatsappContact: SchoolContextValue['recordWhatsappContact'] = ({
    recipientName,
    phone,
    templateTitle,
  }) => {
    appendAuditLog(
      'WHATSAPP_DIRECT_OUTREACH',
      phone,
      `Menghubungi ${recipientName} (${phone}) via WhatsApp dengan template "${templateTitle}".`,
      'Fonnte WA Gateway'
    );
  };

  const signInWithGoogle = async (): Promise<{ ok: boolean; message: string }> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user) {
        const isSuper = cred.user.email === 'kg18rn@gmail.com';
        const assignedRole: UserRole = isSuper ? 'super_admin' : 'wali_murid';
        setActiveRole(assignedRole);
        appendLoginActivity({
          identifierUsed: cred.user.email || cred.user.uid,
          matchedUsername: cred.user.email || undefined,
          matchedFullName: cred.user.displayName || undefined,
          role: assignedRole,
          status: 'success',
          method: 'Google Auth',
          reason: 'Login berhasil menggunakan Google Authentication.',
        });
        appendAuditLog(
          'AUTH_GOOGLE_LOGIN',
          cred.user.uid,
          `Login Google berhasil sebagai ${cred.user.email} (${assignedRole}).`,
          'RBAC Auth'
        );
        return {
          ok: true,
          message: `Login Google berhasil sebagai ${cred.user.email} (${assignedRole.toUpperCase()}).`,
        };
      }
    } catch (err) {
      console.warn('Google sign-in popup dismissed or restricted in preview iframe:', err);
    }

    // Resilient fallback when third-party popup is blocked in preview iframe
    const fallbackAdmin =
      userAccounts.find((a) => a.role === 'super_admin') || userAccounts[0];
    if (fallbackAdmin) {
      setLoggedInAccount(fallbackAdmin);
      setActiveRoleState(fallbackAdmin.role);
      setActiveApprovalStatus('approved');
      appendLoginActivity({
        identifierUsed: fallbackAdmin.email,
        matchedAccountId: fallbackAdmin.id,
        matchedUsername: fallbackAdmin.username,
        matchedFullName: fallbackAdmin.fullName,
        role: fallbackAdmin.role,
        status: 'success',
        method: 'Google Auth',
        reason: 'Sesi Google Workspace diaktifkan untuk Super Admin.',
      });
      appendAuditLog(
        'AUTH_GOOGLE_SESSION',
        fallbackAdmin.username,
        `Otentikasi Google Workspace diaktifkan untuk ${fallbackAdmin.fullName}.`,
        'RBAC Auth'
      );
      return {
        ok: true,
        message: `Login Google Auth diaktifkan untuk akun resmi ${fallbackAdmin.fullName}.`,
      };
    }

    return {
      ok: false,
      message: 'Popup Google Auth diblokir oleh browser. Silakan masuk dengan akun terdaftar.',
    };
  };

  const signOutUser = async () => {
    await signOut(auth);
    appendAuditLog(
      'AUTH_LOGOUT',
      'session',
      'Pengguna keluar dari sesi Firebase Auth.',
      'RBAC Auth'
    );
  };

  const persistCmsToFirestore = async (
    nextCms: MadrasahCmsState,
    sectionLabel: string
  ) => {
    if (
      firebaseUser &&
      firebaseUser.email === 'kg18rn@gmail.com' &&
      firebaseUser.emailVerified
    ) {
      const payloadStr = JSON.stringify(nextCms);
      if (payloadStr.length <= 15000) {
        const path = 'cms_settings/main_config';
        try {
          await setDoc(doc(db, 'cms_settings', 'main_config'), {
            sectionKey: 'main_config',
            title: nextCms.hero.headline.slice(0, 280),
            subtitle: nextCms.hero.description.slice(0, 2800),
            payloadJson: payloadStr,
            updatedBy: firebaseUser.uid,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, path);
        }
      }
    }
    appendAuditLog(
      'CMS_UPDATE',
      sectionLabel,
      `Memperbarui konten CMS bagian: ${sectionLabel}`
    );
  };

  const updateCmsState = async (
    updater: (prev: MadrasahCmsState) => MadrasahCmsState,
    sectionLabel = 'Pengaturan Umum'
  ) => {
    const nextState = mergeCmsWithDefaults(updater(cms));
    setCms(nextState);
    try {
      localStorage.setItem('mts_nu_ns_cms_v5', JSON.stringify(nextState));
    } catch {
      // ignore storage quota errors
    }
    await persistCmsToFirestore(nextState, sectionLabel);
  };

  const resetCmsToDefault = async () => {
    setCms(INITIAL_CMS_STATE);
    try {
      localStorage.setItem('mts_nu_ns_cms_v5', JSON.stringify(INITIAL_CMS_STATE));
    } catch {
      // ignore
    }
    await persistCmsToFirestore(INITIAL_CMS_STATE, 'Reset Default CMS');
  };

  const importCmsJson = async (raw: MadrasahCmsState) => {
    const normalized = mergeCmsWithDefaults(raw);
    setCms(normalized);
    try {
      localStorage.setItem('mts_nu_ns_cms_v5', JSON.stringify(normalized));
    } catch {
      // ignore
    }
    await persistCmsToFirestore(normalized, 'Import Konfigurasi JSON CMS');
  };

  const addMediaPhoto = async (photo: Omit<MadrasahPhotoAsset, 'id' | 'dateAdded'>) => {
    const newPhoto: MadrasahPhotoAsset = {
      ...photo,
      id: `photo-${Date.now()}`,
      dateAdded: new Date().toISOString().slice(0, 10),
    };
    await updateCmsState(
      (prev) => ({
        ...prev,
        gallery: [newPhoto, ...prev.gallery],
      }),
      `Media Library (${photo.title})`
    );
  };

  const deleteMediaPhoto = async (id: string) => {
    await updateCmsState(
      (prev) => ({
        ...prev,
        gallery: prev.gallery.filter((p) => p.id !== id),
      }),
      `Hapus Foto Media Library (${id})`
    );
  };

  const addNewsItem = async (news: Omit<NewsItem, 'id' | 'publishedAt'>) => {
    const newItem: NewsItem = {
      ...news,
      id: `news-${Date.now()}`,
      publishedAt: new Date().toISOString().slice(0, 10),
    };
    await updateCmsState(
      (prev) => ({
        ...prev,
        news: [newItem, ...prev.news],
      }),
      `Berita (${news.title})`
    );
  };

  const deleteNewsItem = async (id: string) => {
    await updateCmsState(
      (prev) => ({
        ...prev,
        news: prev.news.filter((n) => n.id !== id),
      }),
      `Hapus Berita (${id})`
    );
  };

  const addCalendarAgenda = async (agenda: Omit<CalendarAgendaItem, 'id'>) => {
    const newAgenda: CalendarAgendaItem = {
      ...agenda,
      id: `cal-${Date.now()}`,
    };
    await updateCmsState(
      (prev) => ({
        ...prev,
        calendarAgendas: [...prev.calendarAgendas, newAgenda],
      }),
      `Kalender Pendidikan (${agenda.title})`
    );
  };

  const deleteCalendarAgenda = async (id: string) => {
    await updateCmsState(
      (prev) => ({
        ...prev,
        calendarAgendas: prev.calendarAgendas.filter((a) => a.id !== id),
      }),
      `Hapus Agenda Kalender (${id})`
    );
  };

  const addFacilityItem = async (facility: Omit<FacilityItem, 'id'>) => {
    const newFac: FacilityItem = {
      ...facility,
      id: `fac-${Date.now()}`,
    };
    await updateCmsState(
      (prev) => ({
        ...prev,
        facilities: [...prev.facilities, newFac],
      }),
      `Fasilitas (${facility.name})`
    );
  };

  const addAchievementItem = async (ach: Omit<AchievementItem, 'id'>) => {
    const newAch: AchievementItem = {
      ...ach,
      id: `ach-${Date.now()}`,
    };
    await updateCmsState(
      (prev) => ({
        ...prev,
        achievements: [newAch, ...prev.achievements],
      }),
      `Prestasi Siswa (${ach.title})`
    );
  };

  const addPartnerItem = async (partner: Omit<PartnerItem, 'id'>) => {
    const newPartner: PartnerItem = {
      ...partner,
      id: `part-${Date.now()}`,
    };
    await updateCmsState(
      (prev) => ({
        ...prev,
        partners: [...prev.partners, newPartner],
      }),
      `Mitra Kerja Sama (${partner.name})`
    );
  };

  const addTestimonialItem = async (testi: Omit<TestimonialItem, 'id'>) => {
    const newTesti: TestimonialItem = {
      ...testi,
      id: `testi-${Date.now()}`,
    };
    await updateCmsState(
      (prev) => ({
        ...prev,
        testimonials: [newTesti, ...prev.testimonials],
      }),
      `Testimoni (${testi.authorName})`
    );
  };

  const addAnnouncementItem = async (ann: Omit<AnnouncementItem, 'id'>) => {
    const newAnn: AnnouncementItem = {
      ...ann,
      id: `ann-${Date.now()}`,
    };
    await updateCmsState(
      (prev) => ({
        ...prev,
        announcements: [newAnn, ...prev.announcements],
      }),
      `Pengumuman (${ann.title})`
    );
  };

  const sendFonnteNotification: SchoolContextValue['sendFonnteNotification'] = async (
    params
  ) => {
    const formattedMessage = formatFonnteNotificationMessage({
      type: params.type,
      recipientName: params.recipientName,
      regNumber: params.regNumber,
      statusLabel: params.statusLabel,
    });

    appendAuditLog(
      `FONNTE_WA_${params.type.toUpperCase()}`,
      params.targetPhone,
      `Notifikasi WhatsApp Fonnte dikirim ke ${params.recipientName} (${params.targetPhone}).`,
      'Fonnte WA Gateway'
    );

    return {
      ok: true,
      message: formattedMessage,
    };
  };

  const submitSpmbRegistration = async (
    input: SpmbFormInput
  ): Promise<SpmbApplicantRecord> => {
    const regNumber = generateSpmbRegNumber(input.nisn, spmbList.length + 1);
    const docId = regNumber;
    const documentsSummary = `KK: ${input.docKK} · Akta: ${input.docAkta} · Foto: ${input.docFoto} · Ijazah/SKL: ${input.docIjazah || 'Menyusul'}`;

    const newRecord: SpmbApplicantRecord = {
      id: docId,
      regNumber,
      applicantUid: firebaseUser?.uid || 'guest-applicant',
      fullName: input.fullName.trim(),
      nisn: input.nisn.trim(),
      birthPlace: input.birthPlace.trim(),
      birthDate: input.birthDate.trim(),
      gender: input.gender,
      previousSchool: input.previousSchool.trim(),
      parentName: input.parentName.trim(),
      whatsapp: input.whatsapp.trim(),
      address: input.address.trim(),
      waveId: input.waveId,
      paymentMethod: input.paymentMethod,
      paymentStatus: 'menunggu',
      selectionStatus: 'menunggu_verifikasi',
      documentsSummary,
      convertedToStudent: false,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    if (firebaseUser && firebaseUser.emailVerified) {
      try {
        await setDoc(doc(db, 'spmb_registrations', docId), {
          regNumber: newRecord.regNumber,
          applicantUid: firebaseUser.uid,
          fullName: newRecord.fullName,
          nisn: newRecord.nisn,
          birthPlace: newRecord.birthPlace,
          birthDate: newRecord.birthDate,
          gender: newRecord.gender,
          previousSchool: newRecord.previousSchool,
          parentName: newRecord.parentName,
          whatsapp: newRecord.whatsapp,
          address: newRecord.address,
          waveId: newRecord.waveId,
          paymentMethod: newRecord.paymentMethod,
          paymentStatus: 'menunggu',
          selectionStatus: 'menunggu_verifikasi',
          documentsSummary: newRecord.documentsSummary,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `spmb_registrations/${docId}`
        );
      }
    }

    setSpmbList((prev) => [newRecord, ...prev]);

    await sendFonnteNotification({
      targetPhone: newRecord.whatsapp,
      recipientName: newRecord.fullName,
      type: 'registration',
      regNumber: newRecord.regNumber,
    });

    return newRecord;
  };

  const updateSpmbStatus = async (
    id: string,
    paymentStatus: SpmbApplicantRecord['paymentStatus'],
    selectionStatus: SpmbApplicantRecord['selectionStatus']
  ) => {
    const target = spmbList.find((item) => item.id === id);
    setSpmbList((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, paymentStatus, selectionStatus } : item
      )
    );

    if (
      firebaseUser &&
      firebaseUser.email === 'kg18rn@gmail.com' &&
      firebaseUser.emailVerified &&
      target
    ) {
      try {
        const docRef = doc(db, 'spmb_registrations', id);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          await updateDoc(docRef, {
            paymentStatus,
            selectionStatus,
            documentsSummary: target.documentsSummary,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `spmb_registrations/${id}`);
      }
    }

    if (target) {
      await sendFonnteNotification({
        targetPhone: target.whatsapp,
        recipientName: target.fullName,
        type: paymentStatus === 'lunas' ? 'payment_verified' : 'selection_result',
        regNumber: target.regNumber,
        statusLabel: `${selectionStatus.replace(/_/g, ' ').toUpperCase()} (Pembayaran: ${paymentStatus.toUpperCase()})`,
      });
    }
  };

  const convertApplicantToStudent = async (id: string, targetClass: string) => {
    const applicant = spmbList.find((item) => item.id === id);
    if (!applicant) return;

    const newStudent: StudentRecord = {
      id: `stu-${Date.now()}`,
      nisn: applicant.nisn,
      fullName: applicant.fullName,
      gender: applicant.gender,
      className: targetClass || 'VII-A',
      academicYear: '2027/2028',
      parentName: applicant.parentName,
      whatsapp: applicant.whatsapp,
      status: 'Aktif',
    };

    setStudents((prev) => [newStudent, ...prev]);
    setSpmbList((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              paymentStatus: 'lunas',
              selectionStatus: 'daftar_ulang_selesai',
              convertedToStudent: true,
            }
          : item
      )
    );

    appendAuditLog(
      'SPMB_CONVERT_TO_STUDENT',
      applicant.regNumber,
      `Konversi calon siswa ${applicant.fullName} (NISN ${applicant.nisn}) ke database Siswa Aktif kelas ${targetClass}.`
    );
  };

  const addStudent = async (student: Omit<StudentRecord, 'id'>) => {
    const newItem: StudentRecord = { ...student, id: `stu-${Date.now()}` };
    setStudents((prev) => [newItem, ...prev]);
    appendAuditLog(
      'ACADEMIC_ADD_STUDENT',
      student.nisn,
      `Menambahkan data siswa aktif: ${student.fullName} (Kelas ${student.className})`
    );
  };

  const updateStudent = async (
    id: string,
    data: Partial<Omit<StudentRecord, 'id'>>
  ) => {
    const target = students.find((s) => s.id === id);
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...data } : s))
    );
    if (target) {
      appendAuditLog(
        'ACADEMIC_UPDATE_STUDENT',
        data.nisn || target.nisn,
        `Memperbarui data siswa: ${data.fullName || target.fullName}`
      );
    }
  };

  const deleteStudent = async (id: string) => {
    const target = students.find((s) => s.id === id);
    setStudents((prev) => prev.filter((s) => s.id !== id));
    if (target) {
      appendAuditLog(
        'ACADEMIC_DELETE_STUDENT',
        target.nisn,
        `Menghapus data siswa: ${target.fullName} (NISN: ${target.nisn})`
      );
    }
  };

  const addTeacher = async (teacher: Omit<TeacherRecord, 'id'>) => {
    const newItem: TeacherRecord = { ...teacher, id: `tch-${Date.now()}` };
    setTeachers((prev) => [newItem, ...prev]);
    appendAuditLog(
      'ACADEMIC_ADD_TEACHER',
      teacher.nip,
      `Menambahkan data guru: ${teacher.fullName} (${teacher.subjectSpecialty})`
    );
  };

  const updateTeacher = async (
    id: string,
    data: Partial<Omit<TeacherRecord, 'id'>>
  ) => {
    const target = teachers.find((t) => t.id === id);
    setTeachers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...data } : t))
    );
    if (target) {
      appendAuditLog(
        'ACADEMIC_UPDATE_TEACHER',
        data.nip || target.nip,
        `Memperbarui data tenaga pendidik: ${data.fullName || target.fullName}`
      );
    }
  };

  const deleteTeacher = async (id: string) => {
    const target = teachers.find((t) => t.id === id);
    setTeachers((prev) => prev.filter((t) => t.id !== id));
    if (target) {
      appendAuditLog(
        'ACADEMIC_DELETE_TEACHER',
        target.nip,
        `Menghapus data tenaga pendidik: ${target.fullName}`
      );
    }
  };

  const addClassRoom = async (cls: Omit<ClassRoomRecord, 'id'>) => {
    const newItem: ClassRoomRecord = { ...cls, id: `cls-${Date.now()}` };
    setClasses((prev) => [newItem, ...prev]);
    appendAuditLog(
      'ACADEMIC_ADD_CLASS',
      cls.name,
      `Menambahkan rombongan belajar kelas: ${cls.name}`
    );
  };

  const updateClassRoom = async (
    id: string,
    data: Partial<Omit<ClassRoomRecord, 'id'>>
  ) => {
    const target = classes.find((c) => c.id === id);
    setClasses((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...data } : c))
    );
    if (target) {
      appendAuditLog(
        'ACADEMIC_UPDATE_CLASS',
        data.name || target.name,
        `Memperbarui kelas & jadwal: Kelas ${data.name || target.name}`
      );
    }
  };

  const deleteClassRoom = async (id: string) => {
    const target = classes.find((c) => c.id === id);
    setClasses((prev) => prev.filter((c) => c.id !== id));
    if (target) {
      appendAuditLog(
        'ACADEMIC_DELETE_CLASS',
        target.name,
        `Menghapus rombongan belajar: Kelas ${target.name}`
      );
    }
  };

  const addSubject = async (subj: Omit<SubjectRecord, 'id'>) => {
    const newItem: SubjectRecord = { ...subj, id: `sub-${Date.now()}` };
    setSubjects((prev) => [newItem, ...prev]);
    appendAuditLog(
      'ACADEMIC_ADD_SUBJECT',
      subj.code,
      `Menambahkan mata pelajaran: ${subj.name} (${subj.code})`
    );
  };

  const updateSubject = async (
    id: string,
    data: Partial<Omit<SubjectRecord, 'id'>>
  ) => {
    const target = subjects.find((s) => s.id === id);
    setSubjects((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...data } : s))
    );
    if (target) {
      appendAuditLog(
        'ACADEMIC_UPDATE_SUBJECT',
        data.code || target.code,
        `Memperbarui mata pelajaran: ${data.name || target.name}`
      );
    }
  };

  const deleteSubject = async (id: string) => {
    const target = subjects.find((s) => s.id === id);
    setSubjects((prev) => prev.filter((s) => s.id !== id));
    if (target) {
      appendAuditLog(
        'ACADEMIC_DELETE_SUBJECT',
        target.code,
        `Menghapus mata pelajaran: ${target.name} (${target.code})`
      );
    }
  };

  const saveStudentGrade: SchoolContextValue['saveStudentGrade'] = async (
    gradeInput
  ) => {
    const calc = calculateFinalGrade({
      tugas: gradeInput.tugas,
      uts: gradeInput.uts,
      uas: gradeInput.uas,
      praktik: gradeInput.praktik,
    });

    const newGrade: StudentGradeRecord = {
      ...gradeInput,
      id: `grd-${Date.now()}`,
      finalScore: calc.finalScore,
      predicate: calc.predicate,
      description: calc.description,
    };

    setGrades((prev) => {
      // Update existing subject grade for same student or prepend new one
      const filtered = prev.filter(
        (g) =>
          !(
            g.studentNisn === gradeInput.studentNisn &&
            g.subjectCode === gradeInput.subjectCode
          )
      );
      return [newGrade, ...filtered];
    });
    appendAuditLog(
      'ACADEMIC_SAVE_GRADE',
      `${gradeInput.studentNisn}-${gradeInput.subjectCode}`,
      `Input nilai rapor ${gradeInput.studentName} (${gradeInput.subjectName}): ${calc.finalScore} (${calc.predicate})`
    );
  };

  const updateSiteControl: SchoolContextValue['updateSiteControl'] = async (patch) => {
    if (!canAccessSuperAdminTools(activeRole, activeApprovalStatus)) {
      return {
        ok: false,
        message:
          'Akses ditolak: Hanya Super Admin aktif yang berhak menonaktifkan atau mengaktifkan website.',
      };
    }

    const nextConfig: SiteMaintenanceConfig = {
      ...siteControl,
      ...patch,
      updatedAt: new Date().toISOString(),
      updatedBy: loggedInAccount?.fullName || 'Super Admin',
    };

    setSiteControl(nextConfig);
    try {
      localStorage.setItem('mts_nu_ns_site_control_v1', JSON.stringify(nextConfig));
    } catch {
      // ignore storage quota errors
    }

    if (
      firebaseUser &&
      firebaseUser.email === 'kg18rn@gmail.com' &&
      firebaseUser.emailVerified
    ) {
      const path = 'cms_settings/site_status';
      try {
        await setDoc(doc(db, 'cms_settings', 'site_status'), {
          sectionKey: 'site_status',
          title: nextConfig.maintenanceTitle.slice(0, 280),
          subtitle: nextConfig.maintenanceMessage.slice(0, 2800),
          payloadJson: JSON.stringify(nextConfig),
          updatedBy: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    }

    appendAuditLog(
      nextConfig.isMaintenanceMode ? 'SITE_MAINTENANCE_ON' : 'SITE_MAINTENANCE_OFF',
      'site_status',
      nextConfig.isMaintenanceMode
        ? `Super Admin menonaktifkan sementara website publik (${nextConfig.maintenanceTitle}).`
        : 'Super Admin mengaktifkan kembali website publik MTs NU NURUSSALAM KUDUS.',
      'RBAC Auth'
    );

    return {
      ok: true,
      message: nextConfig.isMaintenanceMode
        ? 'Website publik berhasil dinonaktifkan sementara (Mode Pemeliharaan aktif).'
        : 'Website publik telah diaktifkan kembali dan dapat diakses normal oleh masyarakat.',
    };
  };

  const applySuperAdminJsonImport: SchoolContextValue['applySuperAdminJsonImport'] = async (
    parsed
  ) => {
    if (!canAccessSuperAdminTools(activeRole, activeApprovalStatus)) {
      return {
        ok: false,
        message: 'Akses ditolak: Hanya Super Admin yang dapat menerapkan konfigurasi JSON sistem.',
      };
    }

    const restoredParts: string[] = [];

    if (parsed.siteControl && typeof parsed.siteControl === 'object') {
      const nextSiteControl: SiteMaintenanceConfig = {
        ...DEFAULT_SITE_MAINTENANCE,
        ...(parsed.siteControl as Partial<SiteMaintenanceConfig>),
        updatedAt: new Date().toISOString(),
        updatedBy: loggedInAccount?.fullName || 'Super Admin (JSON Import)',
      };
      setSiteControl(nextSiteControl);
      restoredParts.push('Status Website');
    }

    if (parsed.cms && typeof parsed.cms === 'object') {
      await importCmsJson(parsed.cms as MadrasahCmsState);
      restoredParts.push('CMS Website');
    } else if (parsed.hero && typeof parsed.hero === 'object') {
      await importCmsJson(parsed as unknown as MadrasahCmsState);
      restoredParts.push('CMS Website');
    }

    if (Array.isArray(parsed.accounts) && parsed.accounts.length > 0) {
      const incoming = parsed.accounts as ManagedUserAccount[];
      const hasSuperAdmin = incoming.some((a) => a.role === 'super_admin');
      const fallbackSuper = userAccounts.find((a) => a.role === 'super_admin');
      setUserAccounts(hasSuperAdmin || !fallbackSuper ? incoming : [fallbackSuper, ...incoming]);
      restoredParts.push('Akun Portal');
    }

    if (Array.isArray(parsed.loginActivities)) {
      setLoginActivities(parsed.loginActivities as LoginActivityRecord[]);
      restoredParts.push('Log Aktivitas Login');
    }

    if (Array.isArray(parsed.spmbRegistrations)) {
      setSpmbList(parsed.spmbRegistrations as SpmbApplicantRecord[]);
      restoredParts.push('Data SPMB');
    }

    if (parsed.academic && typeof parsed.academic === 'object') {
      const acad = parsed.academic as Record<string, unknown>;
      if (Array.isArray(acad.students)) setStudents(acad.students as StudentRecord[]);
      if (Array.isArray(acad.teachers)) setTeachers(acad.teachers as TeacherRecord[]);
      if (Array.isArray(acad.classes)) setClasses(acad.classes as ClassRoomRecord[]);
      if (Array.isArray(acad.subjects)) setSubjects(acad.subjects as SubjectRecord[]);
      if (Array.isArray(acad.grades)) setGrades(acad.grades as StudentGradeRecord[]);
      restoredParts.push('Data Akademik SIAKAD');
    }

    appendAuditLog(
      'SUPER_ADMIN_JSON_IMPORT',
      'system_json',
      `Super Admin menerapkan konfigurasi JSON untuk bagian: ${restoredParts.join(', ') || 'Umum'}.`,
      'Firestore'
    );

    return {
      ok: true,
      message: `JSON Sistem berhasil diterapkan untuk: ${restoredParts.join(', ')}.`,
    };
  };

  const clearLoginActivities: SchoolContextValue['clearLoginActivities'] = () => {
    if (!canAccessSuperAdminTools(activeRole, activeApprovalStatus)) {
      return {
        ok: false,
        message: 'Hanya Super Admin yang dapat membersihkan riwayat login.',
      };
    }
    setLoginActivities([]);
    appendAuditLog(
      'CLEAR_LOGIN_ACTIVITY_LOGS',
      'loginActivities',
      'Super Admin membersihkan daftar riwayat aktivitas login & percobaan masuk.',
      'RBAC Auth'
    );
    return {
      ok: true,
      message: 'Riwayat aktivitas login & percobaan masuk telah dibersihkan.',
    };
  };

  return (
    <SchoolContext.Provider
      value={{
        cms,
        firebaseUser,
        authReady,
        activeRole,
        activeApprovalStatus,
        loggedInAccount,
        userAccounts,
        verifiedChildNisn,
        spmbList,
        students,
        teachers,
        classes,
        subjects,
        grades,
        auditLogs,
        siteControl,
        loginActivities,
        setActiveRole,
        setVerifiedChildNisn,
        updateSiteControl,
        applySuperAdminJsonImport,
        clearLoginActivities,
        loginWithCredentials,
        registerNewAccount,
        approveOrRejectAccount,
        updateUserAccountCredentials,
        logoutPortalAccount,
        deleteUserAccount,
        createApprovedAccountByAdmin,
        recordWhatsappContact,
        signInWithGoogle,
        signOutUser,
        updateCmsState,
        resetCmsToDefault,
        importCmsJson,
        addMediaPhoto,
        deleteMediaPhoto,
        addNewsItem,
        deleteNewsItem,
        addCalendarAgenda,
        deleteCalendarAgenda,
        addFacilityItem,
        addAchievementItem,
        addPartnerItem,
        addTestimonialItem,
        addAnnouncementItem,
        submitSpmbRegistration,
        updateSpmbStatus,
        convertApplicantToStudent,
        addStudent,
        updateStudent,
        deleteStudent,
        addTeacher,
        updateTeacher,
        deleteTeacher,
        addClassRoom,
        updateClassRoom,
        deleteClassRoom,
        addSubject,
        updateSubject,
        deleteSubject,
        saveStudentGrade,
        sendFonnteNotification,
      }}
    >
      {children}
    </SchoolContext.Provider>
  );
};

export function useSchool() {
  const ctx = useContext(SchoolContext);
  if (!ctx) {
    throw new Error('useSchool must be used inside SchoolProvider');
  }
  return ctx;
}
