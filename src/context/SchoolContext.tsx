import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  QueryConstraint,
  QueryDocumentSnapshot,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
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
  buildCompactStorageJson,
  calculateFinalGrade,
  canAccessSuperAdminTools,
  canManageAccountAndPassword,
  chunkArray,
  DEFAULT_SITE_MAINTENANCE,
  filterOutSyntheticDummySpmb,
  formatFonnteNotificationMessage,
  generateSpmbRegNumber,
  isSyntheticDummySpmbRecord,
  LoginActivityRecord,
  LoginAttemptStatus,
  mergeRemoteAndLocalById,
  mergeRemoteAndLocalSpmb,
  NewAccountRegistrationInput,
  ParsedBulkAccountRow,
  safeJsonParse,
  sanitizePhoneForDb,
  SiteMaintenanceConfig,
  SpmbFormInput,
  stripDangerousKeys,
  toJakartaIsoDate,
  UserRole,
  validateAccountRegistration,
} from '../utils/schoolLogic';

const SPMB_STAFF_SCOPE = 'mts_ns_spmb_staff_2027';
const PORTAL_STAFF_SCOPE = 'mts_ns_portal_staff_2027';
const ACADEMIC_SYNC_SCOPE = 'mts_ns_academic_2027';
const LOGIN_MONITOR_SCOPE = 'mts_ns_login_monitor_2027';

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
  isCloudSyncing: boolean;
  detectedCloudDummySpmbCount: number;
  setActiveRole: (role: UserRole) => void;
  setVerifiedChildNisn: (nisn: string) => void;
  updateSiteControl: (
    patch: Partial<SiteMaintenanceConfig>
  ) => Promise<{ ok: boolean; message: string }>;
  applySuperAdminJsonImport: (
    parsed: Record<string, unknown>
  ) => Promise<{ ok: boolean; message: string }>;
  bulkImportAccounts: (rows: ParsedBulkAccountRow[]) => Promise<{
    ok: boolean;
    importedCount: number;
    skippedCount: number;
    message: string;
  }>;
  syncAllLocalRecordsToFirebase: () => Promise<{
    ok: boolean;
    syncedAccounts: number;
    syncedSpmb: number;
    message: string;
  }>;
  refreshCloudCollectionData: () => Promise<void>;
  cleanupAllDummyData: () => Promise<{
    ok: boolean;
    deletedCloudSpmb: number;
    message: string;
  }>;
  resetAllOperationalData: () => Promise<{
    ok: boolean;
    message: string;
  }>;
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
  searchPublicSpmbStatus: (queryText: string) => Promise<SpmbApplicantRecord | null>;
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

const INITIAL_STUDENTS: StudentRecord[] = [];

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
    notes: 'Akses penuh seluruh modul, kontrol web, manajemen akun/password, dan Fonnte Gateway',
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
    notes: 'Mengelola seluruh akun, persetujuan akun baru, CMS, SPMB, dan SIAKAD',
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
];

const INITIAL_TEACHERS: TeacherRecord[] = [];

const INITIAL_CLASSES: ClassRoomRecord[] = [];

const INITIAL_SUBJECTS: SubjectRecord[] = [];

const INITIAL_GRADES: StudentGradeRecord[] = [];

const INITIAL_SPMB: SpmbApplicantRecord[] = [];

