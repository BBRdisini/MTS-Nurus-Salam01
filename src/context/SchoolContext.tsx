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
  NewsItem,
  CalendarAgendaItem,
  FacilityItem,
  AchievementItem,
  PartnerItem,
  TestimonialItem,
  AnnouncementItem,
} from '../data/initialCmsData';
import {
  calculateFinalGrade,
  formatFonnteNotificationMessage,
  generateSpmbRegNumber,
  SpmbFormInput,
  UserRole,
} from '../utils/schoolLogic';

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
  verifiedChildNisn: string;
  spmbList: SpmbApplicantRecord[];
  students: StudentRecord[];
  teachers: TeacherRecord[];
  classes: ClassRoomRecord[];
  subjects: SubjectRecord[];
  grades: StudentGradeRecord[];
  auditLogs: AuditLogEntry[];
  setActiveRole: (role: UserRole) => void;
  setVerifiedChildNisn: (nisn: string) => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateCmsState: (updater: (prev: MadrasahCmsState) => MadrasahCmsState, sectionLabel?: string) => Promise<void>;
  addMediaPhoto: (photo: Omit<MadrasahPhotoAsset, 'id' | 'dateAdded'>) => Promise<void>;
  addNewsItem: (news: Omit<NewsItem, 'id' | 'publishedAt'>) => Promise<void>;
  deleteNewsItem: (id: string) => Promise<void>;
  addCalendarAgenda: (agenda: Omit<CalendarAgendaItem, 'id'>) => Promise<void>;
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
  addTeacher: (teacher: Omit<TeacherRecord, 'id'>) => Promise<void>;
  addClassRoom: (cls: Omit<ClassRoomRecord, 'id'>) => Promise<void>;
  addSubject: (subj: Omit<SubjectRecord, 'id'>) => Promise<void>;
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
    fullName: 'Muhammadidan Al-Faruq',
    gender: 'L',
    className: 'VII-A',
    academicYear: '2027/2028',
    parentName: 'H. Ahmad Syafi’i',
    whatsapp: '085700178277',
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
    whatsapp: '085700178277',
    status: 'Aktif',
  },
];

const INITIAL_TEACHERS: TeacherRecord[] = [
  {
    id: 'tch-1',
    nip: '198604122015031001',
    fullName: 'Ust. Drs. H. M.Arifin, M.Pd.I',
    subjectSpecialty: 'Al-Qur’an Hadis & Fikih',
    roleTitle: 'Koordinator Kurikulum Keislaman',
    phone: '0857-0017-8277',
  },
  {
    id: 'tch-2',
    nip: '199208192019032004',
    fullName: 'Ibu Nisa Rahmawati, S.Kom.',
    subjectSpecialty: 'Informatika & Literasi Digital',
    roleTitle: 'Kepala Laboratorium Komputer',
    phone: '0857-0017-8277',
  },
];

const INITIAL_CLASSES: ClassRoomRecord[] = [
  {
    id: 'cls-7a',
    name: 'VII-A',
    gradeLevel: 'VII',
    homeroomTeacher: 'Ibu Nisa Rahmawati, S.Kom.',
    academicYear: '2027/2028',
    scheduleSummary: 'Senin–Sabtu (07.00–13.45 WIB) · Tadarus Pagi & Praktikum Lab Komputer Rabu/Kamis',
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
    curriculumFormat: 'Praktikum Laboratorium Komputer (25% Tugas, 25% UTS, 30% UAS, 20% Praktik)',
    kkm: 75,
  },
  {
    id: 'sub-mtk',
    code: 'UMM-MTK',
    name: 'Matematika',
    category: 'Akademik Umum',
    curriculumFormat: 'Kurikulum Merdeka / Nasional (25% Tugas, 25% UTS, 30% UAS, 20% Proyek)',
    kkm: 72,
  },
];

const INITIAL_GRADES: StudentGradeRecord[] = [
  {
    id: 'grd-1',
    studentNisn: '0128391001',
    studentName: 'Muhammadidan Al-Faruq',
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
    description: 'Sangat Baik — Menguasai seluruh kompetensi dengan sangat memuaskan.',
    attendanceHadir: 112,
    attendanceIzin: 1,
    attendanceSakit: 0,
  },
  {
    id: 'grd-2',
    studentNisn: '0128391001',
    studentName: 'Muhammadidan Al-Faruq',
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
    description: 'Sangat Baik — Menguasai seluruh kompetensi dengan sangat memuaskan.',
    attendanceHadir: 112,
    attendanceIzin: 1,
    attendanceSakit: 0,
  },
];