export const SchoolProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // One-time browser storage purge of legacy dummy seed/test IDs so fresh production deploys start clean
  useState(() => {
    try {
      if (localStorage.getItem('mts_nu_ns_clean_prod_v1') !== '1') {
        const legacyAccountIds = new Set([
          'acc-guru-1',
          'acc-guru-2',
          'acc-siswa-1',
          'acc-siswa-2',
          'acc-wali-1',
          'acc-wali-2',
          'acc-pending-wali-3',
          'acc-pending-guru-3',
        ]);
        const legacyStudentIds = new Set(['stu-1', 'stu-2', 'stu-3', 'stu-4', 'stu-5']);
        const legacyTeacherIds = new Set(['tch-1', 'tch-2']);
        const legacyClassIds = new Set(['cls-7a']);
        const legacySubjectIds = new Set(['sub-qh', 'sub-fq', 'sub-tik', 'sub-mtk']);

        const cleanArr = <T extends { id?: string }>(key: string, pred: (item: T) => boolean) => {
          const raw = localStorage.getItem(key);
          if (!raw) return;
          const parsed = safeJsonParse<unknown>(raw, null);
          if (Array.isArray(parsed)) {
            localStorage.setItem(key, JSON.stringify((parsed as T[]).filter(pred)));
          }
        };

        cleanArr<ManagedUserAccount>('mts_nu_ns_accounts_v4', (a) => !legacyAccountIds.has(a.id));
        cleanArr<SpmbApplicantRecord>('mts_nu_ns_spmb_v4', (s) => !isSyntheticDummySpmbRecord(s));
        cleanArr<StudentRecord>('mts_nu_ns_students_v4', (s) => !legacyStudentIds.has(s.id));
        cleanArr<TeacherRecord>('mts_nu_ns_teachers_v4', (t) => !legacyTeacherIds.has(t.id));
        cleanArr<ClassRoomRecord>('mts_nu_ns_classes_v3', (c) => !legacyClassIds.has(c.id));
        cleanArr<SubjectRecord>('mts_nu_ns_subjects_v3', (s) => !legacySubjectIds.has(s.id));
        cleanArr<StudentGradeRecord>(
          'mts_nu_ns_grades_v3',
          (g) => !/^grd-(10[1-4]|20[1-4]|30[1-4]|40[1-4]|50[1-4])$/.test(g.id || '')
        );
        localStorage.removeItem('mts_nu_ns_login_logs_v1');
        localStorage.setItem('mts_nu_ns_clean_prod_v1', '1');
      }
    } catch {
      // ignore storage errors
    }
    return true;
  });

  const [cms, setCms] = useState<MadrasahCmsState>(() => {
    try {
      const cached = localStorage.getItem('mts_nu_ns_cms_v5');
      if (cached) {
        const parsed = safeJsonParse<Partial<MadrasahCmsState> | null>(cached, null);
        if (parsed && typeof parsed === 'object') {
          return mergeCmsWithDefaults(parsed);
        }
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
        const parsed = safeJsonParse<ManagedUserAccount[] | null>(cached, null);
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
        return safeJsonParse<ManagedUserAccount | null>(cachedAcc, null);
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
        const parsed = safeJsonParse<Partial<ManagedUserAccount> | null>(cachedAcc, null);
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
          const parsed = safeJsonParse<Partial<ManagedUserAccount> | null>(cachedAcc, null);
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
        const parsed = safeJsonParse<Partial<ManagedUserAccount> | null>(cachedAcc, null);
        if (parsed?.linkedNisn) return parsed.linkedNisn;
      }
    } catch {
      // ignore
    }
    return '';
  });

  const [spmbList, setSpmbList] = useState<SpmbApplicantRecord[]>(() => {
    try {
      const cached = localStorage.getItem('mts_nu_ns_spmb_v4');
      if (cached) {
        const parsed = safeJsonParse<SpmbApplicantRecord[] | null>(cached, null);
        if (Array.isArray(parsed)) return filterOutSyntheticDummySpmb(parsed);
      }
    } catch {
      // ignore
    }
    return INITIAL_SPMB;
  });

  const [students, setStudents] = useState<StudentRecord[]>(() => {
    try {
      const cached = localStorage.getItem('mts_nu_ns_students_v4');
      if (cached) {
        const parsed = safeJsonParse<StudentRecord[] | null>(cached, null);
        if (Array.isArray(parsed)) return parsed;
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
        const parsed = safeJsonParse<TeacherRecord[] | null>(cached, null);
        if (Array.isArray(parsed)) return parsed;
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
        const parsed = safeJsonParse<ClassRoomRecord[] | null>(cached, null);
        if (Array.isArray(parsed)) return parsed;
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
        const parsed = safeJsonParse<SubjectRecord[] | null>(cached, null);
        if (Array.isArray(parsed)) return parsed;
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
        const parsed = safeJsonParse<StudentGradeRecord[] | null>(cached, null);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_GRADES;
  });
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [siteControl, setSiteControl] = useState<SiteMaintenanceConfig>(() => {
    try {
      const cached = localStorage.getItem('mts_nu_ns_site_control_v1');
      if (cached) {
        const parsed = safeJsonParse<Partial<SiteMaintenanceConfig> | null>(cached, null);
        if (parsed && typeof parsed === 'object') {
          return { ...DEFAULT_SITE_MAINTENANCE, ...parsed };
        }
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
        const parsed = safeJsonParse<LoginActivityRecord[] | null>(cached, null);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [detectedCloudDummySpmbCount, setDetectedCloudDummySpmbCount] = useState(0);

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
      localStorage.setItem(
        'mts_nu_ns_accounts_v4',
        buildCompactStorageJson(userAccounts, 300, 700000)
      );
    } catch {
      // ignore
    }
  }, [userAccounts]);

  useEffect(() => {
    try {
      if (loggedInAccount) {
        const sanitizedSession = { ...loggedInAccount, password: '' };
        sessionStorage.setItem('mts_nu_ns_session_v4', JSON.stringify(sanitizedSession));
      } else {
        sessionStorage.removeItem('mts_nu_ns_session_v4');
      }
    } catch {
      // ignore
    }
  }, [loggedInAccount]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'mts_nu_ns_spmb_v4',
        buildCompactStorageJson(spmbList, 250, 700000)
      );
    } catch {
      // ignore
    }
  }, [spmbList]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'mts_nu_ns_students_v4',
        buildCompactStorageJson(students, 350, 600000)
      );
    } catch {
      // ignore
    }
  }, [students]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'mts_nu_ns_teachers_v4',
        buildCompactStorageJson(teachers, 200, 400000)
      );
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
      localStorage.setItem(
        'mts_nu_ns_grades_v3',
        buildCompactStorageJson(grades, 500, 600000)
      );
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
        buildCompactStorageJson(loginActivities, 200, 300000)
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
        if (user.email === 'kg18rn@gmail.com' && user.emailVerified) {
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

  const didBackfillSpmbRef = useRef(false);
  const removedPortalAccountIdsRef = useRef<Set<string>>(new Set());
  const removedAcademicIdsRef = useRef<Set<string>>(new Set());
  const removedSpmbIdsRef = useRef<Set<string>>(new Set());
  const didAutoCleanCloudDummyRef = useRef(false);

  const isBootstrappedGoogleAdmin = Boolean(
    firebaseUser && firebaseUser.email === 'kg18rn@gmail.com' && firebaseUser.emailVerified
  );
  const isApprovedPortalSpmbStaff = Boolean(
    loggedInAccount &&
      loggedInAccount.approvalStatus === 'approved' &&
      (loggedInAccount.role === 'super_admin' ||
        loggedInAccount.role === 'admin_madrasah' ||
        loggedInAccount.role === 'panitia_spmb')
  );
  const isApprovedPortalAdmin = Boolean(
    loggedInAccount &&
      loggedInAccount.approvalStatus === 'approved' &&
      (loggedInAccount.role === 'super_admin' || loggedInAccount.role === 'admin_madrasah')
  );
  const isApprovedPortalSuperAdmin = Boolean(
    isBootstrappedGoogleAdmin ||
      (loggedInAccount &&
        loggedInAccount.approvalStatus === 'approved' &&
        loggedInAccount.role === 'super_admin')
  );
  const isApprovedPortalAcademicUser = Boolean(
    isBootstrappedGoogleAdmin ||
      (loggedInAccount && loggedInAccount.approvalStatus === 'approved')
  );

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
            const parsed = safeJsonParse<Partial<MadrasahCmsState> | null>(
              data.payloadJson,
              null
            );
            if (parsed && typeof parsed === 'object') {
              setCms((prev) => mergeCmsWithDefaults({ ...prev, ...parsed }));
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
            const parsed = safeJsonParse<Partial<SiteMaintenanceConfig> | null>(
              data.payloadJson,
              null
            );
            if (parsed && typeof parsed === 'object') {
              setSiteControl((prev) => ({ ...prev, ...parsed }));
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

  // One-time backfill of any pre-existing non-seed local SPMB registrations (e.g. from HP browser) to Firestore
  useEffect(() => {
    if (!authReady || didBackfillSpmbRef.current) return;
    didBackfillSpmbRef.current = true;

    const pendingLocals = spmbList.filter(
      (item) =>
        item &&
        item.id !== 'spmb-seed-001' &&
        /^[A-Z0-9\-]{5,40}$/.test(item.regNumber || '') &&
        /^[0-9]{5,20}$/.test((item.nisn || '').trim())
    );
    if (pendingLocals.length === 0 || pendingLocals.length > 25) return;

    void (async () => {
      for (const item of pendingLocals) {
        try {
          const pubRef = doc(db, 'spmb_public_status', item.regNumber);
          const pubSnap = await getDoc(pubRef);
          if (pubSnap.exists()) continue;

          const cleanWhatsapp = sanitizePhoneForDb(item.whatsapp, 24);
          const safeWhatsapp = cleanWhatsapp.length >= 8 ? cleanWhatsapp : '082326110578';
          const applicantUid =
            firebaseUser && firebaseUser.emailVerified ? firebaseUser.uid : 'guest-applicant';
          const regRef = doc(db, 'spmb_registrations', item.regNumber);

          await setDoc(regRef, {
            regNumber: item.regNumber.slice(0, 40),
            applicantUid,
            fullName: (item.fullName || 'Calon Siswa').trim().slice(0, 150),
            nisn: item.nisn.trim().slice(0, 20),
            birthPlace: (item.birthPlace || 'Kudus').trim().slice(0, 100),
            birthDate: (item.birthDate || '2014-01-01').trim().slice(0, 20),
            gender: item.gender === 'P' ? 'P' : 'L',
            previousSchool: (item.previousSchool || 'SD/MI').trim().slice(0, 150),
            parentName: (item.parentName || 'Orang Tua/Wali').trim().slice(0, 150),
            whatsapp: safeWhatsapp,
            address: (item.address || 'Kec. Gebog, Kudus').trim().slice(0, 500),
            waveId: (item.waveId || 'gelombang-1').trim().slice(0, 64),
            paymentMethod:
              item.paymentMethod === 'transfer' || item.paymentMethod === 'tunai'
                ? item.paymentMethod
                : 'qris',
            paymentStatus: 'menunggu',
            selectionStatus: 'menunggu_verifikasi',
            documentsSummary: (item.documentsSummary || 'Berkas terlampir').slice(0, 1000),
            convertedToStudent: false,
            staffScope: SPMB_STAFF_SCOPE,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          await setDoc(pubRef, {
            regNumber: item.regNumber.slice(0, 40),
            nisn: item.nisn.trim().slice(0, 20),
            fullName: (item.fullName || 'Calon Siswa').trim().slice(0, 150),
            waveId: (item.waveId || 'gelombang-1').trim().slice(0, 64),
            paymentMethod:
              item.paymentMethod === 'transfer' || item.paymentMethod === 'tunai'
                ? item.paymentMethod
                : 'qris',
            paymentStatus: 'menunggu',
            selectionStatus: 'menunggu_verifikasi',
            convertedToStudent: false,
            createdDate: (item.createdAt || toJakartaIsoDate()).slice(0, 20),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Backfill SPMB notice:', item.regNumber, err);
        }
      }
    })();
  }, [authReady, firebaseUser, spmbList]);

  // Paginated Firestore loader supporting >1,000 accounts and >500 SPMB registrants cleanly
  const fetchPaginatedFirestoreDocs = async (
    collectionName: string,
    constraints: QueryConstraint[],
    maxDocs = 5000
  ): Promise<QueryDocumentSnapshot[]> => {
    const collected: QueryDocumentSnapshot[] = [];
    let cursor: QueryDocumentSnapshot | null = null;
    const pageSize = 500;

    while (collected.length < maxDocs) {
      const qParts: QueryConstraint[] = [
        ...constraints,
        orderBy(documentId()),
        ...(cursor ? [startAfter(cursor)] : []),
        limit(pageSize),
      ];
      const snap = await getDocs(query(collection(db, collectionName), ...qParts));
      if (snap.empty) break;
      collected.push(...snap.docs);
      if (snap.docs.length < pageSize) break;
      cursor = snap.docs[snap.docs.length - 1];
    }
    return collected;
  };

  const mapSpmbDoc = (d: QueryDocumentSnapshot): SpmbApplicantRecord => {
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
      convertedToStudent: Boolean(raw.convertedToStudent),
      createdAt:
        typeof raw.createdAt?.toDate === 'function'
          ? toJakartaIsoDate(raw.createdAt.toDate())
          : toJakartaIsoDate(),
    };
  };

  const mapPortalAccountDoc = (d: QueryDocumentSnapshot): ManagedUserAccount => {
    const raw = d.data();
    return {
      id: raw.id || d.id,
      username: raw.username,
      email: raw.email,
      whatsapp: raw.whatsapp,
      fullName: raw.fullName,
      role: raw.role as UserRole,
      password: raw.password,
      approvalStatus: raw.approvalStatus as AccountApprovalStatus,
      linkedNisn: raw.linkedNisn || undefined,
      approvedBy: raw.approvedBy || undefined,
      notes: raw.notes || undefined,
      createdAt: raw.createdDate || '2026-11-30',
    };
  };

  // Sync SPMB registrations live across devices (>500+ registrants via paginated fallback + 2,500 live stream)
  useEffect(() => {
    if (!authReady) return;
    if (!isBootstrappedGoogleAdmin && !isApprovedPortalSpmbStaff && !firebaseUser?.emailVerified) {
      return;
    }

    const baseConstraints: QueryConstraint[] = isBootstrappedGoogleAdmin
      ? []
      : isApprovedPortalSpmbStaff
      ? [where('staffScope', '==', SPMB_STAFF_SCOPE)]
      : [where('applicantUid', '==', firebaseUser!.uid)];

    const q = query(collection(db, 'spmb_registrations'), ...baseConstraints, limit(2500));

    const applyCleanSnapshot = (allDocs: QueryDocumentSnapshot[]) => {
      const mapped = allDocs.map(mapSpmbDoc);
      const dummyDocs = mapped.filter((item) => isSyntheticDummySpmbRecord(item));
      setDetectedCloudDummySpmbCount(dummyDocs.length);
      const cleanRemote = filterOutSyntheticDummySpmb(mapped);
      const hasRemovals = removedSpmbIdsRef.current.size > 0;
      if (cleanRemote.length > 0 || hasRemovals) {
        setSpmbList((prev) => {
          const filteredPrev = filterOutSyntheticDummySpmb(prev).filter(
            (p) => !removedSpmbIdsRef.current.has(p.regNumber) && !removedSpmbIdsRef.current.has(p.id)
          );
          return mergeRemoteAndLocalSpmb(cleanRemote, filteredPrev);
        });
      }

      // Auto-purge residual test docs from Firestore when Google Super Admin is signed in
      if (
        isBootstrappedGoogleAdmin &&
        dummyDocs.length > 0 &&
        !didAutoCleanCloudDummyRef.current
      ) {
        didAutoCleanCloudDummyRef.current = true;
        void (async () => {
          for (const chunk of chunkArray(dummyDocs, 200)) {
            try {
              const delBatch = writeBatch(db);
              for (const item of chunk) {
                const regKey = item.regNumber || item.id;
                if (!regKey) continue;
                delBatch.delete(doc(db, 'spmb_registrations', regKey));
                delBatch.delete(doc(db, 'spmb_public_status', regKey));
              }
              await delBatch.commit();
            } catch (err) {
              console.warn('Auto-clean dummy SPMB notice:', err);
            }
          }
          setDetectedCloudDummySpmbCount(0);
        })();
      }
    };

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'removed') {
            removedSpmbIdsRef.current.add(change.doc.id);
          } else {
            removedSpmbIdsRef.current.delete(change.doc.id);
          }
        });
        applyCleanSnapshot(snapshot.docs);
        if (snapshot.docs.length >= 2500) {
          void fetchPaginatedFirestoreDocs('spmb_registrations', baseConstraints, 5000).then(
            (allDocs) => {
              if (allDocs.length > 0) applyCleanSnapshot(allDocs);
            }
          );
        }
      },
      (error) => {
        console.warn('SPMB snapshot sync notice:', error.message);
      }
    );
    return () => unsub();
  }, [authReady, isBootstrappedGoogleAdmin, isApprovedPortalSpmbStaff, firebaseUser]);

  // Sync portal user accounts & pending approvals across devices (>1,000+ accounts via paginated fetch + live stream)
  useEffect(() => {
    if (!authReady) return;
    const baseConstraints: QueryConstraint[] = [where('portalScope', '==', PORTAL_STAFF_SCOPE)];
    const q = query(collection(db, 'portal_accounts'), ...baseConstraints, limit(2500));

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'removed') {
            removedPortalAccountIdsRef.current.add(change.doc.id);
          } else {
            removedPortalAccountIdsRef.current.delete(change.doc.id);
          }
        });
        const remoteAccounts = snapshot.docs.map(mapPortalAccountDoc);
        if (remoteAccounts.length > 0 || removedPortalAccountIdsRef.current.size > 0) {
          setUserAccounts((prev) =>
            mergeRemoteAndLocalById(remoteAccounts, prev, removedPortalAccountIdsRef.current)
          );
        }
        if (snapshot.docs.length >= 2500) {
          void fetchPaginatedFirestoreDocs('portal_accounts', baseConstraints, 5000).then(
            (allDocs) => {
              const allAccs = allDocs.map(mapPortalAccountDoc);
              if (allAccs.length > 0) {
                setUserAccounts((prev) =>
                  mergeRemoteAndLocalById(allAccs, prev, removedPortalAccountIdsRef.current)
                );
              }
            }
          );
        }
      },
      (err) => {
        console.warn('Portal accounts snapshot notice:', err.message);
      }
    );
    return () => unsub();
  }, [authReady]);

  // Sync SIAKAD academic records across devices (>1,000+ students & grades via paginated fetch + live stream)
  useEffect(() => {
    if (!authReady || !isApprovedPortalAcademicUser) return;
    const baseConstraints: QueryConstraint[] = [where('academicScope', '==', ACADEMIC_SYNC_SCOPE)];
    const q = query(collection(db, 'academic_records'), ...baseConstraints, limit(2500));

    const applyAcademicDocs = (docs: QueryDocumentSnapshot[]) => {
      const remoteStudents: StudentRecord[] = [];
      const remoteTeachers: TeacherRecord[] = [];
      const remoteClasses: ClassRoomRecord[] = [];
      const remoteSubjects: SubjectRecord[] = [];
      const remoteGrades: StudentGradeRecord[] = [];

      docs.forEach((d) => {
        const raw = d.data();
        const parsed = safeJsonParse<Record<string, unknown>>(raw.detailsJson, {});
        if (parsed && typeof parsed === 'object') {
          if (raw.recordType === 'student') remoteStudents.push({ ...(parsed as unknown as StudentRecord), id: d.id });
          else if (raw.recordType === 'teacher') remoteTeachers.push({ ...(parsed as unknown as TeacherRecord), id: d.id });
          else if (raw.recordType === 'class') remoteClasses.push({ ...(parsed as unknown as ClassRoomRecord), id: d.id });
          else if (raw.recordType === 'subject') remoteSubjects.push({ ...(parsed as unknown as SubjectRecord), id: d.id });
          else if (raw.recordType === 'grade') remoteGrades.push({ ...(parsed as unknown as StudentGradeRecord), id: d.id });
        }
      });

      if (remoteStudents.length > 0 || removedAcademicIdsRef.current.size > 0) {
        setStudents((prev) =>
          mergeRemoteAndLocalById(remoteStudents, prev, removedAcademicIdsRef.current)
        );
      }
      if (remoteTeachers.length > 0 || removedAcademicIdsRef.current.size > 0) {
        setTeachers((prev) =>
          mergeRemoteAndLocalById(remoteTeachers, prev, removedAcademicIdsRef.current)
        );
      }
      if (remoteClasses.length > 0 || removedAcademicIdsRef.current.size > 0) {
        setClasses((prev) =>
          mergeRemoteAndLocalById(remoteClasses, prev, removedAcademicIdsRef.current)
        );
      }
      if (remoteSubjects.length > 0 || removedAcademicIdsRef.current.size > 0) {
        setSubjects((prev) =>
          mergeRemoteAndLocalById(remoteSubjects, prev, removedAcademicIdsRef.current)
        );
      }
      if (remoteGrades.length > 0 || removedAcademicIdsRef.current.size > 0) {
        setGrades((prev) =>
          mergeRemoteAndLocalById(remoteGrades, prev, removedAcademicIdsRef.current)
        );
      }
    };

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'removed') {
            removedAcademicIdsRef.current.add(change.doc.id);
          } else {
            removedAcademicIdsRef.current.delete(change.doc.id);
          }
        });
        applyAcademicDocs(snapshot.docs);
        if (snapshot.docs.length >= 2500) {
          void fetchPaginatedFirestoreDocs('academic_records', baseConstraints, 6000).then(
            applyAcademicDocs
          );
        }
      },
      (err) => {
        console.warn('Academic records snapshot notice:', err.message);
      }
    );
    return () => unsub();
  }, [authReady, isApprovedPortalAcademicUser]);

  // Sync login activity monitoring for Super Admin across devices
  useEffect(() => {
    if (!authReady || !isApprovedPortalSuperAdmin) return;
    const q = query(
      collection(db, 'login_activities'),
      where('monitorScope', '==', LOGIN_MONITOR_SCOPE),
      limit(500)
    );
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const remoteLogs: LoginActivityRecord[] = snapshot.docs.map((d) => {
          const raw = d.data();
          return {
            id: raw.id || d.id,
            identifierUsed: raw.identifierUsed,
            matchedAccountId: raw.matchedAccountId || undefined,
            matchedUsername: raw.matchedUsername || undefined,
            matchedFullName: raw.matchedFullName || undefined,
            role: (raw.role || undefined) as UserRole | undefined,
            status: raw.status as LoginAttemptStatus,
            method: raw.method as LoginActivityRecord['method'],
            reason: raw.reason,
            timestamp: raw.timestampLabel,
            isoTimestamp: raw.isoTimestamp,
            deviceInfo: raw.deviceInfo,
          };
        });
        if (remoteLogs.length > 0) {
          setLoginActivities((prev) =>
            mergeRemoteAndLocalById(remoteLogs, prev)
              .sort((a, b) => (b.isoTimestamp || '').localeCompare(a.isoTimestamp || ''))
              .slice(0, 500)
          );
        }
      },
      (err) => {
        console.warn('Login monitor snapshot notice:', err.message);
      }
    );
    return () => unsub();
  }, [authReady, isApprovedPortalSuperAdmin]);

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
      identifierUsed: (params.identifierUsed || '-').slice(0, 160),
      matchedAccountId: params.matchedAccountId,
      matchedUsername: params.matchedUsername,
      matchedFullName: params.matchedFullName,
      role: params.role,
      status: params.status,
      method: params.method,
      reason: (params.reason || '-').slice(0, 400),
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

    void setDoc(doc(db, 'login_activities', record.id), {
      id: record.id,
      identifierUsed: record.identifierUsed,
      matchedAccountId: (record.matchedAccountId || '').slice(0, 128),
      matchedUsername: (record.matchedUsername || '').slice(0, 128),
      matchedFullName: (record.matchedFullName || '').slice(0, 150),
      role: (record.role || '').slice(0, 32),
      status: record.status,
      method: record.method.slice(0, 48),
      reason: record.reason,
      timestampLabel: record.timestamp.slice(0, 80),
      isoTimestamp: record.isoTimestamp.slice(0, 48),
      deviceInfo: record.deviceInfo.slice(0, 120),
      monitorScope: LOGIN_MONITOR_SCOPE,
      createdAt: serverTimestamp(),
    }).catch((err) => {
      console.warn('Login activity sync notice:', err);
    });
  };

  const syncPortalAccountCreate = async (acc: ManagedUserAccount) => {
    try {
      const safeWa = sanitizePhoneForDb(acc.whatsapp, 32) || '082326110578';
      await setDoc(doc(db, 'portal_accounts', acc.id), {
        id: acc.id,
        username: acc.username.slice(0, 64),
        email: acc.email.slice(0, 254),
        whatsapp: safeWa.length >= 6 ? safeWa : '082326110578',
        fullName: acc.fullName.slice(0, 150),
        role: acc.role,
        password: acc.password.slice(0, 128),
        approvalStatus: acc.approvalStatus,
        linkedNisn: (acc.linkedNisn || '').slice(0, 32),
        approvedBy: (acc.approvedBy || '').slice(0, 128),
        notes: (acc.notes || '').slice(0, 500),
        createdDate: (acc.createdAt || new Date().toISOString().slice(0, 10)).slice(0, 20),
        portalScope: PORTAL_STAFF_SCOPE,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Portal account create sync notice:', err);
    }
  };

  const syncPortalAccountUpdate = async (acc: ManagedUserAccount) => {
    try {
      const ref = doc(db, 'portal_accounts', acc.id);
      const snap = await getDoc(ref);
      const safeWa = sanitizePhoneForDb(acc.whatsapp, 32) || '082326110578';
      if (snap.exists()) {
        await updateDoc(ref, {
          approvalStatus: acc.approvalStatus,
          approvedBy: (acc.approvedBy || '').slice(0, 128),
          password: acc.password.slice(0, 128),
          role: acc.role,
          linkedNisn: (acc.linkedNisn || '').slice(0, 32),
          fullName: acc.fullName.slice(0, 150),
          whatsapp: safeWa.length >= 6 ? safeWa : '082326110578',
          notes: (acc.notes || '').slice(0, 500),
          updatedAt: serverTimestamp(),
        });
      } else {
        await syncPortalAccountCreate(acc);
      }
    } catch (err) {
      console.warn('Portal account update sync notice:', err);
    }
  };

  const syncAcademicRecordWrite = async (
    recordType: 'student' | 'teacher' | 'class' | 'subject' | 'grade',
    recordId: string,
    code: string,
    title: string,
    academicYear: string,
    payload: unknown
  ) => {
    try {
      const ref = doc(db, 'academic_records', recordId);
      const snap = await getDoc(ref);
      const ownerUid =
        isBootstrappedGoogleAdmin && firebaseUser ? firebaseUser.uid : 'portal-academic-sync';
      const detailsJson = JSON.stringify(payload).slice(0, 8000);
      if (snap.exists()) {
        await updateDoc(ref, {
          ownerUid,
          code: (code || recordId).slice(0, 64),
          title: (title || recordId).slice(0, 200),
          academicYear: (academicYear || '2027/2028').slice(0, 20),
          detailsJson,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          recordType,
          ownerUid,
          code: (code || recordId).slice(0, 64),
          title: (title || recordId).slice(0, 200),
          academicYear: (academicYear || '2027/2028').slice(0, 20),
          detailsJson,
          academicScope: ACADEMIC_SYNC_SCOPE,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      console.warn('Academic record sync notice:', err);
    }
  };

  const syncAcademicRecordDelete = async (recordId: string) => {
    try {
      removedAcademicIdsRef.current.add(recordId);
      const ref = doc(db, 'academic_records', recordId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await deleteDoc(ref);
      }
    } catch (err) {
      console.warn('Academic record delete sync notice:', err);
    }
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
    const publicValidation = validateAccountRegistration(input, { isPublicRegistration: true });
    if (!publicValidation.valid) {
      return {
        ok: false,
        message:
          Object.values(publicValidation.errors)[0] ||
          'Pendaftaran akun baru hanya diizinkan untuk peran Wali Murid, Siswa, atau Guru.',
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
          ? input.linkedNisn || students[0]?.nisn || ''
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

    void syncPortalAccountCreate(newAcc);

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

    const updatedTarget: ManagedUserAccount = {
      ...target,
      approvalStatus: newStatus,
      approvedBy: newStatus === 'approved' ? approverLabel : undefined,
    };

    setUserAccounts((prev) =>
      prev.map((acc) => (acc.id === accountId ? updatedTarget : acc))
    );

    void syncPortalAccountUpdate(updatedTarget);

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

      const updatedAcc: ManagedUserAccount = {
        ...target,
        password: cleanPassword,
        role: params.newRole || target.role,
        linkedNisn:
          params.newLinkedNisn !== undefined
            ? params.newLinkedNisn
            : target.linkedNisn,
        fullName: params.newFullName?.trim() || target.fullName,
        whatsapp: params.newWhatsapp?.trim() || target.whatsapp,
      };

      setUserAccounts((prev) =>
        prev.map((acc) => (acc.id === params.accountId ? updatedAcc : acc))
      );

      void syncPortalAccountUpdate(updatedAcc);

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
    removedPortalAccountIdsRef.current.add(accountId);
    void (async () => {
      try {
        const ref = doc(db, 'portal_accounts', accountId);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await deleteDoc(ref);
        }
      } catch (err) {
        console.warn('Portal account delete sync notice:', err);
      }
    })();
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
    if (
      activeApprovalStatus !== 'approved' ||
      (activeRole !== 'super_admin' && activeRole !== 'admin_madrasah')
    ) {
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
          ? input.linkedNisn || students[0]?.nisn || ''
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
    void syncPortalAccountCreate(newAcc);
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
      if (!cred.user) {
        return {
          ok: false,
          message: 'Otentikasi Google tidak mengembalikan profil pengguna.',
        };
      }

      const email = (cred.user.email || '').trim().toLowerCase();
      const isSuper = email === 'kg18rn@gmail.com' && Boolean(cred.user.emailVerified);

      if (isSuper) {
        const superAcc = userAccounts.find((a) => a.role === 'super_admin') || INITIAL_USER_ACCOUNTS[0];
        setLoggedInAccount(superAcc);
        setActiveRoleState('super_admin');
        setActiveApprovalStatus('approved');
        appendLoginActivity({
          identifierUsed: cred.user.email || cred.user.uid,
          matchedAccountId: superAcc.id,
          matchedUsername: superAcc.username,
          matchedFullName: superAcc.fullName,
          role: 'super_admin',
          status: 'success',
          method: 'Google Auth',
          reason: 'Login Super Admin terverifikasi via Google Authentication.',
        });
        appendAuditLog(
          'AUTH_GOOGLE_LOGIN',
          cred.user.uid,
          `Login Google berhasil sebagai ${cred.user.email} (SUPER_ADMIN).`,
          'RBAC Auth'
        );
        return {
          ok: true,
          message: `Login Google berhasil sebagai ${cred.user.email} (SUPER_ADMIN).`,
        };
      }

      const matchedPortalAcc =
        email && cred.user.emailVerified
          ? userAccounts.find(
              (a) =>
                a.email.trim().toLowerCase() === email &&
                a.approvalStatus === 'approved' &&
                a.role !== 'super_admin'
            )
          : undefined;

      if (matchedPortalAcc) {
        setLoggedInAccount(matchedPortalAcc);
        setActiveRoleState(matchedPortalAcc.role);
        setActiveApprovalStatus(matchedPortalAcc.approvalStatus);
        if (matchedPortalAcc.linkedNisn) {
          setVerifiedChildNisn(matchedPortalAcc.linkedNisn);
        }
        appendLoginActivity({
          identifierUsed: cred.user.email || cred.user.uid,
          matchedAccountId: matchedPortalAcc.id,
          matchedUsername: matchedPortalAcc.username,
          matchedFullName: matchedPortalAcc.fullName,
          role: matchedPortalAcc.role,
          status: 'success',
          method: 'Google Auth',
          reason: 'Login Google cocok dengan akun portal terdaftar & disetujui.',
        });
        appendAuditLog(
          'AUTH_GOOGLE_LOGIN',
          cred.user.uid,
          `Login Google berhasil sebagai ${matchedPortalAcc.username} (${matchedPortalAcc.role}).`,
          'RBAC Auth'
        );
        return {
          ok: true,
          message: `Login Google berhasil sebagai ${matchedPortalAcc.fullName} (${matchedPortalAcc.role.toUpperCase()}).`,
        };
      }

      appendLoginActivity({
        identifierUsed: cred.user.email || cred.user.uid,
        matchedUsername: cred.user.email || undefined,
        matchedFullName: cred.user.displayName || undefined,
        role: 'wali_murid',
        status: 'pending_account',
        method: 'Google Auth',
        reason: 'Email Google belum terdaftar/disetujui di database akun portal madrasah.',
      });
      return {
        ok: false,
        message:
          'Akun Google Anda belum terdaftar atau belum disetujui di Portal Madrasah. Silakan daftar akun atau masuk dengan kredensial resmi.',
      };
    } catch (err) {
      console.warn('Google sign-in popup dismissed or blocked:', err);
      return {
        ok: false,
        message:
          'Popup Google Auth ditutup atau diblokir oleh browser. Silakan masuk menggunakan Username/Email dan Password resmi.',
      };
    }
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
    if (isBootstrappedGoogleAdmin || isApprovedPortalAdmin) {
      const payloadStr = JSON.stringify(nextCms);
      if (payloadStr.length <= 480000) {
        try {
          await setDoc(doc(db, 'cms_settings', 'main_config'), {
            sectionKey: 'main_config',
            title: (nextCms.hero.headline || 'MTs NU NURUSSALAM KUDUS').slice(0, 280),
            subtitle: (nextCms.hero.description || '-').slice(0, 2800),
            payloadJson: payloadStr,
            updatedBy:
              isBootstrappedGoogleAdmin && firebaseUser
                ? firebaseUser.uid
                : 'portal-admin-session',
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          console.warn('CMS Firestore sync notice:', error);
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
    const cleanNisn = input.nisn.trim().replace(/[^0-9]/g, '').slice(0, 20);
    const cleanWhatsapp = sanitizePhoneForDb(input.whatsapp, 24);
    const safeWhatsapp = cleanWhatsapp.length >= 8 ? cleanWhatsapp : '0800000000';

    const baseSeq = Math.max(1, spmbList.length + 1);
    let regNumber = generateSpmbRegNumber(cleanNisn, baseSeq);
    for (let attempt = 0; attempt < 25; attempt += 1) {
      const candidate = generateSpmbRegNumber(cleanNisn, baseSeq + attempt);
      if (spmbList.some((item) => item.regNumber === candidate)) {
        continue;
      }
      try {
        const existingPub = await getDoc(doc(db, 'spmb_public_status', candidate));
        if (!existingPub.exists()) {
          regNumber = candidate;
          break;
        }
      } catch {
        regNumber = candidate;
        break;
      }
      if (attempt === 24) {
        regNumber = `SPMB-2027-${cleanNisn.slice(-4).padStart(4, '0')}-${String(Date.now()).slice(-4)}`;
      }
    }

    const docId = regNumber;
    const documentsSummary = `KK: ${input.docKK} · Akta: ${input.docAkta} · Foto: ${input.docFoto} · Ijazah/SKL: ${input.docIjazah || 'Menyusul'}`.slice(0, 1000);
    const applicantUid =
      firebaseUser && firebaseUser.emailVerified ? firebaseUser.uid : 'guest-applicant';
    const createdDate = toJakartaIsoDate();

    const newRecord: SpmbApplicantRecord = {
      id: docId,
      regNumber,
      applicantUid,
      fullName: input.fullName.trim().slice(0, 150),
      nisn: cleanNisn,
      birthPlace: input.birthPlace.trim().slice(0, 100),
      birthDate: input.birthDate.trim().slice(0, 20),
      gender: input.gender,
      previousSchool: input.previousSchool.trim().slice(0, 150),
      parentName: input.parentName.trim().slice(0, 150),
      whatsapp: safeWhatsapp,
      address: input.address.trim().slice(0, 500),
      waveId: input.waveId.trim().slice(0, 64),
      paymentMethod: input.paymentMethod,
      paymentStatus: 'menunggu',
      selectionStatus: 'menunggu_verifikasi',
      documentsSummary,
      convertedToStudent: false,
      createdAt: createdDate,
    };

    try {
      await setDoc(doc(db, 'spmb_registrations', docId), {
        regNumber: newRecord.regNumber,
        applicantUid,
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
        convertedToStudent: false,
        staffScope: SPMB_STAFF_SCOPE,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'spmb_public_status', docId), {
        regNumber: newRecord.regNumber,
        nisn: newRecord.nisn,
        fullName: newRecord.fullName,
        waveId: newRecord.waveId,
        paymentMethod: newRecord.paymentMethod,
        paymentStatus: 'menunggu',
        selectionStatus: 'menunggu_verifikasi',
        convertedToStudent: false,
        createdDate,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Gagal menyimpan SPMB ke Firestore:', error);
      throw new Error(
        'Gagal mengirim pendaftaran ke server madrasah. Pastikan koneksi internet aktif lalu coba kirim ulang.'
      );
    }

    setSpmbList((prev) => mergeRemoteAndLocalSpmb([newRecord], prev));

    await sendFonnteNotification({
      targetPhone: newRecord.whatsapp,
      recipientName: newRecord.fullName,
      type: 'registration',
      regNumber: newRecord.regNumber,
    });

    return newRecord;
  };

  const searchPublicSpmbStatus = async (
    queryText: string
  ): Promise<SpmbApplicantRecord | null> => {
    const clean = queryText.trim();
    const lower = clean.toLowerCase();
    if (!clean) return null;

    const toRecordFromPublic = (raw: Record<string, unknown>, id: string): SpmbApplicantRecord => {
      const localExisting = spmbList.find(
        (item) => item.regNumber === raw.regNumber || item.id === id
      );
      return {
        id,
        regNumber: String(raw.regNumber || id),
        applicantUid: localExisting?.applicantUid || 'guest-applicant',
        fullName: String(raw.fullName || localExisting?.fullName || '-'),
        nisn: String(raw.nisn || localExisting?.nisn || ''),
        birthPlace: localExisting?.birthPlace || '-',
        birthDate: localExisting?.birthDate || '-',
        gender: localExisting?.gender || 'L',
        previousSchool: localExisting?.previousSchool || '-',
        parentName: localExisting?.parentName || '-',
        whatsapp: localExisting?.whatsapp || '+06282326110578',
        address: localExisting?.address || '-',
        waveId: String(raw.waveId || localExisting?.waveId || 'gelombang-1'),
        paymentMethod: (raw.paymentMethod as SpmbApplicantRecord['paymentMethod']) || 'qris',
        paymentStatus: (raw.paymentStatus as SpmbApplicantRecord['paymentStatus']) || 'menunggu',
        selectionStatus:
          (raw.selectionStatus as SpmbApplicantRecord['selectionStatus']) || 'menunggu_verifikasi',
        documentsSummary: localExisting?.documentsSummary || 'Terverifikasi di Portal SPMB',
        convertedToStudent: Boolean(raw.convertedToStudent),
        createdAt: String(raw.createdDate || localExisting?.createdAt || '2026-12-01'),
      };
    };

    try {
      const upperCandidate = clean.toUpperCase();
      if (/^[a-zA-Z0-9_\-]+$/.test(upperCandidate)) {
        const directSnap = await getDoc(doc(db, 'spmb_public_status', upperCandidate));
        if (directSnap.exists()) {
          const found = toRecordFromPublic(directSnap.data(), directSnap.id);
          if (!isSyntheticDummySpmbRecord(found)) {
            setSpmbList((prev) => mergeRemoteAndLocalSpmb([found], prev));
            return found;
          }
        }
      }

      if (/^[0-9]{5,20}$/.test(clean)) {
        const nisnSnap = await getDocs(
          query(collection(db, 'spmb_public_status'), where('nisn', '==', clean), limit(10))
        );
        const firstReal = nisnSnap.docs
          .map((d) => toRecordFromPublic(d.data(), d.id))
          .find((item) => !isSyntheticDummySpmbRecord(item));
        if (firstReal) {
          setSpmbList((prev) => mergeRemoteAndLocalSpmb([firstReal], prev));
          return firstReal;
        }
      }

      // Cross-device lookup by Nama Lengkap or partial No. Pendaftaran / NISN via PII-free spmb_public_status
      const publicListSnap = await getDocs(
        query(
          collection(db, 'spmb_public_status'),
          where('convertedToStudent', 'in', [false, true]),
          limit(500)
        )
      );
      const publicRecords = publicListSnap.docs
        .map((d) => toRecordFromPublic(d.data(), d.id))
        .filter((item) => !isSyntheticDummySpmbRecord(item));

      const exactNameOrReg = publicRecords.find(
        (item) =>
          item.regNumber.toLowerCase() === lower ||
          item.nisn.toLowerCase() === lower ||
          item.fullName.trim().toLowerCase() === lower
      );
      if (exactNameOrReg) {
        setSpmbList((prev) => mergeRemoteAndLocalSpmb([exactNameOrReg], prev));
        return exactNameOrReg;
      }

      const partialMatch = publicRecords.find(
        (item) =>
          item.fullName.toLowerCase().includes(lower) ||
          item.regNumber.toLowerCase().includes(lower) ||
          item.nisn.toLowerCase().includes(lower)
      );
      if (partialMatch) {
        setSpmbList((prev) => mergeRemoteAndLocalSpmb([partialMatch], prev));
        return partialMatch;
      }
    } catch (err) {
      console.warn('Public SPMB lookup notice:', err);
    }

    const localMatch = spmbList.find(
      (item) =>
        item.regNumber.toLowerCase() === lower ||
        item.nisn.toLowerCase() === lower ||
        item.fullName.toLowerCase().includes(lower)
    );
    return localMatch || null;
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

    if ((isBootstrappedGoogleAdmin || isApprovedPortalSpmbStaff) && target) {
      const regKey = target.regNumber || id;
      try {
        const docRef = doc(db, 'spmb_registrations', regKey);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          await updateDoc(docRef, {
            paymentStatus,
            selectionStatus,
            documentsSummary: (target.documentsSummary || 'Berkas terlampir').slice(0, 1000),
            updatedAt: serverTimestamp(),
          });
        }

        const pubRef = doc(db, 'spmb_public_status', regKey);
        const pubSnap = await getDoc(pubRef);
        if (pubSnap.exists()) {
          await updateDoc(pubRef, {
            paymentStatus,
            selectionStatus,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        console.warn('SPMB status update sync notice:', error);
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

    if (isBootstrappedGoogleAdmin || isApprovedPortalSpmbStaff) {
      const regKey = applicant.regNumber || id;
      try {
        const regRef = doc(db, 'spmb_registrations', regKey);
        const regSnap = await getDoc(regRef);
        if (regSnap.exists()) {
          await updateDoc(regRef, {
            paymentStatus: 'lunas',
            selectionStatus: 'daftar_ulang_selesai',
            convertedToStudent: true,
            updatedAt: serverTimestamp(),
          });
        }
        const pubRef = doc(db, 'spmb_public_status', regKey);
        const pubSnap = await getDoc(pubRef);
        if (pubSnap.exists()) {
          await updateDoc(pubRef, {
            paymentStatus: 'lunas',
            selectionStatus: 'daftar_ulang_selesai',
            convertedToStudent: true,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.warn('Convert SPMB status sync notice:', err);
      }

      void syncAcademicRecordWrite(
        'student',
        newStudent.id,
        newStudent.nisn,
        newStudent.fullName,
        newStudent.academicYear,
        newStudent
      );
    }

    appendAuditLog(
      'SPMB_CONVERT_TO_STUDENT',
      applicant.regNumber,
      `Konversi calon siswa ${applicant.fullName} (NISN ${applicant.nisn}) ke database Siswa Aktif kelas ${targetClass}.`
    );
  };

  const addStudent = async (student: Omit<StudentRecord, 'id'>) => {
    const newItem: StudentRecord = { ...student, id: `stu-${Date.now()}` };
    setStudents((prev) => [newItem, ...prev]);
    void syncAcademicRecordWrite(
      'student',
      newItem.id,
      newItem.nisn,
      newItem.fullName,
      newItem.academicYear,
      newItem
    );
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
    const updated = target ? { ...target, ...data } : null;
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...data } : s))
    );
    if (updated) {
      void syncAcademicRecordWrite(
        'student',
        updated.id,
        updated.nisn,
        updated.fullName,
        updated.academicYear,
        updated
      );
      appendAuditLog(
        'ACADEMIC_UPDATE_STUDENT',
        data.nisn || updated.nisn,
        `Memperbarui data siswa: ${data.fullName || updated.fullName}`
      );
    }
  };

  const deleteStudent = async (id: string) => {
    const target = students.find((s) => s.id === id);
    setStudents((prev) => prev.filter((s) => s.id !== id));
    void syncAcademicRecordDelete(id);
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
    void syncAcademicRecordWrite(
      'teacher',
      newItem.id,
      newItem.nip,
      newItem.fullName,
      '2027/2028',
      newItem
    );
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
    const updated = target ? { ...target, ...data } : null;
    setTeachers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...data } : t))
    );
    if (updated) {
      void syncAcademicRecordWrite(
        'teacher',
        updated.id,
        updated.nip,
        updated.fullName,
        '2027/2028',
        updated
      );
      appendAuditLog(
        'ACADEMIC_UPDATE_TEACHER',
        data.nip || updated.nip,
        `Memperbarui data tenaga pendidik: ${data.fullName || updated.fullName}`
      );
    }
  };

  const deleteTeacher = async (id: string) => {
    const target = teachers.find((t) => t.id === id);
    setTeachers((prev) => prev.filter((t) => t.id !== id));
    void syncAcademicRecordDelete(id);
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
    void syncAcademicRecordWrite(
      'class',
      newItem.id,
      newItem.name,
      `Kelas ${newItem.name}`,
      newItem.academicYear,
      newItem
    );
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
    const updated = target ? { ...target, ...data } : null;
    setClasses((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...data } : c))
    );
    if (updated) {
      void syncAcademicRecordWrite(
        'class',
        updated.id,
        updated.name,
        `Kelas ${updated.name}`,
        updated.academicYear,
        updated
      );
      appendAuditLog(
        'ACADEMIC_UPDATE_CLASS',
        data.name || updated.name,
        `Memperbarui kelas & jadwal: Kelas ${data.name || updated.name}`
      );
    }
  };

  const deleteClassRoom = async (id: string) => {
    const target = classes.find((c) => c.id === id);
    setClasses((prev) => prev.filter((c) => c.id !== id));
    void syncAcademicRecordDelete(id);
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
    void syncAcademicRecordWrite(
      'subject',
      newItem.id,
      newItem.code,
      newItem.name,
      '2027/2028',
      newItem
    );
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
    const updated = target ? { ...target, ...data } : null;
    setSubjects((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...data } : s))
    );
    if (updated) {
      void syncAcademicRecordWrite(
        'subject',
        updated.id,
        updated.code,
        updated.name,
        '2027/2028',
        updated
      );
      appendAuditLog(
        'ACADEMIC_UPDATE_SUBJECT',
        data.code || updated.code,
        `Memperbarui mata pelajaran: ${data.name || updated.name}`
      );
    }
  };

  const deleteSubject = async (id: string) => {
    const target = subjects.find((s) => s.id === id);
    setSubjects((prev) => prev.filter((s) => s.id !== id));
    void syncAcademicRecordDelete(id);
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

    const deterministicId = `grd-${gradeInput.studentNisn}-${gradeInput.subjectCode}`
      .replace(/[^a-zA-Z0-9_\-]/g, '-')
      .slice(0, 120);

    const newGrade: StudentGradeRecord = {
      ...gradeInput,
      id: deterministicId,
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
    void syncAcademicRecordWrite(
      'grade',
      newGrade.id,
      `${gradeInput.studentNisn}-${gradeInput.subjectCode}`,
      `${gradeInput.studentName} - ${gradeInput.subjectName}`,
      '2027/2028',
      newGrade
    );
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

    if (isBootstrappedGoogleAdmin || isApprovedPortalSuperAdmin) {
      try {
        await setDoc(doc(db, 'cms_settings', 'site_status'), {
          sectionKey: 'site_status',
          title: (nextConfig.maintenanceTitle || 'Status Website').slice(0, 280),
          subtitle: (nextConfig.maintenanceMessage || '-').slice(0, 2800),
          payloadJson: JSON.stringify(nextConfig),
          updatedBy:
            isBootstrappedGoogleAdmin && firebaseUser
              ? firebaseUser.uid
              : 'portal-admin-session',
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        console.warn('Site control Firestore sync notice:', error);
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

  const batchSyncAccountsToFirestore = async (accounts: ManagedUserAccount[]): Promise<number> => {
    if (accounts.length === 0) return 0;
    let totalWritten = 0;
    const chunks = chunkArray(accounts, 400);
    for (const chunk of chunks) {
      const batch = writeBatch(db);
      for (const acc of chunk) {
        const safeId = (acc.id || `acc-${acc.username}`)
          .replace(/[^a-zA-Z0-9_\-]/g, '-')
          .slice(0, 128);
        const safeWa = sanitizePhoneForDb(acc.whatsapp || '082326110578', 32) || '082326110578';
        const safeRole: UserRole = acc.role === 'super_admin' ? 'admin_madrasah' : acc.role;
        const approver = acc.approvedBy && acc.approvedBy.length >= 3 ? acc.approvedBy : 'Admin Madrasah';
        batch.set(doc(db, 'portal_accounts', safeId), {
          id: safeId,
          username: acc.username.slice(0, 64),
          email: acc.email.slice(0, 254),
          whatsapp: safeWa.length >= 6 ? safeWa : '082326110578',
          fullName: (acc.fullName || acc.username).slice(0, 150),
          role: safeRole,
          password: (acc.password || 'Nurussalam2027').slice(0, 128),
          approvalStatus: acc.approvalStatus || 'approved',
          linkedNisn: (acc.linkedNisn || '').slice(0, 32),
          approvedBy: acc.approvalStatus === 'approved' ? approver.slice(0, 128) : '',
          notes: (acc.notes || '').slice(0, 500),
          createdDate: (acc.createdAt || toJakartaIsoDate()).slice(0, 20),
          portalScope: PORTAL_STAFF_SCOPE,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      totalWritten += chunk.length;
    }
    return totalWritten;
  };

  const batchSyncSpmbToFirestore = async (records: SpmbApplicantRecord[]): Promise<number> => {
    const validRecords = records.filter(
      (r) =>
        r &&
        !isSyntheticDummySpmbRecord(r) &&
        /^[A-Z0-9\-]{5,40}$/.test(r.regNumber || '') &&
        /^[0-9]{5,20}$/.test((r.nisn || '').trim())
    );
    if (validRecords.length === 0) return 0;

    let totalWritten = 0;
    const chunks = chunkArray(validRecords, 200);
    for (const chunk of chunks) {
      const createBatch = writeBatch(db);
      const pendingStatusUpdates: SpmbApplicantRecord[] = [];

      for (const item of chunk) {
        const regKey = item.regNumber.slice(0, 40);
        const safeWa = sanitizePhoneForDb(item.whatsapp || '082326110578', 24) || '082326110578';
        const applicantUid =
          isBootstrappedGoogleAdmin && firebaseUser ? firebaseUser.uid : 'guest-applicant';
        const createdDate = (item.createdAt || toJakartaIsoDate()).slice(0, 20);

        createBatch.set(doc(db, 'spmb_registrations', regKey), {
          regNumber: regKey,
          applicantUid,
          fullName: (item.fullName || 'Calon Siswa').trim().slice(0, 150),
          nisn: item.nisn.trim().slice(0, 20),
          birthPlace: (item.birthPlace || 'Kudus').trim().slice(0, 100),
          birthDate: (item.birthDate || '2014-01-01').trim().slice(0, 20),
          gender: item.gender === 'P' ? 'P' : 'L',
          previousSchool: (item.previousSchool || 'SD/MI').trim().slice(0, 150),
          parentName: (item.parentName || 'Orang Tua/Wali').trim().slice(0, 150),
          whatsapp: safeWa.length >= 8 ? safeWa : '082326110578',
          address: (item.address || 'Kec. Gebog, Kudus').trim().slice(0, 500),
          waveId: (item.waveId || 'gelombang-1').trim().slice(0, 64),
          paymentMethod:
            item.paymentMethod === 'transfer' || item.paymentMethod === 'tunai'
              ? item.paymentMethod
              : 'qris',
          paymentStatus: 'menunggu',
          selectionStatus: 'menunggu_verifikasi',
          documentsSummary: (item.documentsSummary || 'Berkas terlampir').slice(0, 1000),
          convertedToStudent: false,
          staffScope: SPMB_STAFF_SCOPE,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        createBatch.set(doc(db, 'spmb_public_status', regKey), {
          regNumber: regKey,
          nisn: item.nisn.trim().slice(0, 20),
          fullName: (item.fullName || 'Calon Siswa').trim().slice(0, 150),
          waveId: (item.waveId || 'gelombang-1').trim().slice(0, 64),
          paymentMethod:
            item.paymentMethod === 'transfer' || item.paymentMethod === 'tunai'
              ? item.paymentMethod
              : 'qris',
          paymentStatus: 'menunggu',
          selectionStatus: 'menunggu_verifikasi',
          convertedToStudent: false,
          createdDate,
          updatedAt: serverTimestamp(),
        });

        if (
          item.paymentStatus !== 'menunggu' ||
          item.selectionStatus !== 'menunggu_verifikasi' ||
          Boolean(item.convertedToStudent)
        ) {
          pendingStatusUpdates.push(item);
        }
      }

      await createBatch.commit();

      if (pendingStatusUpdates.length > 0) {
        const updateBatch = writeBatch(db);
        for (const item of pendingStatusUpdates) {
          const regKey = item.regNumber.slice(0, 40);
          updateBatch.update(doc(db, 'spmb_registrations', regKey), {
            paymentStatus: item.paymentStatus || 'menunggu',
            selectionStatus: item.selectionStatus || 'menunggu_verifikasi',
            convertedToStudent: Boolean(item.convertedToStudent),
            updatedAt: serverTimestamp(),
          });
          updateBatch.update(doc(db, 'spmb_public_status', regKey), {
            paymentStatus: item.paymentStatus || 'menunggu',
            selectionStatus: item.selectionStatus || 'menunggu_verifikasi',
            convertedToStudent: Boolean(item.convertedToStudent),
            updatedAt: serverTimestamp(),
          });
        }
        await updateBatch.commit();
      }
      totalWritten += chunk.length;
    }
    return totalWritten;
  };

  const batchSyncAcademicItemsToFirestore = async (
    recordType: 'student' | 'teacher' | 'class' | 'subject' | 'grade',
    items: Array<{ id: string; code: string; title: string; academicYear: string; payload: unknown }>
  ): Promise<number> => {
    if (items.length === 0) return 0;
    const ownerUid =
      isBootstrappedGoogleAdmin && firebaseUser ? firebaseUser.uid : 'portal-academic-sync';
    let written = 0;
    for (const chunk of chunkArray(items, 400)) {
      const batch = writeBatch(db);
      for (const entry of chunk) {
        const safeId = entry.id.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
        batch.set(doc(db, 'academic_records', safeId), {
          recordType,
          ownerUid,
          code: (entry.code || safeId).slice(0, 64),
          title: (entry.title || safeId).slice(0, 200),
          academicYear: (entry.academicYear || '2027/2028').slice(0, 20),
          detailsJson: JSON.stringify(entry.payload).slice(0, 8000),
          academicScope: ACADEMIC_SYNC_SCOPE,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      written += chunk.length;
    }
    return written;
  };

  const bulkImportAccounts: SchoolContextValue['bulkImportAccounts'] = async (rows) => {
    if (!canManageAccountAndPassword(activeRole, 'siswa', activeApprovalStatus)) {
      return {
        ok: false,
        importedCount: 0,
        skippedCount: rows.length,
        message: 'Akses ditolak: Hanya Super Admin atau Admin Madrasah yang dapat mengimpor akun massal.',
      };
    }

    const existingUsernames = new Set(userAccounts.map((a) => a.username.toLowerCase()));
    const existingEmails = new Set(userAccounts.map((a) => a.email.toLowerCase()));
    const approverLabel = activeRole === 'super_admin' ? 'Super Admin' : 'Admin Madrasah';
    const createdDate = toJakartaIsoDate();

    const newAccounts: ManagedUserAccount[] = [];
    let skippedCount = 0;

    rows.forEach((row, index) => {
      const cleanUser = row.username.trim().toLowerCase();
      const cleanEmail = row.email.trim().toLowerCase();
      if (!cleanUser || !cleanEmail || existingUsernames.has(cleanUser) || existingEmails.has(cleanEmail)) {
        skippedCount += 1;
        return;
      }
      existingUsernames.add(cleanUser);
      existingEmails.add(cleanEmail);
      const safeId = `acc-imp-${cleanUser.replace(/[^a-z0-9_\-]/g, '-')}-${Date.now().toString(36)}-${index}`.slice(0, 120);
      newAccounts.push({
        id: safeId,
        username: row.username.trim().slice(0, 64),
        email: row.email.trim().slice(0, 254),
        whatsapp: row.whatsapp,
        fullName: row.fullName.trim().slice(0, 150),
        role: row.role,
        password: row.password,
        approvalStatus: 'approved',
        approvedBy: approverLabel,
        linkedNisn: row.linkedNisn,
        createdAt: createdDate,
        notes: `Impor massal terverifikasi oleh ${approverLabel}`,
      });
    });

    if (newAccounts.length === 0) {
      return {
        ok: false,
        importedCount: 0,
        skippedCount,
        message: `Tidak ada akun baru untuk diimpor (${skippedCount} dilewati karena username/email sudah terdaftar).`,
      };
    }

    setIsCloudSyncing(true);
    try {
      const savedCount = await batchSyncAccountsToFirestore(newAccounts);
      setUserAccounts((prev) => mergeRemoteAndLocalById(newAccounts, prev));
      appendAuditLog(
        'BULK_IMPORT_ACCOUNTS_FIRESTORE',
        'portal_accounts',
        `${approverLabel} mengimpor & menyimpan ${savedCount} akun massal ke Firebase Firestore.`,
        'Firestore'
      );
      return {
        ok: true,
        importedCount: savedCount,
        skippedCount,
        message: `${savedCount} akun baru berhasil disimpan ke Firebase Firestore${
          skippedCount > 0 ? ` (${skippedCount} duplikat dilewati)` : ''
        }.`,
      };
    } catch (error) {
      console.error('Bulk account Firestore save failed:', error);
      return {
        ok: false,
        importedCount: 0,
        skippedCount,
        message: 'Gagal menyimpan akun massal ke Firebase Firestore. Periksa koneksi internet lalu coba ulang.',
      };
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const syncAllLocalRecordsToFirebase: SchoolContextValue['syncAllLocalRecordsToFirebase'] =
    async () => {
      if (!isBootstrappedGoogleAdmin && !isApprovedPortalAdmin && !isApprovedPortalSpmbStaff) {
        return {
          ok: false,
          syncedAccounts: 0,
          syncedSpmb: 0,
          message: 'Akses ditolak: Hanya Admin / Panitia yang dapat menyinkronkan data massal.',
        };
      }
      setIsCloudSyncing(true);
      try {
        const accountsToSync = userAccounts.filter((a) => a.role !== 'super_admin');
        const syncedAccounts = isApprovedPortalAdmin || isBootstrappedGoogleAdmin
          ? await batchSyncAccountsToFirestore(accountsToSync)
          : 0;
        const syncedSpmb = await batchSyncSpmbToFirestore(spmbList);
        appendAuditLog(
          'FIRESTORE_FULL_BATCH_SYNC',
          'cloud_sync',
          `Sinkronisasi batch Firebase selesai: ${syncedAccounts} akun & ${syncedSpmb} pendaftar SPMB.`,
          'Firestore'
        );
        return {
          ok: true,
          syncedAccounts,
          syncedSpmb,
          message: `Sinkronisasi ke Firebase selesai (${syncedAccounts} akun & ${syncedSpmb} pendaftar SPMB tersimpan di cloud).`,
        };
      } catch (err) {
        console.error('Full Firestore sync notice:', err);
        return {
          ok: false,
          syncedAccounts: 0,
          syncedSpmb: 0,
          message: 'Sebagian data gagal disinkronkan ke Firebase. Pastikan koneksi stabil.',
        };
      } finally {
        setIsCloudSyncing(false);
      }
    };

  const refreshCloudCollectionData = async () => {
    setIsCloudSyncing(true);
    try {
      const accDocs = await fetchPaginatedFirestoreDocs(
        'portal_accounts',
        [where('portalScope', '==', PORTAL_STAFF_SCOPE)],
        5000
      );
      if (accDocs.length > 0) {
        setUserAccounts((prev) =>
          mergeRemoteAndLocalById(
            accDocs.map(mapPortalAccountDoc),
            prev,
            removedPortalAccountIdsRef.current
          )
        );
      }

      if (isBootstrappedGoogleAdmin || isApprovedPortalSpmbStaff) {
        const spmbConstraints = isBootstrappedGoogleAdmin
          ? []
          : [where('staffScope', '==', SPMB_STAFF_SCOPE)];
        const spmbDocs = await fetchPaginatedFirestoreDocs(
          'spmb_registrations',
          spmbConstraints,
          5000
        );
        if (spmbDocs.length > 0) {
          setSpmbList((prev) => mergeRemoteAndLocalSpmb(spmbDocs.map(mapSpmbDoc), prev));
        }
      }
    } finally {
      setIsCloudSyncing(false);
    }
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

    setIsCloudSyncing(true);
    const restoredParts: string[] = [];

    const safeParsed = stripDangerousKeys(parsed);

    try {
      if (safeParsed.siteControl && typeof safeParsed.siteControl === 'object') {
        const nextSiteControl: SiteMaintenanceConfig = {
          ...DEFAULT_SITE_MAINTENANCE,
          ...(safeParsed.siteControl as Partial<SiteMaintenanceConfig>),
          updatedAt: new Date().toISOString(),
          updatedBy: loggedInAccount?.fullName || 'Super Admin (JSON Import)',
        };
        setSiteControl(nextSiteControl);
        await setDoc(doc(db, 'cms_settings', 'site_status'), {
          sectionKey: 'site_status',
          title: (nextSiteControl.maintenanceTitle || 'Status Website').slice(0, 280),
          subtitle: (nextSiteControl.maintenanceMessage || '-').slice(0, 2800),
          payloadJson: JSON.stringify(nextSiteControl),
          updatedBy:
            isBootstrappedGoogleAdmin && firebaseUser
              ? firebaseUser.uid
              : 'portal-admin-session',
          updatedAt: serverTimestamp(),
        }).catch((err) => console.warn('Site control JSON sync notice:', err));
        restoredParts.push('Status Website');
      }

      if (safeParsed.cms && typeof safeParsed.cms === 'object') {
        await importCmsJson(safeParsed.cms as MadrasahCmsState);
        restoredParts.push('CMS Website');
      } else if (safeParsed.hero && typeof safeParsed.hero === 'object') {
        await importCmsJson(safeParsed as unknown as MadrasahCmsState);
        restoredParts.push('CMS Website');
      }

      if (Array.isArray(safeParsed.accounts) && safeParsed.accounts.length > 0) {
        const existingById = new Map(userAccounts.map((a) => [a.id, a]));
        const incoming = (safeParsed.accounts as ManagedUserAccount[])
          .filter((a) => a && a.role !== 'super_admin')
          .map((inc) => {
            const prevAcc = existingById.get(inc.id);
            const hasRealPassword =
              typeof inc.password === 'string' &&
              inc.password.trim().length >= 6 &&
              !inc.password.includes('•');
            return {
              ...inc,
              password: hasRealPassword
                ? inc.password.trim()
                : prevAcc?.password || 'Nurussalam2027',
            };
          });
        const existingSuper = userAccounts.find((a) => a.role === 'super_admin') || INITIAL_USER_ACCOUNTS[0];
        const nextAccList = [existingSuper, ...incoming];
        setUserAccounts(nextAccList);
        await batchSyncAccountsToFirestore(incoming).catch((err) =>
          console.warn('JSON accounts batch sync notice:', err)
        );
        restoredParts.push(`Akun Portal (${incoming.length})`);
      }

      if (Array.isArray(parsed.loginActivities)) {
        setLoginActivities(parsed.loginActivities as LoginActivityRecord[]);
        restoredParts.push('Log Aktivitas Login');
      }

      if (Array.isArray(parsed.spmbRegistrations)) {
        const spmbArr = parsed.spmbRegistrations as SpmbApplicantRecord[];
        setSpmbList(spmbArr);
        await batchSyncSpmbToFirestore(spmbArr).catch((err) =>
          console.warn('JSON SPMB batch sync notice:', err)
        );
        restoredParts.push(`Data SPMB (${spmbArr.length})`);
      }

      if (parsed.academic && typeof parsed.academic === 'object') {
        const acad = parsed.academic as Record<string, unknown>;
        if (Array.isArray(acad.students)) {
          const stus = acad.students as StudentRecord[];
          setStudents(stus);
          await batchSyncAcademicItemsToFirestore(
            'student',
            stus.map((s) => ({
              id: s.id,
              code: s.nisn,
              title: s.fullName,
              academicYear: s.academicYear,
              payload: s,
            }))
          ).catch(() => undefined);
        }
        if (Array.isArray(acad.teachers)) {
          const tchs = acad.teachers as TeacherRecord[];
          setTeachers(tchs);
          await batchSyncAcademicItemsToFirestore(
            'teacher',
            tchs.map((t) => ({
              id: t.id,
              code: t.nip,
              title: t.fullName,
              academicYear: '2027/2028',
              payload: t,
            }))
          ).catch(() => undefined);
        }
        if (Array.isArray(acad.classes)) {
          const cls = acad.classes as ClassRoomRecord[];
          setClasses(cls);
          await batchSyncAcademicItemsToFirestore(
            'class',
            cls.map((c) => ({
              id: c.id,
              code: c.name,
              title: `Kelas ${c.name}`,
              academicYear: c.academicYear,
              payload: c,
            }))
          ).catch(() => undefined);
        }
        if (Array.isArray(acad.subjects)) {
          const subjs = acad.subjects as SubjectRecord[];
          setSubjects(subjs);
          await batchSyncAcademicItemsToFirestore(
            'subject',
            subjs.map((s) => ({
              id: s.id,
              code: s.code,
              title: s.name,
              academicYear: '2027/2028',
              payload: s,
            }))
          ).catch(() => undefined);
        }
        if (Array.isArray(acad.grades)) {
          const grds = acad.grades as StudentGradeRecord[];
          setGrades(grds);
          await batchSyncAcademicItemsToFirestore(
            'grade',
            grds.map((g) => ({
              id: g.id,
              code: `${g.studentNisn}-${g.subjectCode}`,
              title: `${g.studentName} - ${g.subjectName}`,
              academicYear: '2027/2028',
              payload: g,
            }))
          ).catch(() => undefined);
        }
        restoredParts.push('Data Akademik SIAKAD');
      }

      appendAuditLog(
        'SUPER_ADMIN_JSON_IMPORT',
        'system_json',
        `Super Admin menerapkan & menyinkronkan ke Firebase: ${restoredParts.join(', ') || 'Umum'}.`,
        'Firestore'
      );

      return {
        ok: true,
        message: `JSON Sistem berhasil diterapkan dan disinkronkan ke Firebase untuk: ${restoredParts.join(', ')}.`,
      };
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const cleanupAllDummyData: SchoolContextValue['cleanupAllDummyData'] = async () => {
    if (!canAccessSuperAdminTools(activeRole, activeApprovalStatus) && !isBootstrappedGoogleAdmin) {
      return {
        ok: false,
        deletedCloudSpmb: 0,
        message: 'Akses ditolak: Hanya Super Admin yang dapat membersihkan data dummy.',
      };
    }

    setIsCloudSyncing(true);
    let deletedCloudSpmb = 0;

    try {
      // 1. Clean browser state from any legacy dummy records
      setSpmbList((prev) => filterOutSyntheticDummySpmb(prev));
      setLoginActivities([]);
      try {
        localStorage.removeItem('mts_nu_ns_login_logs_v1');
      } catch {
        // ignore
      }

      // 2. Clean login_activities in Firestore
      try {
        const logDocs = await fetchPaginatedFirestoreDocs(
          'login_activities',
          [where('monitorScope', '==', LOGIN_MONITOR_SCOPE)],
          5000
        );
        for (const chunk of chunkArray(logDocs, 400)) {
          const b = writeBatch(db);
          chunk.forEach((d) => b.delete(d.ref));
          await b.commit();
        }
      } catch (err) {
        console.warn('Cleanup login_activities notice:', err);
      }

      // 3. Clean synthetic dummy SPMB docs in Firestore (requires verified Google Admin)
      if (isBootstrappedGoogleAdmin) {
        const spmbDocs = await fetchPaginatedFirestoreDocs('spmb_registrations', [], 5000);
        const dummySpmbDocs = spmbDocs.filter((d) =>
          isSyntheticDummySpmbRecord({
            id: d.id,
            regNumber: String(d.data().regNumber || d.id),
            fullName: String(d.data().fullName || ''),
          })
        );
        for (const chunk of chunkArray(dummySpmbDocs, 200)) {
          const b = writeBatch(db);
          chunk.forEach((d) => {
            const regKey = String(d.data().regNumber || d.id);
            b.delete(doc(db, 'spmb_registrations', d.id));
            b.delete(doc(db, 'spmb_public_status', regKey));
            removedSpmbIdsRef.current.add(d.id);
          });
          await b.commit();
          deletedCloudSpmb += chunk.length;
        }
        setDetectedCloudDummySpmbCount(0);
      } else {
        return {
          ok: true,
          deletedCloudSpmb: 0,
          message:
            'Data dummy lokal & log login dibersihkan. Login dengan Google Admin (kg18rn@gmail.com) untuk menghapus permanen sisa dokumen uji di Firebase Firestore.',
        };
      }

      return {
        ok: true,
        deletedCloudSpmb,
        message: `Pembersihan selesai! ${deletedCloudSpmb} data uji SPMB & log dummy telah dihapus permanen dari Firebase Firestore.`,
      };
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const resetAllOperationalData: SchoolContextValue['resetAllOperationalData'] = async () => {
    if (!canAccessSuperAdminTools(activeRole, activeApprovalStatus) && !isBootstrappedGoogleAdmin) {
      return {
        ok: false,
        message: 'Akses ditolak: Hanya Super Admin yang dapat mereset data operasional.',
      };
    }

    setIsCloudSyncing(true);
    try {
      const keepOperatorIds = new Set(['acc-superadmin', 'acc-admin', 'acc-panitia']);
      setUserAccounts((prev) => prev.filter((a) => keepOperatorIds.has(a.id)));
      setSpmbList([]);
      setStudents([]);
      setTeachers([]);
      setClasses([]);
      setSubjects([]);
      setGrades([]);
      setLoginActivities([]);
      setAuditLogs([]);
      setVerifiedChildNisn('');

      // Clear local caches so clean empty state persists immediately
      try {
        [
          'mts_nu_ns_spmb_v4',
          'mts_nu_ns_students_v4',
          'mts_nu_ns_teachers_v4',
          'mts_nu_ns_classes_v3',
          'mts_nu_ns_subjects_v3',
          'mts_nu_ns_grades_v3',
          'mts_nu_ns_login_logs_v1',
        ].forEach((k) => localStorage.removeItem(k));
      } catch {
        // ignore
      }

      // Delete cloud collections in chunks
      const accDocs = await fetchPaginatedFirestoreDocs(
        'portal_accounts',
        [where('portalScope', '==', PORTAL_STAFF_SCOPE)],
        5000
      );
      for (const chunk of chunkArray(
        accDocs.filter((d) => !keepOperatorIds.has(d.id) && d.data().role !== 'super_admin'),
        400
      )) {
        const b = writeBatch(db);
        chunk.forEach((d) => {
          removedPortalAccountIdsRef.current.add(d.id);
          b.delete(d.ref);
        });
        await b.commit();
      }

      const acadDocs = await fetchPaginatedFirestoreDocs(
        'academic_records',
        [where('academicScope', '==', ACADEMIC_SYNC_SCOPE)],
        5000
      );
      for (const chunk of chunkArray(acadDocs, 400)) {
        const b = writeBatch(db);
        chunk.forEach((d) => {
          removedAcademicIdsRef.current.add(d.id);
          b.delete(d.ref);
        });
        await b.commit();
      }

      const logDocs = await fetchPaginatedFirestoreDocs(
        'login_activities',
        [where('monitorScope', '==', LOGIN_MONITOR_SCOPE)],
        5000
      );
      for (const chunk of chunkArray(logDocs, 400)) {
        const b = writeBatch(db);
        chunk.forEach((d) => b.delete(d.ref));
        await b.commit();
      }

      if (isBootstrappedGoogleAdmin) {
        const spmbDocs = await fetchPaginatedFirestoreDocs('spmb_registrations', [], 5000);
        for (const chunk of chunkArray(spmbDocs, 200)) {
          const b = writeBatch(db);
          chunk.forEach((d) => {
            const regKey = String(d.data().regNumber || d.id);
            removedSpmbIdsRef.current.add(d.id);
            b.delete(doc(db, 'spmb_registrations', d.id));
            b.delete(doc(db, 'spmb_public_status', regKey));
          });
          await b.commit();
        }
        setDetectedCloudDummySpmbCount(0);
      }

      return {
        ok: true,
        message: isBootstrappedGoogleAdmin
          ? 'Seluruh data operasional (SPMB, Siswa, Guru, Kelas, Mapel, Nilai, Akun Non-Operator & Log) telah dikosongkan dan website siap digunakan.'
          : 'Data lokal, akun non-operator, SIAKAD & log telah dikosongkan. Masuk via Google Admin (kg18rn@gmail.com) jika ingin menghapus permanen pendaftar SPMB di Firebase.',
      };
    } finally {
      setIsCloudSyncing(false);
    }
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
        isCloudSyncing,
        detectedCloudDummySpmbCount,
        setActiveRole,
        setVerifiedChildNisn,
        updateSiteControl,
        applySuperAdminJsonImport,
        bulkImportAccounts,
        syncAllLocalRecordsToFirebase,
        refreshCloudCollectionData,
        cleanupAllDummyData,
        resetAllOperationalData,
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
        searchPublicSpmbStatus,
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