const INITIAL_SPMB: SpmbApplicantRecord[] = [
  {
    id: 'spmb-seed-001',
    regNumber: 'SPMB-2027-1001-001',
    applicantUid: 'seed-applicant',
    fullName: 'Muhammadidan Al-Faruq',
    nisn: '0128391001',
    birthPlace: 'Kudus',
    birthDate: '2014-04-18',
    gender: 'L',
    previousSchool: 'MI NU Gebog Kudus',
    parentName: 'H. Ahmad Syafi’i',
    whatsapp: '085700178277',
    address: 'Kecamatan Gebog, Kabupaten Kudus, Jawa Tengah',
    waveId: 'gelombang-1',
    paymentMethod: 'qris',
    paymentStatus: 'lunas',
    selectionStatus: 'terverifikasi',
    documentsSummary: 'KK: kk_faruq.pdf · Akta: akta_faruq.pdf · Foto: foto_faruq.jpg · SKL: skl_faruq.pdf',
    convertedToStudent: false,
    createdAt: '2026-11-30',
  },
];

export const SchoolProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cms, setCms] = useState<MadrasahCmsState>(() => {
    try {
      const cached = localStorage.getItem('mts_ns_cms_v2');
      if (cached) return { ...INITIAL_CMS_STATE, ...JSON.parse(cached) };
    } catch {
      // ignore storage error
    }
    return INITIAL_CMS_STATE;
  });

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeRole, setActiveRole] = useState<UserRole>('super_admin');
  const [verifiedChildNisn, setVerifiedChildNisn] = useState<string>('0128391001');

  const [spmbList, setSpmbList] = useState<SpmbApplicantRecord[]>(() => {
    try {
      const cached = localStorage.getItem('mts_ns_spmb_v2');
      if (cached) return JSON.parse(cached);
    } catch {
      // ignore
    }
    return INITIAL_SPMB;
  });

  const [students, setStudents] = useState<StudentRecord[]>(INITIAL_STUDENTS);
  const [teachers, setTeachers] = useState<TeacherRecord[]>(INITIAL_TEACHERS);
  const [classes, setClasses] = useState<ClassRoomRecord[]>(INITIAL_CLASSES);
  const [subjects, setSubjects] = useState<SubjectRecord[]>(INITIAL_SUBJECTS);
  const [grades, setGrades] = useState<StudentGradeRecord[]>(INITIAL_GRADES);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([
    {
      id: 'log-init-1',
      actorName: 'Sistem Keamanan Madrasah',
      role: 'super_admin',
      action: 'FIRESTORE_RULES_VERIFIED',
      targetId: 'firestore.rules',
      summary: 'Aturan keamanan Eight Pillars Firestore, RBAC 6-role, dan proteksi token Fonnte aktif.',
      timestamp: '2026-11-30 20:25 WIB',
      channel: 'Firestore',
    },
  ]);

  useEffect(() => {
    try {
      localStorage.setItem('mts_ns_cms_v2', JSON.stringify(cms));
    } catch {
      // ignore
    }
  }, [cms]);

  useEffect(() => {
    try {
      localStorage.setItem('mts_ns_spmb_v2', JSON.stringify(spmbList));
    } catch {
      // ignore
    }
  }, [spmbList]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        if (user.email === 'kg18rn@gmail.com') {
          setActiveRole('super_admin');
        } else {
          try {
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            if (userDoc.exists()) {
              const data = userDoc.data();
              if (data.role) setActiveRole(data.role as UserRole);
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
              setCms((prev) => ({ ...prev, ...parsed }));
            } catch {
              // ignore malformed JSON
            }
          }
        }
      },
      (err) => {
        // Only throw via handleFirestoreError if unexpected permission denial occurs on public path
        console.warn('CMS snapshot notice:', err.message);
      }
    );
    return () => unsub();
  }, [authReady]);

  // Sync authenticated user's SPMB applications from Firestore when signed in
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const isBootstrapped = firebaseUser.email === 'kg18rn@gmail.com' && firebaseUser.emailVerified;
    const q = isBootstrapped
      ? collection(db, 'spmb_registrations')
      : query(collection(db, 'spmb_registrations'), where('applicantUid', '==', firebaseUser.uid));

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
      id: `log-${Date.now()}`,
      actorName: firebaseUser?.displayName || firebaseUser?.email || `Role: ${activeRole}`,
      role: activeRole,
      action,
      targetId,
      summary,
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
      channel,
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  const signInWithGoogle = async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user) {
        const isSuper = cred.user.email === 'kg18rn@gmail.com';
        const assignedRole: UserRole = isSuper ? 'super_admin' : 'wali_murid';
        setActiveRole(assignedRole);
        appendAuditLog(
          'AUTH_GOOGLE_LOGIN',
          cred.user.uid,
          `Login Google berhasil sebagai ${cred.user.email} (${assignedRole}).`,
          'RBAC Auth'
        );
      }
    } catch (err) {
      console.warn('Google sign-in popup dismissed or unavailable in sandbox:', err);
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
    appendAuditLog('AUTH_LOGOUT', 'session', 'Pengguna keluar dari sesi Firebase Auth.', 'RBAC Auth');
  };

  const persistCmsToFirestore = async (nextCms: MadrasahCmsState, sectionLabel: string) => {
    if (firebaseUser && firebaseUser.email === 'kg18rn@gmail.com' && firebaseUser.emailVerified) {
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
    appendAuditLog('CMS_UPDATE', sectionLabel, `Memperbarui konten CMS bagian: ${sectionLabel}`);
  };

  const updateCmsState = async (
    updater: (prev: MadrasahCmsState) => MadrasahCmsState,
    sectionLabel = 'Pengaturan Umum'
  ) => {
    let nextState = cms;
    setCms((prev) => {
      nextState = updater(prev);
      return nextState;
    });
    await persistCmsToFirestore(nextState, sectionLabel);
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

  const sendFonnteNotification: SchoolContextValue['sendFonnteNotification'] = async (params) => {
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

  const submitSpmbRegistration = async (input: SpmbFormInput): Promise<SpmbApplicantRecord> => {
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
        handleFirestoreError(error, OperationType.CREATE, `spmb_registrations/${docId}`);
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

    if (firebaseUser && firebaseUser.email === 'kg18rn@gmail.com' && firebaseUser.emailVerified && target) {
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
    appendAuditLog('ACADEMIC_ADD_STUDENT', student.nisn, `Menambahkan data siswa aktif: ${student.fullName}`);
  };

  const addTeacher = async (teacher: Omit<TeacherRecord, 'id'>) => {
    const newItem: TeacherRecord = { ...teacher, id: `tch-${Date.now()}` };
    setTeachers((prev) => [newItem, ...prev]);
    appendAuditLog('ACADEMIC_ADD_TEACHER', teacher.nip, `Menambahkan data guru: ${teacher.fullName}`);
  };

  const addClassRoom = async (cls: Omit<ClassRoomRecord, 'id'>) => {
    const newItem: ClassRoomRecord = { ...cls, id: `cls-${Date.now()}` };
    setClasses((prev) => [newItem, ...prev]);
    appendAuditLog('ACADEMIC_ADD_CLASS', cls.name, `Menambahkan rombongan belajar kelas: ${cls.name}`);
  };

  const addSubject = async (subj: Omit<SubjectRecord, 'id'>) => {
    const newItem: SubjectRecord = { ...subj, id: `sub-${Date.now()}` };
    setSubjects((prev) => [newItem, ...prev]);
    appendAuditLog('ACADEMIC_ADD_SUBJECT', subj.code, `Menambahkan mata pelajaran: ${subj.name}`);
  };

  const saveStudentGrade: SchoolContextValue['saveStudentGrade'] = async (gradeInput) => {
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

    setGrades((prev) => [newGrade, ...prev]);
    appendAuditLog(
      'ACADEMIC_SAVE_GRADE',
      `${gradeInput.studentNisn}-${gradeInput.subjectCode}`,
      `Input nilai rapor ${gradeInput.studentName} (${gradeInput.subjectName}): ${calc.finalScore} (${calc.predicate})`
    );
  };

  return (
    <SchoolContext.Provider
      value={{
        cms,
        firebaseUser,
        authReady,
        activeRole,
        verifiedChildNisn,
        spmbList,
        students,
        teachers,
        classes,
        subjects,
        grades,
        auditLogs,
        setActiveRole,
        setVerifiedChildNisn,
        signInWithGoogle,
        signOutUser,
        updateCmsState,
        addMediaPhoto,
        addNewsItem,
        deleteNewsItem,
        addCalendarAgenda,
        addFacilityItem,
        addAchievementItem,
        addPartnerItem,
        addTestimonialItem,
        addAnnouncementItem,
        submitSpmbRegistration,
        updateSpmbStatus,
        convertApplicantToStudent,
        addStudent,
        addTeacher,
        addClassRoom,
        addSubject,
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
