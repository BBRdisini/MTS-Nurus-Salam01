import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FolderKanban,
  GraduationCap,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageSquareShare,
  Plus,
  Printer,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { ManagedUserAccount, useSchool } from '../context/SchoolContext';
import {
  buildWhatsappChatUrl,
  calculateClassRankings,
  canManageAccountAndPassword,
  canRoleAccessModule,
  formatIslamicWaTemplate,
  PortalModule,
  UserRole,
  validateAccountRegistration,
} from '../utils/schoolLogic';
import { ResilientImage } from './HomePage';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import {
  WhatsappContactModal,
  WhatsappContactTarget,
} from '../components/WhatsappContactModal';

const ROLE_DESCRIPTIONS: Record<UserRole, { label: string; desc: string }> = {
  super_admin: {
    label: 'Super Admin',
    desc: 'Hak akses tertinggi: Mengelola seluruh akun (menyetujui pendaftaran baru, melihat & mengedit password guru/siswa/wali murid), CMS Website, Media Library, SPMB, SIAKAD, Penilaian, dan Fonnte WA Gateway.',
  },
  admin_madrasah: {
    label: 'Admin Madrasah',
    desc: 'Hak akses pengelola madrasah: Mengelola seluruh akun (menyetujui pendaftaran baru, melihat & mengedit password guru/siswa/wali murid), CMS Website, Media Library, SPMB, SIAKAD, dan Penilaian.',
  },
  panitia_spmb: {
    label: 'Panitia SPMB',
    desc: 'Hak akses khusus penerimaan siswa baru: Hanya dapat mengakses Dashboard Panitia SPMB (verifikasi berkas, pembayaran, kelulusan, konversi siswa) dan Media Library.',
  },
  guru: {
    label: 'Guru',
    desc: 'Hak akses tenaga pendidik: Hanya dapat mengakses modul Input Nilai & E-Rapor serta Sistem Akademik (SIAKAD). Tidak dapat melihat manajemen akun atau CMS.',
  },
  siswa: {
    label: 'Siswa',
    desc: 'Hak akses peserta didik: Hanya dapat mengakses Portal Siswa & Wali Murid untuk melihat peringkat kelas dan rapor hasil belajarnya sendiri.',
  },
  wali_murid: {
    label: 'Wali Murid (Orang Tua)',
    desc: 'Hak akses khusus orang tua/wali: Hanya dapat mengakses Portal Siswa & Wali Murid untuk memantau hasil belajar satu kelas berdasarkan ranking dan melihat detail rapor anak didiknya.',
  },
};

const MODULE_TABS: {
  id: PortalModule;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'user_management', label: 'Manajemen Akun & Password', icon: KeyRound },
  { id: 'cms', label: 'CMS Website Dinamis', icon: LayoutDashboard },
  { id: 'media', label: 'Media Library & Galeri', icon: ImageIcon },
  { id: 'spmb_admin', label: 'Dashboard Panitia SPMB', icon: UserCheck },
  { id: 'academic_admin', label: 'Sistem Akademik (SIAKAD)', icon: FolderKanban },
  { id: 'grading', label: 'Input Nilai & E-Rapor', icon: FileSpreadsheet },
  { id: 'student_portal', label: 'Portal Siswa & Wali Murid', icon: GraduationCap },
  { id: 'fonnte_security', label: 'Fonnte WA & Audit Keamanan', icon: ShieldAlert },
];

export const PortalPage: React.FC = () => {
  const {
    cms,
    firebaseUser,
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
    setVerifiedChildNisn,
    loginWithCredentials,
    registerNewAccount,
    approveOrRejectAccount,
    updateUserAccountCredentials,
    logoutPortalAccount,
    deleteUserAccount,
    createApprovedAccountByAdmin,
    signInWithGoogle,
    updateCmsState,
    addMediaPhoto,
    deleteMediaPhoto,
    addNewsItem,
    deleteNewsItem,
    addCalendarAgenda,
    deleteCalendarAgenda,
    addAchievementItem,
    addPartnerItem,
    addTestimonialItem,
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
    recordWhatsappContact,
  } = useSchool();

  const [activeModule, setActiveModule] = useState<PortalModule>('user_management');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // In-app WhatsApp composer modal target
  const [waContactTarget, setWaContactTarget] =
    useState<WhatsappContactTarget | null>(null);

  // Login & Register Account Panel states
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [showRegPw, setShowRegPw] = useState(false);

  const [regFullName, setRegFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regWhatsapp, setRegWhatsapp] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('wali_murid');
  const [regLinkedNisn, setRegLinkedNisn] = useState(students[0]?.nisn || '0128391001');
  const [showAdminAddAccountForm, setShowAdminAddAccountForm] = useState(false);

  // Password visibility & edit states for Super Admin & Admin Madrasah
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [editingAccount, setEditingAccount] = useState<ManagedUserAccount | null>(null);
  const [editPasswordInput, setEditPasswordInput] = useState('');
  const [editWhatsappInput, setEditWhatsappInput] = useState('');
  const [editRoleInput, setEditRoleInput] = useState<UserRole>('guru');
  const [editLinkedNisnInput, setEditLinkedNisnInput] = useState('');
  const [accountFilterRole, setAccountFilterRole] = useState<string>('ALL');

  // Wali Murid / Student Portal class ranking & detail states
  const [selectedRankingClass, setSelectedRankingClass] = useState('VII-A');

  // CMS Sub-form states
  const [heroHeadline, setHeroHeadline] = useState(cms.hero.headline);
  const [heroDesc, setHeroDesc] = useState(cms.hero.description);
  const [visionText, setVisionText] = useState(cms.visionMission.visionText);
  const [youtubeEmbedUrl, setYoutubeEmbedUrl] = useState(cms.videoProfile.youtubeEmbedUrl);
  const [foundedYearInput, setFoundedYearInput] = useState(
    cms.statistics[0]?.numericValue ? String(cms.statistics[0].numericValue) : ''
  );
  const [studentCountInput, setStudentCountInput] = useState(
    cms.statistics[1]?.numericValue ? String(cms.statistics[1].numericValue) : ''
  );
  const [teacherCountInput, setTeacherCountInput] = useState(
    cms.statistics[2]?.numericValue ? String(cms.statistics[2].numericValue) : ''
  );

  // News creation form
  const [newNewsTitle, setNewNewsTitle] = useState('');
  const [newNewsCategory, setNewNewsCategory] = useState('Kegiatan Madrasah');
  const [newNewsSummary, setNewNewsSummary] = useState('');

  // Agenda creation form
  const [newAgendaTitle, setNewAgendaTitle] = useState('');
  const [newAgendaDate, setNewAgendaDate] = useState('2026-12-05');
  const [newAgendaType, setNewAgendaType] = useState<
    'akademik' | 'spmb' | 'keislaman' | 'kegiatan'
  >('akademik');

  // Partner / Achievement / Testimonial quick add
  const [newPartnerName, setNewPartnerName] = useState('');
  const [newPartnerCategory, setNewPartnerCategory] = useState('Mitra Pendidikan');
  const [newAchTitle, setNewAchTitle] = useState('');
  const [newAchLevel, setNewAchLevel] = useState('Kabupaten Kudus');
  const [newTestiName, setNewTestiName] = useState('');
  const [newTestiRole] = useState('Wali Murid Kelas VII');
  const [newTestiQuote, setNewTestiQuote] = useState('');

  // Media upload state
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaCategory, setMediaCategory] = useState('Dokumentasi Kegiatan');
  const [mediaCaption, setMediaCaption] = useState('');
  const [mediaUrlInput, setMediaUrlInput] = useState(cms.gallery[0]?.url || '');

  // Academic SIAKAD search, filter & menu modal states
  const [studentSearch, setStudentSearch] = useState('');
  const [studentClassFilter, setStudentClassFilter] = useState('ALL');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [subjectSearch, setSubjectSearch] = useState('');
  const [subjectCategoryFilter, setSubjectCategoryFilter] = useState('ALL');

  const [studentMenuOpen, setStudentMenuOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [stuFullName, setStuFullName] = useState('');
  const [stuNisn, setStuNisn] = useState('');
  const [stuGender, setStuGender] = useState<'L' | 'P'>('L');
  const [stuClassName, setStuClassName] = useState(classes[0]?.name || 'VII-A');
  const [stuAcademicYear, setStuAcademicYear] = useState('2027/2028');
  const [stuParentName, setStuParentName] = useState('');
  const [stuWhatsapp, setStuWhatsapp] = useState('');
  const [stuStatus, setStuStatus] = useState<'Aktif' | 'Alumni' | 'Mutasi'>('Aktif');

  const [teacherMenuOpen, setTeacherMenuOpen] = useState(false);
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [tchNip, setTchNip] = useState('');
  const [tchFullName, setTchFullName] = useState('');
  const [tchSubject, setTchSubject] = useState('');
  const [tchRoleTitle, setTchRoleTitle] = useState('Guru Mata Pelajaran');
  const [tchPhone, setTchPhone] = useState('+06282326110578');

  const [subjectMenuOpen, setSubjectMenuOpen] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [subjCode, setSubjCode] = useState('');
  const [subjName, setSubjName] = useState('');
  const [subjCategory, setSubjCategory] = useState<
    'Keislaman' | 'Akademik Umum' | 'Teknologi & Bahasa' | 'Muatan Lokal'
  >('Keislaman');
  const [subjKkm, setSubjKkm] = useState(75);
  const [subjCurriculumFormat, setSubjCurriculumFormat] = useState(
    'Kurikulum Madrasah Terpadu (25% Tugas, 25% UTS, 30% UAS, 20% Praktik)'
  );

  const [classMenuOpen, setClassMenuOpen] = useState(false);
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [clsName, setClsName] = useState('');
  const [clsGradeLevel, setClsGradeLevel] = useState<'VII' | 'VIII' | 'IX'>('VII');
  const [clsHomeroomTeacher, setClsHomeroomTeacher] = useState(
    teachers[0]?.fullName || ''
  );
  const [clsAcademicYear, setClsAcademicYear] = useState('2027/2028');
  const [clsScheduleSummary, setClsScheduleSummary] = useState('');

  // Grading input state
  const [gradeStudentNisn, setGradeStudentNisn] = useState(
    students[0]?.nisn || '0128391001'
  );
  const [gradeSubjectCode, setGradeSubjectCode] = useState(
    subjects[0]?.code || 'PAI-QH'
  );
  const [scoreTugas, setScoreTugas] = useState(88);
  const [scoreUts, setScoreUts] = useState(86);
  const [scoreUas, setScoreUas] = useState(90);
  const [scorePraktik, setScorePraktik] = useState(92);

  // Fonnte test state
  const [fonnteTargetPhone, setFonnteTargetPhone] = useState('082326110578');
  const [fonnteRecipient, setFonnteRecipient] = useState(
    'Wali Murid MTs NU NURUSSALAM KUDUS'
  );
  const [lastFonntePreview, setLastFonntePreview] = useState('');

  // Filter ONLY the modules allowed for the logged-in user's role
  const allowedModuleTabs = useMemo(
    () =>
      MODULE_TABS.filter((tab) =>
        canRoleAccessModule(activeRole, tab.id, activeApprovalStatus)
      ),
    [activeRole, activeApprovalStatus]
  );

  // Auto-switch to the first allowed module when activeRole or activeApprovalStatus changes
  useEffect(() => {
    if (
      loggedInAccount &&
      activeApprovalStatus === 'approved' &&
      !canRoleAccessModule(activeRole, activeModule, activeApprovalStatus)
    ) {
      if (allowedModuleTabs.length > 0) {
        setActiveModule(allowedModuleTabs[0].id);
      }
    }
  }, [loggedInAccount, activeRole, activeModule, activeApprovalStatus, allowedModuleTabs]);

  const showToast = (msg: string) => {
    setErrorMessage(null);
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  };

  const showError = (msg: string) => {
    setToastMessage(null);
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(null), 5000);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginIdentifier.trim() || !loginPassword) {
      showError('Username/Email dan Password wajib diisi.');
      return;
    }
    const res = loginWithCredentials(loginIdentifier, loginPassword);
    if (res.ok) {
      showToast(res.message);
      setLoginPassword('');
    } else {
      showError(res.message);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateAccountRegistration({
      fullName: regFullName,
      username: regUsername,
      email: regEmail,
      whatsapp: regWhatsapp,
      password: regPassword,
      role: regRole,
      linkedNisn:
        regRole === 'siswa' || regRole === 'wali_murid' ? regLinkedNisn : undefined,
    });

    if (!validation.valid) {
      const firstErr = Object.values(validation.errors)[0];
      showError(firstErr || 'Periksa kembali data pendaftaran akun.');
      return;
    }

    const res = registerNewAccount({
      fullName: regFullName,
      username: regUsername,
      email: regEmail,
      whatsapp: regWhatsapp,
      password: regPassword,
      role: regRole,
      linkedNisn:
        regRole === 'siswa' || regRole === 'wali_murid' ? regLinkedNisn : undefined,
    });

    if (res.ok) {
      showToast(res.message);
      setRegFullName('');
      setRegUsername('');
      setRegEmail('');
      setRegWhatsapp('');
      setRegPassword('');
    } else {
      showError(res.message);
    }
  };

  const toggleRevealPassword = (accountId: string) => {
    setRevealedPasswords((prev) => ({
      ...prev,
      [accountId]: !prev[accountId],
    }));
  };

  const openEditAccountModal = (acc: ManagedUserAccount) => {
    setEditingAccount(acc);
    setEditPasswordInput(acc.password);
    setEditWhatsappInput(acc.whatsapp || '+06282326110578');
    setEditRoleInput(acc.role);
    setEditLinkedNisnInput(acc.linkedNisn || students[0]?.nisn || '0128391001');
  };

  const handleSaveAccountCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;

    const res = updateUserAccountCredentials({
      accountId: editingAccount.id,
      newPassword: editPasswordInput,
      newWhatsapp: editWhatsappInput,
      newRole: editRoleInput,
      newLinkedNisn:
        editRoleInput === 'siswa' || editRoleInput === 'wali_murid'
          ? editLinkedNisnInput
          : undefined,
    });

    if (res.ok) {
      showToast(res.message);
      setEditingAccount(null);
    } else {
      showError(res.message);
    }
  };

  const handleSaveCoreCms = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateCmsState((prev) => {
      const nextStats = prev.statistics.map((st, idx) => {
        if (idx === 0) {
          return {
            ...st,
            numericValue: foundedYearInput.trim() ? Number(foundedYearInput) : null,
          };
        }
        if (idx === 1) {
          return {
            ...st,
            numericValue: studentCountInput.trim() ? Number(studentCountInput) : null,
          };
        }
        if (idx === 2) {
          return {
            ...st,
            numericValue: teacherCountInput.trim() ? Number(teacherCountInput) : null,
          };
        }
        return st;
      });

      return {
        ...prev,
        hero: {
          ...prev.hero,
          headline: heroHeadline.trim() || prev.hero.headline,
          description: heroDesc.trim() || prev.hero.description,
        },
        visionMission: {
          ...prev.visionMission,
          visionText: visionText.trim() || prev.visionMission.visionText,
          isPlaceholder: false,
        },
        videoProfile: {
          ...prev.videoProfile,
          youtubeEmbedUrl: youtubeEmbedUrl.trim(),
        },
        statistics: nextStats,
      };
    }, 'Hero, Visi & Statistik Utama');
    showToast('Perubahan CMS berhasil disimpan dan disinkronkan ke Beranda Publik.');
  };

  const handleAddNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNewsTitle.trim()) {
      showError('Mohon isi Judul Berita Baru terlebih dahulu.');
      return;
    }
    await addNewsItem({
      title: newNewsTitle.trim(),
      category: newNewsCategory,
      summary: newNewsSummary.trim() || newNewsTitle.trim(),
      content: newNewsSummary.trim() || newNewsTitle.trim(),
      imageUrl: cms.gallery[0]?.url || '',
      isFeatured: false,
      status: 'published',
    });
    setNewNewsTitle('');
    setNewNewsSummary('');
    showToast('Berita baru berhasil dipublikasikan ke Beranda.');
  };

  const handleAddAgenda = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgendaTitle.trim()) {
      showError('Mohon isi Nama Kegiatan / Agenda Kalender terlebih dahulu.');
      return;
    }
    await addCalendarAgenda({
      title: newAgendaTitle.trim(),
      date: newAgendaDate,
      type: newAgendaType,
      description: `Agenda resmi MTs NU NURUSSALAM KUDUS (${newAgendaType.toUpperCase()})`,
    });
    setNewAgendaTitle('');
    showToast('Agenda Kalender Pendidikan berhasil ditambahkan.');
  };

  const handleMediaFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMediaUrlInput(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddPhotoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaTitle.trim()) {
      showError('Mohon isi Judul Foto / Dokumentasi terlebih dahulu.');
      return;
    }
    await addMediaPhoto({
      title: mediaTitle.trim(),
      category: mediaCategory,
      caption: mediaCaption.trim() || mediaTitle.trim(),
      url: mediaUrlInput.trim() || cms.gallery[0]?.url || '',
    });
    setMediaTitle('');
    setMediaCaption('');
    showToast('Foto berhasil ditambahkan ke Media Library & Galeri Kegiatan.');
  };

  const handleDownloadStudentReportTxt = () => {
    if (!verifiedStudent) return;
    const lines = [
      '====================================================================',
      'LAPORAN CAPAIAN HASIL BELAJAR (E-RAPOR DIGITAL)',
      'MTs NU NURUSSALAM KUDUS (NPSN: 20364157 · Akreditasi A)',
      'JL. RAYA BESITO NO. 47 A RT. 4 RW. V, Kec. Gebog, Kab. Kudus, Prov. Jawa Tengah',
      '====================================================================',
      `Nama Siswa      : ${verifiedStudent.fullName}`,
      `NISN            : ${verifiedStudent.nisn}`,
      `Kelas           : Kelas ${verifiedStudent.className}`,
      `Orang Tua / Wali: ${verifiedStudent.parentName}`,
      `Peringkat Kelas : Ranking #${verifiedStudentRanking?.rank || '-'} dari ${classRankings.length} Siswa`,
      `Rata-Rata Nilai : ${verifiedStudentRanking?.averageScore || 0} (Predikat ${verifiedStudentRanking?.predicate || '-'})`,
      '--------------------------------------------------------------------',
      'RINCIAN NILAI MATA PELAJARAN:',
      ...verifiedStudentGrades.map(
        (g) =>
          `- [${g.subjectCode}] ${g.subjectName}: Tugas=${g.tugas}, UTS=${g.uts}, UAS=${g.uas}, Praktik=${g.praktik} => Nilai Akhir: ${g.finalScore} (${g.predicate}) | ${g.description}`
      ),
      '====================================================================',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rapor-${verifiedStudent.nisn}-${verifiedStudent.fullName.replace(/\s+/g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Transkrip E-Rapor ${verifiedStudent.fullName} berhasil diunduh.`);
  };

  const handleGradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((s) => s.nisn === gradeStudentNisn) || students[0];
    const subj = subjects.find((s) => s.code === gradeSubjectCode) || subjects[0];
    if (!stu || !subj) return;

    await saveStudentGrade({
      studentNisn: stu.nisn,
      studentName: stu.fullName,
      className: stu.className,
      subjectCode: subj.code,
      subjectName: subj.name,
      semester: 'Ganjil 2027/2028',
      tugas: Number(scoreTugas),
      uts: Number(scoreUts),
      uas: Number(scoreUas),
      praktik: Number(scorePraktik),
      attendanceHadir: 114,
      attendanceIzin: 1,
      attendanceSakit: 0,
    });
    showToast(`Nilai E-Rapor untuk ${stu.fullName} (${subj.name}) berhasil disimpan.`);
  };

  // Pending accounts count for badge
  const pendingAccounts = useMemo(
    () => userAccounts.filter((acc) => acc.approvalStatus === 'pending'),
    [userAccounts]
  );

  const filteredAccounts = useMemo(() => {
    if (accountFilterRole === 'ALL') return userAccounts;
    return userAccounts.filter((acc) => acc.role === accountFilterRole);
  }, [userAccounts, accountFilterRole]);

  // Class Ranking Calculation for Wali Murid & Siswa
  const classRankings = useMemo(
    () => calculateClassRankings(students, grades, selectedRankingClass),
    [students, grades, selectedRankingClass]
  );

  const classAverageScore = useMemo(() => {
    if (classRankings.length === 0) return 0;
    const sum = classRankings.reduce((acc, r) => acc + r.averageScore, 0);
    return Math.round((sum / classRankings.length) * 10) / 10;
  }, [classRankings]);

  // Own child / verified student
  const ownChildNisn = loggedInAccount?.linkedNisn || verifiedChildNisn;
  const verifiedStudent =
    students.find((s) => s.nisn === verifiedChildNisn) || students[0];
  const verifiedStudentRanking = classRankings.find(
    (r) => r.nisn === (verifiedStudent?.nisn || '')
  );
  const verifiedStudentGrades = grades.filter(
    (g) => g.studentNisn === (verifiedStudent?.nisn || '')
  );

  // ============================================================================
  // GATE 1: DEDICATED LOGIN & NEW ACCOUNT REGISTRATION SCREEN WHEN NOT LOGGED IN
  // ============================================================================
  if (!loggedInAccount) {
    return (
      <div className="min-h-screen bg-[#F5F7F5] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {toastMessage && (
            <div
              role="status"
              className="bg-[#087A48] text-white px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toastMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="bg-red-700 text-white px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm"
            >
              <XCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            {/* Top Banner */}
            <div className="bg-[#064D32] text-white p-6 sm:p-8 border-b border-white/10">
              <p className="text-xs font-bold text-[#C8A44D] tracking-wide uppercase">
                PORTAL SISTEM INFORMASI TERINTEGRASI · RBAC 6-ROLE
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white mt-1">
                Login Portal MTs NU NURUSSALAM KUDUS
              </h1>
              <p className="text-xs sm:text-sm text-white/85 mt-1 leading-relaxed">
                Silakan masuk menggunakan akun resmi Anda. Setiap pengguna hanya dapat melihat dan mengakses menu sesuai hak aksesnya masing-masing (Super Admin, Admin Madrasah, Panitia SPMB, Guru, Siswa, atau Wali Murid).
              </p>
            </div>

            {/* Tab Switcher: Login vs Register New Account */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAuthTab('login')}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      authTab === 'login'
                        ? 'bg-[#087A48] text-white'
                        : 'bg-[#F5F7F5] text-[#102B3F] border border-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Masuk Akun Terdaftar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAuthTab('register')}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      authTab === 'register'
                        ? 'bg-[#087A48] text-white'
                        : 'bg-[#F5F7F5] text-[#102B3F] border border-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Daftar Akun Baru (Pending Approval)</span>
                  </button>
                </div>

                {!firebaseUser && (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await signInWithGoogle();
                      if (res.ok) showToast(res.message);
                      else showError(res.message);
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-[#102B3F] bg-[#F5F7F5] hover:bg-slate-200 border border-slate-300 rounded-xl cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5 text-[#087A48]" />
                    <span>Login via Google Auth</span>
                  </button>
                )}
              </div>

              {authTab === 'login' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  {/* Manual Credential Login Form */}
                  <form
                    onSubmit={handleLoginSubmit}
                    className="lg:col-span-6 space-y-4 bg-[#F5F7F5] p-6 rounded-2xl border border-slate-200"
                  >
                    <h2 className="text-sm font-extrabold text-[#102B3F]">
                      Masuk dengan Username / Email &amp; Password
                    </h2>

                    <div>
                      <label
                        htmlFor="portal-login-id"
                        className="block text-xs font-bold text-[#102B3F] mb-1.5"
                      >
                        Username atau Email *
                      </label>
                      <input
                        id="portal-login-id"
                        type="text"
                        required
                        value={loginIdentifier}
                        onChange={(e) => setLoginIdentifier(e.target.value)}
                        placeholder="Masukkan username atau email..."
                        className="w-full px-3.5 py-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="portal-login-pw"
                          className="block text-xs font-bold text-[#102B3F]"
                        >
                          Password *
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowLoginPw((v) => !v)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#087A48] hover:underline cursor-pointer"
                        >
                          {showLoginPw ? (
                            <>
                              <EyeOff className="w-3 h-3" />
                              <span>Sembunyikan</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3 h-3" />
                              <span>Lihat Password</span>
                            </>
                          )}
                        </button>
                      </div>
                      <input
                        id="portal-login-pw"
                        type={showLoginPw ? 'text' : 'password'}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Masukkan password..."
                        className="w-full px-3.5 py-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#087A48]"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer transition-colors"
                    >
                      Masuk ke Portal MTs NU NURUSSALAM KUDUS
                    </button>
                  </form>

                  {/* Quick-Fill Account List for Testing Each Role's Distinct Permissions */}
                  <div className="lg:col-span-6 space-y-3">
                    <div>
                      <h3 className="text-xs font-extrabold text-[#102B3F] uppercase tracking-wider">
                        Pilih Akun Resmi untuk Uji Login Sesuai Hak Akses:
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Klik salah satu akun di bawah untuk masuk langsung dan melihat pembatasan hak akses masing-masing role (misal: Wali Murid hanya melihat hasil belajar kelas &amp; anaknya, tidak bisa melihat akun guru/admin).
                      </p>
                    </div>

                    <div className="space-y-2">
                      {[
                        {
                          label: 'Wali Murid (Orang Tua M. Zidan)',
                          username: 'wali.syafii',
                          pw: 'WaliZidan2027',
                          desc: 'Hanya melihat Peringkat Kelas VII-A & Detail Rapor Anaknya',
                        },
                        {
                          label: 'Siswa Kelas VII-A (Aisyah Nurul Izzah)',
                          username: 'siswa.aisyah',
                          pw: 'SiswaAisyah02',
                          desc: 'Hanya melihat Portal Akademik & Rapor Digital Siswa',
                        },
                        {
                          label: 'Guru Mata Pelajaran (Ust. H. M. Arifin)',
                          username: 'guru.arifin',
                          pw: 'GuruArifin27',
                          desc: 'Hanya mengakses Input Nilai E-Rapor & Data Akademik',
                        },
                        {
                          label: 'Panitia SPMB 2027/2028',
                          username: 'panitia.spmb',
                          pw: 'SpmbNs2027!',
                          desc: 'Hanya mengakses Verifikasi Pendaftar SPMB & Media',
                        },
                        {
                          label: 'Admin Madrasah (Tata Usaha)',
                          username: 'admin.madrasah',
                          pw: 'AdminNs2027!',
                          desc: 'Mengelola semua akun (lihat/edit password), CMS, SPMB & SIAKAD',
                        },
                        {
                          label: 'Super Admin MTs NU NURUSSALAM KUDUS',
                          username: 'superadmin',
                          pw: 'SuperAdmin2027!',
                          desc: 'Akses penuh seluruh modul, manajemen akun/password & Fonnte',
                        },
                        {
                          label: 'Akun Baru Status PENDING (Bpk. H. Mulyono)',
                          username: 'wali.mulyono',
                          pw: 'WaliFaiz2027',
                          desc: 'Uji tampilan akun baru yang menunggu persetujuan Admin',
                        },
                      ].map((demo) => (
                        <button
                          key={demo.username}
                          type="button"
                          onClick={() => {
                            const res = loginWithCredentials(demo.username, demo.pw);
                            if (res.ok) showToast(res.message);
                            else showError(res.message);
                          }}
                          className="w-full p-3 rounded-xl border border-slate-200 bg-white hover:border-[#087A48] hover:bg-[#F5F7F5] text-left transition-colors flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div>
                            <div className="text-xs font-bold text-[#102B3F]">
                              {demo.label}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {demo.desc}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-mono-tabular text-[11px] font-bold text-[#087A48] block">
                              {demo.username}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400">
                              Masuk →
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                /* REGISTER NEW ACCOUNT FORM (ENTERS PENDING STATE) */
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    <strong>Persetujuan Akun Baru (Pending Approval):</strong> Setiap akun
                    baru yang didaftarkan pada halaman ini otomatis berstatus{' '}
                    <strong>PENDING</strong> dan tidak dapat mengakses data internal
                    sebelum disetujui oleh <strong>Super Admin</strong> atau{' '}
                    <strong>Admin Madrasah</strong>.
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label
                        htmlFor="reg-fullname"
                        className="block text-xs font-bold text-[#102B3F] mb-1"
                      >
                        Nama Lengkap Pengguna *
                      </label>
                      <input
                        id="reg-fullname"
                        type="text"
                        required
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        placeholder="Contoh: Bpk. H. Lukman Hakim"
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-username"
                        className="block text-xs font-bold text-[#102B3F] mb-1"
                      >
                        Username Login *
                      </label>
                      <input
                        id="reg-username"
                        type="text"
                        required
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value)}
                        placeholder="Contoh: wali.nabila"
                        className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block text-xs font-bold text-[#102B3F] mb-1"
                      >
                        Alamat Email *
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="lukman@wali.mtsnurussalam.sch.id"
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-whatsapp"
                        className="flex items-center gap-1.5 text-xs font-bold text-[#102B3F] mb-1"
                      >
                        <WhatsAppIcon className="w-3.5 h-3.5 text-[#16A34A]" />
                        <span>No. WhatsApp Aktif (Wajib) *</span>
                      </label>
                      <input
                        id="reg-whatsapp"
                        type="tel"
                        required
                        value={regWhatsapp}
                        onChange={(e) => setRegWhatsapp(e.target.value)}
                        placeholder="Contoh: 082326110578"
                        className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor="reg-password"
                          className="block text-xs font-bold text-[#102B3F]"
                        >
                          Password Baru (Min. 6 Karakter) *
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowRegPw((v) => !v)}
                          className="text-[11px] font-bold text-[#087A48] hover:underline cursor-pointer"
                        >
                          {showRegPw ? 'Sembunyikan' : 'Lihat'}
                        </button>
                      </div>
                      <input
                        id="reg-password"
                        type={showRegPw ? 'text' : 'password'}
                        required
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Minimal 6 karakter..."
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-role"
                        className="block text-xs font-bold text-[#102B3F] mb-1"
                      >
                        Pilih Peran / Hak Akses (Role) *
                      </label>
                      <select
                        id="reg-role"
                        value={regRole}
                        onChange={(e) => setRegRole(e.target.value as UserRole)}
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      >
                        <option value="wali_murid">Wali Murid (Orang Tua)</option>
                        <option value="siswa">Siswa</option>
                        <option value="guru">Guru Mata Pelajaran / Wali Kelas</option>
                        <option value="panitia_spmb">Panitia SPMB</option>
                        <option value="admin_madrasah">Admin Madrasah</option>
                      </select>
                    </div>

                    {(regRole === 'wali_murid' || regRole === 'siswa') && (
                      <div>
                        <label
                          htmlFor="reg-linked-nisn"
                          className="block text-xs font-bold text-[#102B3F] mb-1"
                        >
                          Hubungkan dengan Anak Didik / Siswa (NISN) *
                        </label>
                        <select
                          id="reg-linked-nisn"
                          value={regLinkedNisn}
                          onChange={(e) => setRegLinkedNisn(e.target.value)}
                          className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                        >
                          {students.map((s) => (
                            <option key={s.id} value={s.nisn}>
                              {s.fullName} — Kelas {s.className} (NISN: {s.nisn})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRegFullName('Bpk. H. Lukman Hakim (Wali Nabila)');
                        setRegUsername('wali.nabila');
                        setRegEmail('lukman@wali.mtsnurussalam.sch.id');
                        setRegWhatsapp('082326110578');
                        setRegPassword('WaliNabila27');
                        setRegRole('wali_murid');
                        setRegLinkedNisn('0128391004');
                        showToast('Contoh data pendaftaran akun baru berhasil diisi.');
                      }}
                      className="px-3.5 py-2 text-xs font-bold text-[#087A48] bg-[#F5F7F5] hover:bg-slate-200 border border-[#087A48]/30 rounded-lg cursor-pointer"
                    >
                      Isi Contoh Data Akun Baru
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Daftar Akun Baru (Menunggu Persetujuan Admin)</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Bantuan Verifikasi & Kontak Resmi WhatsApp Admin */}
              <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <p className="text-slate-600">
                  Butuh percepatan persetujuan akun atau bantuan akses Portal? Hubungi WhatsApp Resmi Admin Madrasah:{' '}
                  <strong className="font-mono-tabular text-[#102B3F]">
                    {cms.topBar.whatsappDisplay}
                  </strong>
                </p>
                <a
                  href={buildWhatsappChatUrl(
                    cms.topBar.whatsappDisplay,
                    formatIslamicWaTemplate('contact_admin', {
                      recipientName: 'Admin MTs NU NURUSSALAM KUDUS',
                      senderName: regFullName || loginIdentifier || 'Calon Pengguna Portal',
                    })
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-xl shrink-0 transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4 text-white" />
                  <span>Hubungi Admin ({cms.topBar.whatsappDisplay})</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // GATE 2: AUTHENTICATED PORTAL WORKSPACE (STRICTLY SCOPED TO LOGGED-IN ROLE)
  // ============================================================================
  const currentRoleInfo = ROLE_DESCRIPTIONS[activeRole];

  return (
    <div className="min-h-screen bg-[#F5F7F5] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Authenticated User Header — Shows ONLY the logged-in account's own role and logout button */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs no-print">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold text-[#087A48] uppercase tracking-wider">
                  PORTAL MTs NU NURUSSALAM KUDUS · HAK AKSES: {currentRoleInfo.label.toUpperCase()}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#102B3F]">
                Selamat Datang, {loggedInAccount.fullName}
              </h1>
              <p className="text-xs text-slate-600">
                Username:{' '}
                <strong className="font-mono-tabular text-[#102B3F]">
                  {loggedInAccount.username}
                </strong>{' '}
                · Role:{' '}
                <strong className="text-[#087A48]">{currentRoleInfo.label}</strong> ·
                Status Akun:{' '}
                <strong
                  className={`uppercase ${
                    activeApprovalStatus === 'approved'
                      ? 'text-[#087A48]'
                      : activeApprovalStatus === 'pending'
                      ? 'text-amber-700'
                      : 'text-red-700'
                  }`}
                >
                  {activeApprovalStatus}
                </strong>
                {loggedInAccount.linkedNisn && (
                  <>
                    {' '}
                    · NISN Terhubung:{' '}
                    <strong className="font-mono-tabular text-[#102B3F]">
                      {loggedInAccount.linkedNisn}
                    </strong>
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  logoutPortalAccount();
                  setAuthTab('login');
                  showToast('Anda telah keluar dari sesi Portal MTs NU NURUSSALAM KUDUS.');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl cursor-pointer transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar / Ganti Akun Login</span>
              </button>
            </div>
          </div>
        </div>

        {toastMessage && (
          <div
            role="status"
            className="bg-[#087A48] text-white px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm no-print"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="bg-red-700 text-white px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm no-print"
          >
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* PENDING APPROVAL SCREEN: Shown when a newly registered or pending account logs in */}
        {activeApprovalStatus !== 'approved' ? (
          <div className="bg-white border-2 border-[#C8A44D] rounded-2xl p-8 text-center max-w-3xl mx-auto space-y-5 shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
              <Clock className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
                STATUS AKUN: {activeApprovalStatus.toUpperCase()} — MENUNGGU PERSETUJUAN
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#102B3F]">
                Akun Baru Anda Sedang Menunggu Persetujuan Super Admin atau Admin Madrasah
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
                Demi keamanan data akademik siswa, guru, dan wali murid MTs NU NURUSSALAM
                KUDUS, setiap pendaftaran akun baru berstatus <strong>Pending</strong> dan
                tidak dapat membuka modul internal sebelum disetujui oleh{' '}
                <strong>Super Admin</strong> atau <strong>Admin Madrasah</strong>.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F5F7F5] border border-slate-200 text-left text-xs grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto">
              <div>
                <span className="text-slate-500 block">Nama Lengkap</span>
                <strong className="text-[#102B3F]">{loggedInAccount.fullName}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Username / Email</span>
                <strong className="font-mono-tabular text-[#102B3F]">
                  {loggedInAccount.username} ({loggedInAccount.email})
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">No. WhatsApp Aktif</span>
                <strong className="font-mono-tabular text-[#16A34A] inline-flex items-center gap-1">
                  <WhatsAppIcon className="w-3.5 h-3.5" />
                  <span>{loggedInAccount.whatsapp}</span>
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Hak Akses Diajukan</span>
                <strong className="text-[#087A48]">{currentRoleInfo.label}</strong>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500 block">Tanggal Pendaftaran</span>
                <strong className="font-mono-tabular text-[#102B3F]">
                  {loggedInAccount.createdAt}
                </strong>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <a
                href={buildWhatsappChatUrl(
                  cms.topBar.whatsappDisplay,
                  formatIslamicWaTemplate('contact_admin', {
                    recipientName: 'Admin MTs NU NURUSSALAM KUDUS',
                    senderName: `${loggedInAccount.fullName} (${loggedInAccount.username})`,
                  })
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-xl transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4 text-white" />
                <span>Konfirmasi ke WA Admin ({cms.topBar.whatsappDisplay})</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  logoutPortalAccount();
                  setAuthTab('login');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-xl cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar &amp; Kembali ke Halaman Login</span>
              </button>
            </div>
          </div>
        ) : (
          /* Workspace Layout: Left Module Navigation (ONLY ALLOWED MODULES) + Main Content */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Sidebar Modules — Strictly renders ONLY modules permitted for activeRole */}
            <aside className="lg:col-span-3 space-y-3 no-print">
              <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-1">
                <div className="px-3 py-1.5 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                  Menu Hak Akses ({allowedModuleTabs.length})
                </div>
                {allowedModuleTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isCurrent = activeModule === tab.id;
                  const showPendingCount =
                    tab.id === 'user_management' && pendingAccounts.length > 0;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveModule(tab.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#087A48] text-white'
                          : 'text-[#102B3F] hover:bg-[#F5F7F5]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-left">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{tab.label}</span>
                      </span>
                      {showPendingCount && (
                        <span
                          className={`font-mono-tabular text-[11px] font-extrabold px-1.5 py-0.5 rounded ${
                            isCurrent
                              ? 'bg-[#C8A44D] text-[#102B3F]'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {pendingAccounts.length}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Hak Akses Role Information Card */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
                <div className="font-extrabold text-[#102B3F] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#087A48]" />
                  <span>Hak Akses Anda: {currentRoleInfo.label}</span>
                </div>
                <p className="text-slate-600 leading-relaxed">{currentRoleInfo.desc}</p>
              </div>
            </aside>

            {/* Main Workspace Panel */}
            <main className="lg:col-span-9 space-y-6">
              {/* MODULE 0: MANAJEMEN AKUN, PERSETUJUAN PENDING & EDIT PASSWORD (ONLY SUPER ADMIN & ADMIN) */}
              {activeModule === 'user_management' &&
                canRoleAccessModule(
                  activeRole,
                  'user_management',
                  activeApprovalStatus
                ) && (
                  <div className="space-y-6">
                    {/* Pending Approval Queue */}
                    <div className="bg-white border-2 border-[#C8A44D] rounded-2xl p-6 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                        <div>
                          <p className="text-xs font-extrabold text-amber-800 uppercase">
                            ANTRIAN PERSETUJUAN AKUN BARU ({pendingAccounts.length} PENDING)
                          </p>
                          <h2 className="text-base font-extrabold text-[#102B3F]">
                            Persetujuan Pendaftaran Akun Baru oleh Super Admin / Admin Madrasah
                          </h2>
                          <p className="text-xs text-slate-500">
                            Akun baru yang mendaftar berada dalam status Pending sampai disetujui oleh Super Admin atau Admin.
                          </p>
                        </div>
                      </div>

                      {pendingAccounts.length === 0 ? (
                        <div className="p-4 rounded-xl bg-[#F5F7F5] text-xs text-slate-600 flex items-center justify-between">
                          <span>
                            Seluruh permohonan akun baru telah diproses. Tidak ada akun yang
                            menunggu persetujuan.
                          </span>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 text-slate-500">
                                <th className="py-2.5 px-3 font-bold">Nama Lengkap</th>
                                <th className="py-2.5 px-3 font-bold">
                                  Username, Email &amp; WhatsApp
                                </th>
                                <th className="py-2.5 px-3 font-bold">Role Diajukan</th>
                                <th className="py-2.5 px-3 font-bold">Password</th>
                                <th className="py-2.5 px-3 font-bold text-right">
                                  Keputusan Super Admin / Admin
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200/70">
                              {pendingAccounts.map((acc) => (
                                <tr key={acc.id} className="bg-amber-50/40">
                                  <td className="py-3 px-3">
                                    <div className="font-bold text-[#102B3F]">
                                      {acc.fullName}
                                    </div>
                                    <div className="text-[11px] text-slate-500">
                                      {acc.notes}
                                    </div>
                                  </td>
                                  <td className="py-3 px-3">
                                    <div className="font-mono-tabular font-bold text-[#087A48]">
                                      {acc.username}
                                    </div>
                                    <div className="text-slate-500">{acc.email}</div>
                                    <div className="font-mono-tabular text-[11px] font-bold text-[#16A34A] flex items-center gap-1 mt-0.5">
                                      <WhatsAppIcon className="w-3 h-3 shrink-0" />
                                      <span>{acc.whatsapp}</span>
                                    </div>
                                  </td>
                                  <td className="py-3 px-3 font-bold text-[#102B3F]">
                                    {ROLE_DESCRIPTIONS[acc.role].label}
                                    {acc.linkedNisn && (
                                      <div className="font-mono-tabular text-[11px] text-slate-500">
                                        NISN: {acc.linkedNisn}
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-3 px-3 font-mono-tabular">
                                    <div className="flex items-center gap-1.5">
                                      <span>
                                        {revealedPasswords[acc.id]
                                          ? acc.password
                                          : '••••••••'}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => toggleRevealPassword(acc.id)}
                                        aria-label={`Lihat password ${acc.username}`}
                                        className="p-1 text-slate-500 hover:text-[#102B3F] cursor-pointer"
                                      >
                                        {revealedPasswords[acc.id] ? (
                                          <EyeOff className="w-3.5 h-3.5" />
                                        ) : (
                                          <Eye className="w-3.5 h-3.5" />
                                        )}
                                      </button>
                                    </div>
                                  </td>
                                  <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setWaContactTarget({
                                          recipientName: acc.fullName,
                                          recipientRoleLabel:
                                            ROLE_DESCRIPTIONS[acc.role].label,
                                          phone: acc.whatsapp,
                                          defaultTemplateId: 'account_verification',
                                        })
                                      }
                                      aria-label={`Hubungi WhatsApp ${acc.fullName}`}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-bold cursor-pointer"
                                    >
                                      <WhatsAppIcon className="w-3.5 h-3.5 text-white" />
                                      <span>Chat WA</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const res = approveOrRejectAccount(
                                          acc.id,
                                          'approved'
                                        );
                                        if (res.ok) showToast(res.message);
                                        else showError(res.message);
                                      }}
                                      className="px-3 py-1.5 rounded-lg bg-[#087A48] hover:bg-[#064D32] text-white font-bold cursor-pointer"
                                    >
                                      ✓ Setujui Akun
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const res = approveOrRejectAccount(
                                          acc.id,
                                          'rejected'
                                        );
                                        if (res.ok) showToast(res.message);
                                        else showError(res.message);
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-800 font-bold cursor-pointer"
                                    >
                                      Tolak
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* All User Accounts & Password Manager (Guru, Siswa, Wali Murid, Panitia, Admin) */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                        <div>
                          <h2 className="text-base font-extrabold text-[#102B3F]">
                            Manajemen Seluruh Akun &amp; Password (Guru, Siswa, Wali Murid, Admin)
                          </h2>
                          <p className="text-xs text-slate-500">
                            Super Admin dan Admin Madrasah memiliki wewenang melihat serta mengedit password Guru, Siswa, dan Wali Murid.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setShowAdminAddAccountForm((v) => !v)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>
                              {showAdminAddAccountForm
                                ? 'Tutup Form Akun Baru'
                                : '+ Tambah Akun Resmi Baru'}
                            </span>
                          </button>
                          <label
                            htmlFor="filter-account-role"
                            className="text-xs font-bold text-slate-600"
                          >
                            Filter Role:
                          </label>
                          <select
                            id="filter-account-role"
                            value={accountFilterRole}
                            onChange={(e) => setAccountFilterRole(e.target.value)}
                            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="ALL">Semua Akun ({userAccounts.length})</option>
                            <option value="guru">Guru</option>
                            <option value="siswa">Siswa</option>
                            <option value="wali_murid">Wali Murid</option>
                            <option value="admin_madrasah">Admin Madrasah</option>
                            <option value="panitia_spmb">Panitia SPMB</option>
                            <option value="super_admin">Super Admin</option>
                          </select>
                        </div>
                      </div>

                      {showAdminAddAccountForm && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const validation = validateAccountRegistration({
                              fullName: regFullName,
                              username: regUsername,
                              email: regEmail,
                              whatsapp: regWhatsapp,
                              password: regPassword,
                              role: regRole,
                              linkedNisn:
                                regRole === 'siswa' || regRole === 'wali_murid'
                                  ? regLinkedNisn
                                  : undefined,
                            });
                            if (!validation.valid) {
                              showError(
                                Object.values(validation.errors)[0] ||
                                  'Lengkapi seluruh kolom akun baru.'
                              );
                              return;
                            }
                            const res = createApprovedAccountByAdmin({
                              fullName: regFullName,
                              username: regUsername,
                              email: regEmail,
                              whatsapp: regWhatsapp,
                              password: regPassword,
                              role: regRole,
                              linkedNisn:
                                regRole === 'siswa' || regRole === 'wali_murid'
                                  ? regLinkedNisn
                                  : undefined,
                            });
                            if (res.ok) {
                              showToast(res.message);
                              setRegFullName('');
                              setRegUsername('');
                              setRegEmail('');
                              setRegWhatsapp('');
                              setRegPassword('');
                              setShowAdminAddAccountForm(false);
                            } else {
                              showError(res.message);
                            }
                          }}
                          className="p-5 rounded-xl bg-[#F5F7F5] border border-[#087A48]/40 space-y-4"
                        >
                          <div className="flex items-center justify-between">
                            <h3 className="text-xs font-extrabold text-[#087A48] uppercase">
                              Buat Akun Resmi Baru (Langsung Disetujui / Approved)
                            </h3>
                            <button
                              type="button"
                              onClick={() => {
                                setRegFullName('Bpk. Hendra Wijaya (Wali Rizky)');
                                setRegUsername('wali.rizky');
                                setRegEmail('hendra@wali.mtsnurussalam.sch.id');
                                setRegWhatsapp('082326110578');
                                setRegPassword('WaliRizky2027');
                                setRegRole('wali_murid');
                                setRegLinkedNisn('0128391005');
                              }}
                              className="text-xs font-bold text-[#087A48] hover:underline cursor-pointer"
                            >
                              Isi Contoh Akun
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <input
                              type="text"
                              value={regFullName}
                              onChange={(e) => setRegFullName(e.target.value)}
                              placeholder="Nama Lengkap Pengguna *"
                              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                            />
                            <input
                              type="text"
                              value={regUsername}
                              onChange={(e) => setRegUsername(e.target.value)}
                              placeholder="Username Login *"
                              className="px-3 py-2 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                            />
                            <input
                              type="email"
                              value={regEmail}
                              onChange={(e) => setRegEmail(e.target.value)}
                              placeholder="Email *"
                              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                            />
                            <input
                              type="tel"
                              required
                              value={regWhatsapp}
                              onChange={(e) => setRegWhatsapp(e.target.value)}
                              placeholder="No. WhatsApp Aktif (Wajib) *"
                              className="px-3 py-2 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                            />
                            <input
                              type="text"
                              value={regPassword}
                              onChange={(e) => setRegPassword(e.target.value)}
                              placeholder="Password (min. 6 karakter) *"
                              className="px-3 py-2 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                            />
                            <select
                              value={regRole}
                              onChange={(e) => setRegRole(e.target.value as UserRole)}
                              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                            >
                              <option value="wali_murid">Wali Murid</option>
                              <option value="siswa">Siswa</option>
                              <option value="guru">Guru</option>
                              <option value="panitia_spmb">Panitia SPMB</option>
                              <option value="admin_madrasah">Admin Madrasah</option>
                            </select>
                            {(regRole === 'wali_murid' || regRole === 'siswa') && (
                              <select
                                value={regLinkedNisn}
                                onChange={(e) => setRegLinkedNisn(e.target.value)}
                                className="px-3 py-2 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                              >
                                {students.map((s) => (
                                  <option key={s.id} value={s.nisn}>
                                    {s.fullName} ({s.nisn})
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setShowAdminAddAccountForm(false)}
                              className="px-3.5 py-1.5 text-xs font-bold text-slate-600 bg-white border border-slate-300 rounded-lg cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-1.5 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                            >
                              Simpan &amp; Aktifkan Akun
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Edit Password & Role Modal / Inline Box */}
                      {editingAccount && (
                        <form
                          onSubmit={handleSaveAccountCredentials}
                          className="p-5 rounded-xl bg-[#F5F7F5] border-2 border-[#087A48] space-y-4"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-xs font-extrabold text-[#087A48]">
                                EDIT PASSWORD, WHATSAPP &amp; HAK AKSES AKUN
                              </p>
                              <h3 className="text-sm font-extrabold text-[#102B3F]">
                                {editingAccount.fullName} (Username:{' '}
                                <span className="font-mono-tabular">
                                  {editingAccount.username}
                                </span>
                                )
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => setEditingAccount(null)}
                              className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                            >
                              Batal ✕
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                            <div>
                              <label
                                htmlFor="edit-acc-password"
                                className="block text-xs font-bold text-[#102B3F] mb-1"
                              >
                                Password Akun *
                              </label>
                              <input
                                id="edit-acc-password"
                                type="text"
                                required
                                value={editPasswordInput}
                                onChange={(e) => setEditPasswordInput(e.target.value)}
                                className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor="edit-acc-whatsapp"
                                className="block text-xs font-bold text-[#102B3F] mb-1"
                              >
                                No. WhatsApp Aktif
                              </label>
                              <input
                                id="edit-acc-whatsapp"
                                type="tel"
                                required
                                value={editWhatsappInput}
                                onChange={(e) => setEditWhatsappInput(e.target.value)}
                                className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor="edit-acc-role"
                                className="block text-xs font-bold text-[#102B3F] mb-1"
                              >
                                Role / Hak Akses
                              </label>
                              <select
                                id="edit-acc-role"
                                value={editRoleInput}
                                onChange={(e) =>
                                  setEditRoleInput(e.target.value as UserRole)
                                }
                                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                              >
                                <option value="guru">Guru</option>
                                <option value="siswa">Siswa</option>
                                <option value="wali_murid">Wali Murid</option>
                                <option value="panitia_spmb">Panitia SPMB</option>
                                <option value="admin_madrasah">Admin Madrasah</option>
                                <option value="super_admin">Super Admin</option>
                              </select>
                            </div>

                            {(editRoleInput === 'siswa' ||
                              editRoleInput === 'wali_murid') && (
                              <div>
                                <label
                                  htmlFor="edit-acc-nisn"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  NISN Siswa / Anak Didik Terhubung
                                </label>
                                <select
                                  id="edit-acc-nisn"
                                  value={editLinkedNisnInput}
                                  onChange={(e) => setEditLinkedNisnInput(e.target.value)}
                                  className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                                >
                                  {students.map((s) => (
                                    <option key={s.id} value={s.nisn}>
                                      {s.fullName} ({s.nisn})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>

                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingAccount(null)}
                              className="px-4 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-300 rounded-lg cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="submit"
                              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>Simpan Password &amp; Perubahan Akun</span>
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500">
                              <th className="py-3 px-3 font-bold">
                                Nama Pengguna &amp; WhatsApp
                              </th>
                              <th className="py-3 px-3 font-bold">Username</th>
                              <th className="py-3 px-3 font-bold">Role / Hak Akses</th>
                              <th className="py-3 px-3 font-bold">
                                Password (Lihat / Sembunyikan)
                              </th>
                              <th className="py-3 px-3 font-bold">Status Persetujuan</th>
                              <th className="py-3 px-3 font-bold text-right">
                                Tindakan Super Admin / Admin
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/70">
                            {filteredAccounts.map((acc) => {
                              const canManage = canManageAccountAndPassword(
                                activeRole,
                                acc.role,
                                activeApprovalStatus
                              );
                              const isRevealed = Boolean(revealedPasswords[acc.id]);
                              return (
                                <tr key={acc.id} className="hover:bg-slate-50">
                                  <td className="py-3 px-3">
                                    <div className="font-bold text-[#102B3F]">
                                      {acc.fullName}
                                    </div>
                                    <div className="text-[11px] text-slate-500">
                                      {acc.email}
                                      {acc.linkedNisn ? ` · NISN: ${acc.linkedNisn}` : ''}
                                    </div>
                                    <div className="font-mono-tabular text-[11px] font-bold text-[#16A34A] flex items-center gap-1 mt-0.5">
                                      <WhatsAppIcon className="w-3 h-3 shrink-0" />
                                      <span>{acc.whatsapp}</span>
                                    </div>
                                  </td>
                                  <td className="py-3 px-3 font-mono-tabular font-bold text-[#087A48]">
                                    {acc.username}
                                  </td>
                                  <td className="py-3 px-3 font-bold text-[#102B3F]">
                                    {ROLE_DESCRIPTIONS[acc.role].label}
                                  </td>
                                  <td className="py-3 px-3 font-mono-tabular">
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-[#102B3F]">
                                        {isRevealed ? acc.password : '••••••••••'}
                                      </span>
                                      {canManage && (
                                        <button
                                          type="button"
                                          onClick={() => toggleRevealPassword(acc.id)}
                                          aria-label={`Tampilkan password ${acc.username}`}
                                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#087A48] bg-[#F5F7F5] hover:bg-slate-200 rounded cursor-pointer"
                                        >
                                          {isRevealed ? (
                                            <>
                                              <EyeOff className="w-3 h-3" />
                                              <span>Tutup</span>
                                            </>
                                          ) : (
                                            <>
                                              <Eye className="w-3 h-3" />
                                              <span>Lihat</span>
                                            </>
                                          )}
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-3 px-3">
                                    <span
                                      className={`font-bold uppercase ${
                                        acc.approvalStatus === 'approved'
                                          ? 'text-[#087A48]'
                                          : acc.approvalStatus === 'pending'
                                          ? 'text-amber-700'
                                          : 'text-red-700'
                                      }`}
                                    >
                                      {acc.approvalStatus}
                                    </span>
                                  </td>
                                  <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setWaContactTarget({
                                          recipientName: acc.fullName,
                                          recipientRoleLabel:
                                            ROLE_DESCRIPTIONS[acc.role].label,
                                          phone: acc.whatsapp,
                                          defaultTemplateId:
                                            acc.approvalStatus === 'approved'
                                              ? 'account_approved'
                                              : 'account_verification',
                                        })
                                      }
                                      aria-label={`Hubungi WhatsApp ${acc.fullName}`}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-bold cursor-pointer"
                                    >
                                      <WhatsAppIcon className="w-3 h-3 text-white" />
                                      <span>Chat WA</span>
                                    </button>
                                    {canManage && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => openEditAccountModal(acc)}
                                          className="px-2.5 py-1.5 rounded-lg bg-[#102B3F] hover:bg-slate-800 text-white font-bold cursor-pointer"
                                        >
                                          Edit Password &amp; Role
                                        </button>
                                        {acc.approvalStatus !== 'approved' && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const res = approveOrRejectAccount(
                                                acc.id,
                                                'approved'
                                              );
                                              if (res.ok) showToast(res.message);
                                            }}
                                            className="px-2.5 py-1.5 rounded-lg bg-[#087A48] hover:bg-[#064D32] text-white font-bold cursor-pointer"
                                          >
                                            Setujui
                                          </button>
                                        )}
                                        {acc.role !== 'super_admin' && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const res = deleteUserAccount(acc.id);
                                              if (res.ok) showToast(res.message);
                                              else showError(res.message);
                                            }}
                                            aria-label={`Hapus akun ${acc.username}`}
                                            className="px-2 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-bold cursor-pointer"
                                          >
                                            Hapus
                                          </button>
                                        )}
                                      </>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

              {/* MODULE 1: DYNAMIC CMS */}
              {activeModule === 'cms' &&
                canRoleAccessModule(activeRole, 'cms', activeApprovalStatus) && (
                  <div className="space-y-6">
                    {/* Core Hero, Visi & Statistics Editor */}
                    <form
                      onSubmit={handleSaveCoreCms}
                      className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                        <div>
                          <h2 className="text-base font-extrabold text-[#102B3F]">
                            Pengaturan Konten Utama Website (Hero, Statistik, Visi &amp; Video)
                          </h2>
                          <p className="text-xs text-slate-500">
                            Setiap perubahan langsung memperbarui tampilan halaman publik MTs NU NURUSSALAM KUDUS secara real-time.
                          </p>
                        </div>
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Simpan Perubahan CMS</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="cms-hero-headline"
                            className="block text-xs font-bold text-[#102B3F] mb-1"
                          >
                            Headline Hero Utama
                          </label>
                          <input
                            id="cms-hero-headline"
                            type="text"
                            value={heroHeadline}
                            onChange={(e) => setHeroHeadline(e.target.value)}
                            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor="cms-hero-desc"
                            className="block text-xs font-bold text-[#102B3F] mb-1"
                          >
                            Deskripsi Hero
                          </label>
                          <textarea
                            id="cms-hero-desc"
                            rows={2}
                            value={heroDesc}
                            onChange={(e) => setHeroDesc(e.target.value)}
                            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="cms-stat-year"
                            className="block text-xs font-bold text-[#102B3F] mb-1"
                          >
                            Statistik 1: Tahun Berdiri (Kosongkan jika belum rilis)
                          </label>
                          <input
                            id="cms-stat-year"
                            type="number"
                            value={foundedYearInput}
                            onChange={(e) => setFoundedYearInput(e.target.value)}
                            placeholder="Kosong = tampilkan Placeholder"
                            className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="cms-stat-students"
                            className="block text-xs font-bold text-[#102B3F] mb-1"
                          >
                            Statistik 2: Total Peserta Didik
                          </label>
                          <input
                            id="cms-stat-students"
                            type="number"
                            value={studentCountInput}
                            onChange={(e) => setStudentCountInput(e.target.value)}
                            placeholder="Kosong = tampilkan Placeholder"
                            className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="cms-stat-teachers"
                            className="block text-xs font-bold text-[#102B3F] mb-1"
                          >
                            Statistik 3: Jumlah Tenaga Pendidik
                          </label>
                          <input
                            id="cms-stat-teachers"
                            type="number"
                            value={teacherCountInput}
                            onChange={(e) => setTeacherCountInput(e.target.value)}
                            placeholder="Kosong = tampilkan Placeholder"
                            className="w-full px-3.5 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="cms-youtube-embed"
                            className="block text-xs font-bold text-[#102B3F] mb-1"
                          >
                            URL Embed Video Profil YouTube (Opsional)
                          </label>
                          <input
                            id="cms-youtube-embed"
                            type="url"
                            value={youtubeEmbedUrl}
                            onChange={(e) => setYoutubeEmbedUrl(e.target.value)}
                            placeholder="https://www.youtube.com/embed/..."
                            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor="cms-vision-text"
                            className="block text-xs font-bold text-[#102B3F] mb-1"
                          >
                            Rumusan Visi Resmi Madrasah
                          </label>
                          <textarea
                            id="cms-vision-text"
                            rows={2}
                            value={visionText}
                            onChange={(e) => setVisionText(e.target.value)}
                            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>
                    </form>

                    {/* News & Calendar Manager */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Add News */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                        <h3 className="text-sm font-extrabold text-[#102B3F]">
                          Manajemen Berita Madrasah
                        </h3>
                        <form onSubmit={handleAddNews} className="space-y-3">
                          <input
                            type="text"
                            aria-label="Judul Berita Baru"
                            value={newNewsTitle}
                            onChange={(e) => setNewNewsTitle(e.target.value)}
                            placeholder="Judul Berita Baru..."
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            aria-label="Kategori Berita"
                            value={newNewsCategory}
                            onChange={(e) => setNewNewsCategory(e.target.value)}
                            placeholder="Kategori (misal: Akademik, SPMB)"
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                          <textarea
                            rows={2}
                            aria-label="Ringkasan dan Isi Berita"
                            value={newNewsSummary}
                            onChange={(e) => setNewNewsSummary(e.target.value)}
                            placeholder="Ringkasan & isi berita..."
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Terbitkan Berita</span>
                          </button>
                        </form>

                        <div className="pt-3 border-t border-slate-200 space-y-2 max-h-48 overflow-y-auto">
                          {cms.news.map((n) => (
                            <div
                              key={n.id}
                              className="flex items-center justify-between gap-2 text-xs p-2 rounded-lg bg-[#F5F7F5]"
                            >
                              <span className="font-semibold text-[#102B3F] truncate">
                                {n.title}
                              </span>
                              <button
                                type="button"
                                onClick={() => deleteNewsItem(n.id)}
                                aria-label={`Hapus berita ${n.title}`}
                                className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Add Calendar Agenda */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                        <h3 className="text-sm font-extrabold text-[#102B3F]">
                          Manajemen Kalender Pendidikan
                        </h3>
                        <form onSubmit={handleAddAgenda} className="space-y-3">
                          <input
                            type="text"
                            aria-label="Nama Agenda Kalender"
                            value={newAgendaTitle}
                            onChange={(e) => setNewAgendaTitle(e.target.value)}
                            placeholder="Nama kegiatan / agenda resmi..."
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="date"
                              aria-label="Tanggal Agenda"
                              value={newAgendaDate}
                              onChange={(e) => setNewAgendaDate(e.target.value)}
                              className="px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                            />
                            <select
                              aria-label="Jenis Agenda"
                              value={newAgendaType}
                              onChange={(e) =>
                                setNewAgendaType(
                                  e.target.value as
                                    | 'akademik'
                                    | 'spmb'
                                    | 'keislaman'
                                    | 'kegiatan'
                                )
                              }
                              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                            >
                              <option value="akademik">Akademik</option>
                              <option value="spmb">SPMB</option>
                              <option value="keislaman">Keislaman</option>
                              <option value="kegiatan">Kegiatan</option>
                            </select>
                          </div>
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tambah ke Kalender</span>
                          </button>
                        </form>

                        <div className="pt-3 border-t border-slate-200 space-y-2">
                          {cms.calendarAgendas.map((ag) => (
                            <div
                              key={ag.id}
                              className="text-xs p-2 rounded-lg bg-[#F5F7F5] flex items-center justify-between gap-2"
                            >
                              <div className="truncate">
                                <span className="font-semibold text-[#102B3F]">
                                  {ag.title}
                                </span>{' '}
                                <span className="font-mono-tabular text-slate-500">
                                  ({ag.date})
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteCalendarAgenda(ag.id);
                                  showToast(`Agenda "${ag.title}" dihapus dari kalender.`);
                                }}
                                aria-label={`Hapus agenda ${ag.title}`}
                                className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Quick Add Mitra, Prestasi & Testimoni */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* Mitra */}
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!newPartnerName.trim()) {
                            showError('Mohon isi Nama Instansi / Mitra terlebih dahulu.');
                            return;
                          }
                          await addPartnerItem({
                            name: newPartnerName.trim(),
                            category: newPartnerCategory,
                            description: 'Mitra resmi MTs NU NURUSSALAM KUDUS',
                            websiteUrl: '',
                            logoText: newPartnerName.trim().slice(0, 2).toUpperCase(),
                            isVisible: true,
                            orderIndex: cms.partners.length + 1,
                          });
                          setNewPartnerName('');
                          showToast('Mitra resmi berhasil ditambahkan.');
                        }}
                        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
                      >
                        <h4 className="text-xs font-extrabold text-[#102B3F]">
                          Tambah Mitra Resmi (Section 07)
                        </h4>
                        <input
                          type="text"
                          aria-label="Nama Mitra"
                          value={newPartnerName}
                          onChange={(e) => setNewPartnerName(e.target.value)}
                          placeholder="Nama Instansi / Mitra..."
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          aria-label="Kategori Mitra"
                          value={newPartnerCategory}
                          onChange={(e) => setNewPartnerCategory(e.target.value)}
                          placeholder="Kategori Mitra"
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <button
                          type="submit"
                          className="w-full py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                        >
                          Simpan Mitra
                        </button>
                      </form>

                      {/* Prestasi */}
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!newAchTitle.trim()) {
                            showError('Mohon isi Nama Prestasi Siswa terlebih dahulu.');
                            return;
                          }
                          await addAchievementItem({
                            title: newAchTitle.trim(),
                            eventName: 'Kejuaraan Resmi Madrasah',
                            level: newAchLevel,
                            year: '2026',
                            imageUrl: cms.gallery[3]?.url || '',
                          });
                          setNewAchTitle('');
                          showToast('Prestasi siswa berhasil ditambahkan.');
                        }}
                        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
                      >
                        <h4 className="text-xs font-extrabold text-[#102B3F]">
                          Tambah Prestasi Siswa (Section 12)
                        </h4>
                        <input
                          type="text"
                          aria-label="Nama Prestasi Siswa"
                          value={newAchTitle}
                          onChange={(e) => setNewAchTitle(e.target.value)}
                          placeholder="Juara / Nama Prestasi..."
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          aria-label="Tingkat Lomba"
                          value={newAchLevel}
                          onChange={(e) => setNewAchLevel(e.target.value)}
                          placeholder="Tingkat (Kabupaten / Provinsi)"
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <button
                          type="submit"
                          className="w-full py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                        >
                          Simpan Prestasi
                        </button>
                      </form>

                      {/* Testimoni */}
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!newTestiName.trim() || !newTestiQuote.trim()) {
                            showError(
                              'Mohon isi Nama Pemberi Testimoni dan Isi Kutipan terlebih dahulu.'
                            );
                            return;
                          }
                          await addTestimonialItem({
                            authorName: newTestiName.trim(),
                            roleLabel: newTestiRole,
                            quote: newTestiQuote.trim(),
                          });
                          setNewTestiName('');
                          setNewTestiQuote('');
                          showToast('Testimoni berhasil dipublikasikan.');
                        }}
                        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
                      >
                        <h4 className="text-xs font-extrabold text-[#102B3F]">
                          Tambah Testimoni Resmi (Section 16)
                        </h4>
                        <input
                          type="text"
                          aria-label="Nama Pemberi Testimoni"
                          value={newTestiName}
                          onChange={(e) => setNewTestiName(e.target.value)}
                          placeholder="Nama Siswa / Alumni / Wali..."
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          aria-label="Kutipan Testimoni"
                          value={newTestiQuote}
                          onChange={(e) => setNewTestiQuote(e.target.value)}
                          placeholder="Isi pesan testimoni..."
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <button
                          type="submit"
                          className="w-full py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                        >
                          Simpan Testimoni
                        </button>
                      </form>
                    </div>
                  </div>
                )}

              {/* MODULE 2: MEDIA LIBRARY */}
              {activeModule === 'media' &&
                canRoleAccessModule(activeRole, 'media', activeApprovalStatus) && (
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
                    <div>
                      <h2 className="text-base font-extrabold text-[#102B3F]">
                        Media Library &amp; Dokumentasi Foto Asli Madrasah
                      </h2>
                      <p className="text-xs text-slate-500">
                        Kelola 4 foto utama MTs NU NURUSSALAM KUDUS (Gedung, Laboratorium Komputer, Pembelajaran Komputer, Siswa &amp; Guru) atau unggah dokumentasi baru.
                      </p>
                    </div>

                    <form
                      onSubmit={handleAddPhotoSubmit}
                      className="p-4 rounded-xl bg-[#F5F7F5] border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4"
                    >
                      <div>
                        <label
                          htmlFor="media-title"
                          className="block text-xs font-bold text-[#102B3F] mb-1"
                        >
                          Judul Foto / Dokumentasi *
                        </label>
                        <input
                          id="media-title"
                          type="text"
                          required
                          value={mediaTitle}
                          onChange={(e) => setMediaTitle(e.target.value)}
                          placeholder="Contoh: Kegiatan Praktikum TIK Kelas VIII"
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="media-category"
                          className="block text-xs font-bold text-[#102B3F] mb-1"
                        >
                          Kategori
                        </label>
                        <input
                          id="media-category"
                          type="text"
                          value={mediaCategory}
                          onChange={(e) => setMediaCategory(e.target.value)}
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="media-file"
                          className="block text-xs font-bold text-[#102B3F] mb-1"
                        >
                          Pilih File Gambar dari Perangkat
                        </label>
                        <input
                          id="media-file"
                          type="file"
                          accept="image/*"
                          onChange={handleMediaFileUpload}
                          className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#087A48] file:text-white"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="media-caption"
                          className="block text-xs font-bold text-[#102B3F] mb-1"
                        >
                          Keterangan Singkat (Caption)
                        </label>
                        <input
                          id="media-caption"
                          type="text"
                          value={mediaCaption}
                          onChange={(e) => setMediaCaption(e.target.value)}
                          placeholder="Deskripsi singkat kegiatan..."
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tambahkan ke Media Library &amp; Galeri</span>
                        </button>
                      </div>
                    </form>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {cms.gallery.map((photo) => (
                        <div
                          key={photo.id}
                          className="border border-slate-200 rounded-xl overflow-hidden bg-[#F5F7F5] flex flex-col justify-between"
                        >
                          <div className="aspect-video bg-slate-200">
                            <ResilientImage
                              src={photo.url}
                              alt={photo.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                           <div className="p-4 space-y-2">
                            <span className="text-[11px] font-semibold text-[#087A48]">
                              {photo.category} · {photo.dateAdded}
                            </span>
                            <h3 className="text-sm font-bold text-[#102B3F]">
                              {photo.title}
                            </h3>
                            <p className="text-xs text-slate-600">{photo.caption}</p>
                            <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  await updateCmsState(
                                    (prev) => ({
                                      ...prev,
                                      hero: {
                                        ...prev.hero,
                                        backgroundImageUrl: photo.url,
                                      },
                                    }),
                                    `Set Foto Hero (${photo.title})`
                                  );
                                  showToast(
                                    `Foto "${photo.title}" ditetapkan sebagai Background Hero Beranda.`
                                  );
                                }}
                                className="px-2.5 py-1 text-[11px] font-bold text-[#087A48] bg-white border border-[#087A48]/30 hover:bg-[#087A48] hover:text-white rounded-md cursor-pointer transition-colors"
                              >
                                Jadikan Foto Hero
                              </button>
                              {cms.gallery.length > 1 && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await deleteMediaPhoto(photo.id);
                                    showToast(
                                      `Foto "${photo.title}" dihapus dari Media Library.`
                                    );
                                  }}
                                  className="px-2.5 py-1 text-[11px] font-bold text-red-700 bg-red-50 hover:bg-red-100 rounded-md cursor-pointer"
                                >
                                  Hapus Foto
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* MODULE 3: DASHBOARD PANITIA SPMB */}
              {activeModule === 'spmb_admin' &&
                canRoleAccessModule(activeRole, 'spmb_admin', activeApprovalStatus) && (
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                      <div>
                        <h2 className="text-base font-extrabold text-[#102B3F]">
                          Dashboard Panitia SPMB 2027/2028 — Verifikasi &amp; Konversi Siswa
                        </h2>
                        <p className="text-xs text-slate-500">
                          Verifikasi berkas dan pembayaran, umumkan kelulusan seleksi, kirim WhatsApp Fonnte, dan konversi ke Database Siswa Aktif.
                        </p>
                      </div>
                      <span className="text-xs font-mono-tabular font-bold text-[#087A48]">
                        Total Pendaftar: {spmbList.length} Calon Siswa
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-3 px-3 font-bold">No. Pendaftaran</th>
                            <th className="py-3 px-3 font-bold">Nama &amp; NISN</th>
                            <th className="py-3 px-3 font-bold">Asal Sekolah &amp; WA</th>
                            <th className="py-3 px-3 font-bold">Pembayaran</th>
                            <th className="py-3 px-3 font-bold">Status Seleksi</th>
                            <th className="py-3 px-3 font-bold text-right">
                              Tindakan Panitia
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/70">
                          {spmbList.map((app) => (
                            <tr key={app.id} className="hover:bg-slate-50">
                              <td className="py-3 px-3 font-mono-tabular font-bold text-[#087A48]">
                                {app.regNumber}
                              </td>
                              <td className="py-3 px-3">
                                <div className="font-bold text-[#102B3F]">
                                  {app.fullName}
                                </div>
                                <div className="font-mono-tabular text-slate-500">
                                  NISN: {app.nisn}
                                </div>
                              </td>
                              <td className="py-3 px-3">
                                <div>{app.previousSchool}</div>
                                <div className="font-mono-tabular text-[#16A34A] font-bold flex items-center gap-1 mt-0.5">
                                  <WhatsAppIcon className="w-3 h-3 shrink-0" />
                                  <span>{app.whatsapp}</span>
                                </div>
                              </td>
                              <td className="py-3 px-3 uppercase font-semibold">
                                {app.paymentMethod} · {app.paymentStatus}
                              </td>
                              <td className="py-3 px-3 font-bold text-[#087A48] uppercase">
                                {app.selectionStatus.replace(/_/g, ' ')}
                              </td>
                              <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setWaContactTarget({
                                      recipientName: app.parentName || app.fullName,
                                      recipientRoleLabel: 'Calon Wali / Siswa SPMB',
                                      phone: app.whatsapp,
                                      studentName: app.fullName,
                                      defaultTemplateId: 'spmb_info',
                                    })
                                  }
                                  aria-label={`Chat WhatsApp ${app.fullName}`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#16A34A] text-white font-bold hover:bg-[#15803D] cursor-pointer"
                                >
                                  <WhatsAppIcon className="w-3 h-3 text-white" />
                                  <span>Chat WA</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await updateSpmbStatus(
                                      app.id,
                                      'lunas',
                                      'lulus_seleksi'
                                    );
                                    showToast(
                                      `Pendaftar ${app.fullName} diverifikasi LUNAS & LULUS SELEKSI (Notifikasi WA dikirim).`
                                    );
                                  }}
                                  className="px-2.5 py-1.5 rounded-md bg-[#087A48] text-white font-bold hover:bg-[#064D32] cursor-pointer"
                                >
                                  Verifikasi &amp; Luluskan
                                </button>
                                {!app.convertedToStudent ? (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await convertApplicantToStudent(app.id, 'VII-A');
                                      showToast(
                                        `${app.fullName} berhasil dikonversi ke Database Siswa Aktif (Kelas VII-A).`
                                      );
                                    }}
                                    className="px-2.5 py-1.5 rounded-md bg-[#C8A44D] text-[#102B3F] font-bold hover:bg-[#b8933e] cursor-pointer"
                                  >
                                    Konversi Siswa Aktif
                                  </button>
                                ) : (
                                  <span className="text-[11px] font-bold text-slate-500">
                                    Sudah Siswa Aktif
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

              {/* MODULE 4: SISTEM AKADEMIK (SIAKAD) */}
              {activeModule === 'academic_admin' &&
                canRoleAccessModule(
                  activeRole,
                  'academic_admin',
                  activeApprovalStatus
                ) && (() => {
                  const openAddStudentMenu = () => {
                    setEditingStudentId(null);
                    setStuFullName('');
                    setStuNisn('');
                    setStuGender('L');
                    setStuClassName(classes[0]?.name || 'VII-A');
                    setStuAcademicYear('2027/2028');
                    setStuParentName('');
                    setStuWhatsapp('082326110578');
                    setStuStatus('Aktif');
                    setStudentMenuOpen(true);
                  };

                  const openEditStudentMenu = (stu: (typeof students)[number]) => {
                    setEditingStudentId(stu.id);
                    setStuFullName(stu.fullName);
                    setStuNisn(stu.nisn);
                    setStuGender(stu.gender);
                    setStuClassName(stu.className);
                    setStuAcademicYear(stu.academicYear);
                    setStuParentName(stu.parentName);
                    setStuWhatsapp(stu.whatsapp);
                    setStuStatus(stu.status);
                    setStudentMenuOpen(true);
                  };

                  const openAddTeacherMenu = () => {
                    setEditingTeacherId(null);
                    setTchNip('');
                    setTchFullName('');
                    setTchSubject('');
                    setTchRoleTitle('Guru Mata Pelajaran');
                    setTchPhone('+06282326110578');
                    setTeacherMenuOpen(true);
                  };

                  const openEditTeacherMenu = (tch: (typeof teachers)[number]) => {
                    setEditingTeacherId(tch.id);
                    setTchNip(tch.nip);
                    setTchFullName(tch.fullName);
                    setTchSubject(tch.subjectSpecialty);
                    setTchRoleTitle(tch.roleTitle);
                    setTchPhone(tch.phone);
                    setTeacherMenuOpen(true);
                  };

                  const openAddSubjectMenu = () => {
                    setEditingSubjectId(null);
                    setSubjCode('');
                    setSubjName('');
                    setSubjCategory('Keislaman');
                    setSubjKkm(75);
                    setSubjCurriculumFormat(
                      'Kurikulum Madrasah Terpadu (25% Tugas, 25% UTS, 30% UAS, 20% Praktik)'
                    );
                    setSubjectMenuOpen(true);
                  };

                  const openEditSubjectMenu = (sub: (typeof subjects)[number]) => {
                    setEditingSubjectId(sub.id);
                    setSubjCode(sub.code);
                    setSubjName(sub.name);
                    setSubjCategory(sub.category);
                    setSubjKkm(sub.kkm);
                    setSubjCurriculumFormat(sub.curriculumFormat);
                    setSubjectMenuOpen(true);
                  };

                  const openAddClassMenu = () => {
                    setEditingClassId(null);
                    setClsName('');
                    setClsGradeLevel('VII');
                    setClsHomeroomTeacher(teachers[0]?.fullName || '');
                    setClsAcademicYear('2027/2028');
                    setClsScheduleSummary(
                      'Senin–Sabtu (07.00–13.45 WIB) · Tadarus Pagi & Pembelajaran Terpadu'
                    );
                    setClassMenuOpen(true);
                  };

                  const openEditClassMenu = (cls: (typeof classes)[number]) => {
                    setEditingClassId(cls.id);
                    setClsName(cls.name);
                    setClsGradeLevel(cls.gradeLevel);
                    setClsHomeroomTeacher(cls.homeroomTeacher);
                    setClsAcademicYear(cls.academicYear);
                    setClsScheduleSummary(cls.scheduleSummary);
                    setClassMenuOpen(true);
                  };

                  const filteredStudents = students.filter((s) => {
                    const matchClass =
                      studentClassFilter === 'ALL' ||
                      s.className === studentClassFilter;
                    const q = studentSearch.trim().toLowerCase();
                    const matchQuery =
                      !q ||
                      s.fullName.toLowerCase().includes(q) ||
                      s.nisn.toLowerCase().includes(q) ||
                      s.parentName.toLowerCase().includes(q);
                    return matchClass && matchQuery;
                  });

                  const filteredTeachers = teachers.filter((t) => {
                    const q = teacherSearch.trim().toLowerCase();
                    return (
                      !q ||
                      t.fullName.toLowerCase().includes(q) ||
                      t.subjectSpecialty.toLowerCase().includes(q) ||
                      t.nip.toLowerCase().includes(q)
                    );
                  });

                  const filteredSubjects = subjects.filter((sub) => {
                    const matchCat =
                      subjectCategoryFilter === 'ALL' ||
                      sub.category === subjectCategoryFilter;
                    const q = subjectSearch.trim().toLowerCase();
                    const matchQuery =
                      !q ||
                      sub.code.toLowerCase().includes(q) ||
                      sub.name.toLowerCase().includes(q);
                    return matchCat && matchQuery;
                  });

                  return (
                    <div className="space-y-6">
                      {/* SIAKAD Top Action Menu Bar */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div>
                          <p className="text-[11px] font-extrabold text-[#087A48] uppercase tracking-wider">
                            SISTEM INFORMASI AKADEMIK (SIAKAD) · TA 2027/2028
                          </p>
                          <h2 className="text-base font-extrabold text-[#102B3F]">
                            Pusat Data Siswa, Tenaga Pendidik, Mata Pelajaran &amp; Jadwal Kelas
                          </h2>
                          <p className="text-xs text-slate-500">
                            Klik tombol menu aksi di bawah untuk menambahkan, mengedit, atau mengelola data akademik madrasah.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={openAddStudentMenu}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-xl cursor-pointer transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tambah Siswa</span>
                          </button>
                          <button
                            type="button"
                            onClick={openAddTeacherMenu}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#102B3F] hover:bg-slate-800 rounded-xl cursor-pointer transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tambah Guru</span>
                          </button>
                          <button
                            type="button"
                            onClick={openAddSubjectMenu}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#102B3F] bg-[#C8A44D] hover:bg-[#b8933e] rounded-xl cursor-pointer transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tambah Mata Pelajaran</span>
                          </button>
                          <button
                            type="button"
                            onClick={openAddClassMenu}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#087A48] bg-[#F5F7F5] hover:bg-emerald-50 border border-[#087A48]/30 rounded-xl cursor-pointer transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tambah Kelas &amp; Jadwal</span>
                          </button>
                        </div>
                      </div>

                      {/* Students & Teachers Management */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Data Siswa Aktif */}
                        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-extrabold text-[#102B3F] flex items-center gap-2">
                              <Users className="w-4 h-4 text-[#087A48]" />
                              <span>Database Siswa Aktif ({students.length})</span>
                            </h3>
                            <button
                              type="button"
                              onClick={openAddStudentMenu}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Tambah Siswa</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div className="sm:col-span-2 relative">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                aria-label="Cari Nama atau NISN Siswa"
                                value={studentSearch}
                                onChange={(e) => setStudentSearch(e.target.value)}
                                placeholder="Cari nama, NISN, atau wali..."
                                className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-[#F5F7F5] focus:bg-white focus:outline-none focus:border-[#087A48]"
                              />
                            </div>
                            <select
                              aria-label="Filter Kelas Siswa"
                              value={studentClassFilter}
                              onChange={(e) => setStudentClassFilter(e.target.value)}
                              className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                            >
                              <option value="ALL">Semua Kelas</option>
                              {classes.map((c) => (
                                <option key={c.id} value={c.name}>
                                  Kelas {c.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                            {filteredStudents.length === 0 ? (
                              <div className="p-4 rounded-xl bg-[#F5F7F5] border border-dashed border-slate-300 text-center text-xs text-slate-500">
                                Tidak ada data siswa sesuai pencarian.
                              </div>
                            ) : (
                              filteredStudents.map((s) => (
                                <div
                                  key={s.id}
                                  className="p-3 rounded-xl bg-[#F5F7F5] border border-slate-200 flex items-start justify-between gap-2 text-xs"
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="font-bold text-[#102B3F]">
                                        {s.fullName}
                                      </span>
                                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-[#087A48]">
                                        {s.status}
                                      </span>
                                    </div>
                                    <div className="font-mono-tabular text-[11px] text-slate-600 mt-0.5">
                                      NISN: {s.nisn} · {s.gender === 'L' ? 'Putra' : 'Putri'} · Kelas{' '}
                                      {s.className}
                                    </div>
                                    <div className="text-[11px] text-slate-500 flex items-center gap-1 flex-wrap">
                                      <span>Wali: {s.parentName}</span>
                                      <span className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-[#16A34A]">
                                        (<WhatsAppIcon className="w-3 h-3" />
                                        {s.whatsapp})
                                      </span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setWaContactTarget({
                                          recipientName: s.parentName,
                                          recipientRoleLabel: `Wali Murid Kelas ${s.className}`,
                                          phone: s.whatsapp,
                                          studentName: s.fullName,
                                          defaultTemplateId: 'academic_progress',
                                        })
                                      }
                                      aria-label={`Hubungi WhatsApp wali ${s.fullName}`}
                                      title="Hubungi Wali Murid via WhatsApp"
                                      className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-bold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
                                    >
                                      <WhatsAppIcon className="w-3 h-3 text-white" />
                                      <span>WA Wali</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openEditStudentMenu(s)}
                                      aria-label={`Edit siswa ${s.fullName}`}
                                      title="Edit Data Siswa"
                                      className="p-1.5 text-[#102B3F] bg-white border border-slate-200 hover:border-[#087A48] hover:text-[#087A48] rounded-lg cursor-pointer"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    {canRoleAccessModule(
                                      activeRole,
                                      'grading',
                                      activeApprovalStatus
                                    ) && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setGradeStudentNisn(s.nisn);
                                          setActiveModule('grading');
                                          showToast(
                                            `Membuka Input Nilai E-Rapor untuk ${s.fullName}.`
                                          );
                                        }}
                                        aria-label={`Input nilai ${s.fullName}`}
                                        title="Input Nilai E-Rapor"
                                        className="px-2 py-1.5 text-[11px] font-bold text-[#087A48] bg-white border border-[#087A48]/30 hover:bg-[#087A48] hover:text-white rounded-lg cursor-pointer"
                                      >
                                        Nilai
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await deleteStudent(s.id);
                                        showToast(
                                          `Data siswa "${s.fullName}" berhasil dihapus dari SIAKAD.`
                                        );
                                      }}
                                      aria-label={`Hapus siswa ${s.fullName}`}
                                      title="Hapus Data Siswa"
                                      className="p-1.5 text-red-600 bg-white border border-slate-200 hover:bg-red-50 hover:border-red-200 rounded-lg cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>

                        {/* Data Guru */}
                        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-extrabold text-[#102B3F] flex items-center gap-2">
                              <GraduationCap className="w-4 h-4 text-[#087A48]" />
                              <span>Database Tenaga Pendidik ({teachers.length})</span>
                            </h3>
                            <button
                              type="button"
                              onClick={openAddTeacherMenu}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Tambah Guru</span>
                            </button>
                          </div>

                          <div className="relative">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              aria-label="Cari Nama Guru atau Mapel"
                              value={teacherSearch}
                              onChange={(e) => setTeacherSearch(e.target.value)}
                              placeholder="Cari nama guru, NIP, atau mapel ampuan..."
                              className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-[#F5F7F5] focus:bg-white focus:outline-none focus:border-[#087A48]"
                            />
                          </div>

                          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                            {filteredTeachers.length === 0 ? (
                              <div className="p-4 rounded-xl bg-[#F5F7F5] border border-dashed border-slate-300 text-center text-xs text-slate-500">
                                Tidak ada data tenaga pendidik sesuai pencarian.
                              </div>
                            ) : (
                              filteredTeachers.map((t) => (
                                <div
                                  key={t.id}
                                  className="p-3 rounded-xl bg-[#F5F7F5] border border-slate-200 flex items-start justify-between gap-2 text-xs"
                                >
                                  <div className="min-w-0">
                                    <div className="font-bold text-[#102B3F]">
                                      {t.fullName}
                                    </div>
                                    <div className="text-slate-600 mt-0.5">
                                      {t.subjectSpecialty} · {t.roleTitle}
                                    </div>
                                    <div className="font-mono-tabular text-[11px] text-slate-500 flex items-center gap-1 flex-wrap">
                                      <span>NIP/NUPTK: {t.nip} ·</span>
                                      <span className="inline-flex items-center gap-1 font-semibold text-[#16A34A]">
                                        <WhatsAppIcon className="w-3 h-3" />
                                        {t.phone}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setWaContactTarget({
                                          recipientName: t.fullName,
                                          recipientRoleLabel: t.roleTitle,
                                          phone: t.phone,
                                          defaultTemplateId: 'teacher_coord',
                                        })
                                      }
                                      aria-label={`Hubungi WhatsApp guru ${t.fullName}`}
                                      title="Hubungi Guru via WhatsApp"
                                      className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-bold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
                                    >
                                      <WhatsAppIcon className="w-3 h-3 text-white" />
                                      <span>WA Guru</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openEditTeacherMenu(t)}
                                      aria-label={`Edit guru ${t.fullName}`}
                                      title="Edit Data Guru"
                                      className="p-1.5 text-[#102B3F] bg-white border border-slate-200 hover:border-[#087A48] hover:text-[#087A48] rounded-lg cursor-pointer"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await deleteTeacher(t.id);
                                        showToast(
                                          `Data guru "${t.fullName}" berhasil dihapus dari SIAKAD.`
                                        );
                                      }}
                                      aria-label={`Hapus guru ${t.fullName}`}
                                      title="Hapus Data Guru"
                                      className="p-1.5 text-red-600 bg-white border border-slate-200 hover:bg-red-50 hover:border-red-200 rounded-lg cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Flexible Curriculum, Subjects & Class Schedules */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <h3 className="text-sm font-extrabold text-[#102B3F] flex items-center gap-2">
                              <BookOpen className="w-4 h-4 text-[#087A48]" />
                              <span>
                                Kurikulum Fleksibel, Mata Pelajaran ({subjects.length}) &amp; Jadwal Kelas ({classes.length})
                              </span>
                            </h3>
                            <p className="text-xs text-slate-500">
                              Kelola daftar mata pelajaran, KKM, format bobot penilaian, serta rombongan belajar dan wali kelas.
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={openAddSubjectMenu}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Tambah Mata Pelajaran</span>
                            </button>
                            <button
                              type="button"
                              onClick={openAddClassMenu}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#102B3F] bg-[#F5F7F5] hover:bg-slate-200 border border-slate-300 rounded-lg cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Tambah Kelas</span>
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div className="sm:col-span-2 relative">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              aria-label="Cari Kode atau Nama Mata Pelajaran"
                              value={subjectSearch}
                              onChange={(e) => setSubjectSearch(e.target.value)}
                              placeholder="Cari kode mapel atau nama mata pelajaran..."
                              className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-[#F5F7F5] focus:bg-white focus:outline-none focus:border-[#087A48]"
                            />
                          </div>
                          <select
                            aria-label="Filter Kategori Mata Pelajaran"
                            value={subjectCategoryFilter}
                            onChange={(e) => setSubjectCategoryFilter(e.target.value)}
                            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="ALL">Semua Kategori Mapel</option>
                            <option value="Keislaman">Keislaman</option>
                            <option value="Akademik Umum">Akademik Umum</option>
                            <option value="Teknologi & Bahasa">Teknologi &amp; Bahasa</option>
                            <option value="Muatan Lokal">Muatan Lokal</option>
                          </select>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {filteredSubjects.map((sub) => (
                            <div
                              key={sub.id}
                              className="p-4 rounded-xl bg-[#F5F7F5] border border-slate-200 text-xs space-y-2 flex flex-col justify-between"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono-tabular font-bold text-[#087A48]">
                                      {sub.code}
                                    </span>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-[#102B3F]">
                                      {sub.category}
                                    </span>
                                  </div>
                                  <span className="font-mono-tabular font-bold text-[#102B3F]">
                                    KKM: {sub.kkm}
                                  </span>
                                </div>
                                <div className="font-bold text-sm text-[#102B3F]">
                                  {sub.name}
                                </div>
                                <div className="text-[11px] text-slate-600">
                                  {sub.curriculumFormat}
                                </div>
                              </div>

                              <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between gap-2">
                                {canRoleAccessModule(
                                  activeRole,
                                  'grading',
                                  activeApprovalStatus
                                ) ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setGradeSubjectCode(sub.code);
                                      setActiveModule('grading');
                                      showToast(
                                        `Membuka Input Nilai E-Rapor untuk mapel ${sub.name}.`
                                      );
                                    }}
                                    className="px-2.5 py-1 text-[11px] font-bold text-[#087A48] bg-white border border-[#087A48]/30 hover:bg-[#087A48] hover:text-white rounded-md cursor-pointer"
                                  >
                                    Input Nilai Mapel
                                  </button>
                                ) : (
                                  <span />
                                )}
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditSubjectMenu(sub)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#102B3F] bg-white border border-slate-300 hover:border-[#087A48] rounded-md cursor-pointer"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await deleteSubject(sub.id);
                                      showToast(
                                        `Mata pelajaran "${sub.name}" berhasil dihapus.`
                                      );
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-red-700 bg-red-50 hover:bg-red-100 rounded-md cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Hapus</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Rombongan Belajar & Jadwal Kelas */}
                        <div className="pt-4 border-t border-slate-200 space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-extrabold text-[#102B3F] uppercase tracking-wider">
                              Daftar Rombongan Belajar &amp; Jadwal Kelas ({classes.length})
                            </h4>
                            <button
                              type="button"
                              onClick={openAddClassMenu}
                              className="text-xs font-bold text-[#087A48] hover:underline cursor-pointer"
                            >
                              + Tambah Rombel Baru
                            </button>
                          </div>

                          <div className="space-y-2">
                            {classes.map((c) => (
                              <div
                                key={c.id}
                                className="p-3.5 rounded-xl bg-[#F5F7F5] border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                              >
                                <div className="space-y-0.5">
                                  <div className="font-bold text-[#102B3F]">
                                    Kelas {c.name} (Tingkat {c.gradeLevel}) · TA {c.academicYear}
                                  </div>
                                  <div className="text-slate-600">
                                    Wali Kelas: <strong>{c.homeroomTeacher}</strong>
                                  </div>
                                  <div className="text-[11px] text-slate-500">
                                    Jadwal: {c.scheduleSummary}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => openEditClassMenu(c)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-[#102B3F] bg-white border border-slate-300 hover:border-[#087A48] rounded-lg cursor-pointer"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    <span>Edit Jadwal</span>
                                  </button>
                                  {classes.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await deleteClassRoom(c.id);
                                        showToast(
                                          `Rombongan belajar Kelas ${c.name} berhasil dihapus.`
                                        );
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>Hapus</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* MODAL MENU 1: TAMBAH / EDIT SISWA */}
                      {studentMenuOpen && (
                        <div
                          role="dialog"
                          aria-modal="true"
                          aria-label="Menu Data Siswa SIAKAD"
                          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
                        >
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              if (!stuFullName.trim() || !stuNisn.trim()) {
                                showError('Nama Lengkap Siswa dan NISN wajib diisi.');
                                return;
                              }
                              const payload = {
                                fullName: stuFullName.trim(),
                                nisn: stuNisn.trim(),
                                gender: stuGender,
                                className: stuClassName || 'VII-A',
                                academicYear: stuAcademicYear.trim() || '2027/2028',
                                parentName: stuParentName.trim() || 'Wali Murid Terdaftar',
                                whatsapp: stuWhatsapp.trim() || '082326110578',
                                status: stuStatus,
                              };
                              if (editingStudentId) {
                                await updateStudent(editingStudentId, payload);
                                showToast(
                                  `Data siswa "${payload.fullName}" berhasil diperbarui.`
                                );
                              } else {
                                await addStudent(payload);
                                showToast(
                                  `Siswa baru "${payload.fullName}" berhasil ditambahkan ke Kelas ${payload.className}.`
                                );
                              }
                              setStudentMenuOpen(false);
                            }}
                            className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto"
                          >
                            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
                              <div>
                                <p className="text-[11px] font-extrabold text-[#087A48] uppercase">
                                  MENU SIAKAD · DATABASE PESERTA DIDIK
                                </p>
                                <h3 className="text-lg font-extrabold text-[#102B3F]">
                                  {editingStudentId
                                    ? 'Edit Data Siswa Aktif'
                                    : 'Tambah Siswa Aktif Baru'}
                                </h3>
                              </div>
                              <button
                                type="button"
                                onClick={() => setStudentMenuOpen(false)}
                                aria-label="Tutup Menu Siswa"
                                className="p-1.5 text-slate-500 hover:text-slate-800 bg-[#F5F7F5] rounded-lg cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="sm:col-span-2">
                                <label
                                  htmlFor="siakad-stu-name"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Nama Lengkap Siswa *
                                </label>
                                <input
                                  id="siakad-stu-name"
                                  type="text"
                                  required
                                  value={stuFullName}
                                  onChange={(e) => setStuFullName(e.target.value)}
                                  placeholder="Contoh: Muhammad Rayhan Pratama"
                                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor="siakad-stu-nisn"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  NISN (10 Digit) *
                                </label>
                                <input
                                  id="siakad-stu-nisn"
                                  type="text"
                                  required
                                  value={stuNisn}
                                  onChange={(e) => setStuNisn(e.target.value)}
                                  placeholder="Contoh: 0128391006"
                                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor="siakad-stu-gender"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Jenis Kelamin *
                                </label>
                                <select
                                  id="siakad-stu-gender"
                                  value={stuGender}
                                  onChange={(e) =>
                                    setStuGender(e.target.value as 'L' | 'P')
                                  }
                                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                                >
                                  <option value="L">Laki-Laki (Putra)</option>
                                  <option value="P">Perempuan (Putri)</option>
                                </select>
                              </div>

                              <div>
                                <label
                                  htmlFor="siakad-stu-class"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Rombongan Belajar / Kelas *
                                </label>
                                <select
                                  id="siakad-stu-class"
                                  value={stuClassName}
                                  onChange={(e) => setStuClassName(e.target.value)}
                                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                                >
                                  {classes.map((c) => (
                                    <option key={c.id} value={c.name}>
                                      Kelas {c.name} (Wali: {c.homeroomTeacher})
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label
                                  htmlFor="siakad-stu-status"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Status Akademik *
                                </label>
                                <select
                                  id="siakad-stu-status"
                                  value={stuStatus}
                                  onChange={(e) =>
                                    setStuStatus(
                                      e.target.value as 'Aktif' | 'Alumni' | 'Mutasi'
                                    )
                                  }
                                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                                >
                                  <option value="Aktif">Aktif</option>
                                  <option value="Alumni">Alumni</option>
                                  <option value="Mutasi">Mutasi</option>
                                </select>
                              </div>

                              <div>
                                <label
                                  htmlFor="siakad-stu-parent"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Nama Orang Tua / Wali Murid *
                                </label>
                                <input
                                  id="siakad-stu-parent"
                                  type="text"
                                  value={stuParentName}
                                  onChange={(e) => setStuParentName(e.target.value)}
                                  placeholder="Contoh: Bpk. H. Abdul Karim"
                                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor="siakad-stu-wa"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Nomor WhatsApp Orang Tua / Wali
                                </label>
                                <input
                                  id="siakad-stu-wa"
                                  type="tel"
                                  value={stuWhatsapp}
                                  onChange={(e) => setStuWhatsapp(e.target.value)}
                                  placeholder="082326110578"
                                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                                />
                              </div>

                              <div className="sm:col-span-2">
                                <label
                                  htmlFor="siakad-stu-year"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Tahun Ajaran
                                </label>
                                <input
                                  id="siakad-stu-year"
                                  type="text"
                                  value={stuAcademicYear}
                                  onChange={(e) => setStuAcademicYear(e.target.value)}
                                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
                              <button
                                type="button"
                                onClick={() => {
                                  setStuFullName('Fathiyah Azzahra');
                                  setStuNisn('0128391006');
                                  setStuGender('P');
                                  setStuClassName(classes[0]?.name || 'VII-A');
                                  setStuParentName('Bpk. H. Abdul Karim');
                                  setStuWhatsapp('082326110578');
                                  setStuStatus('Aktif');
                                  showToast('Contoh data siswa berhasil diisi.');
                                }}
                                className="px-3.5 py-2 text-xs font-bold text-[#087A48] bg-[#F5F7F5] hover:bg-slate-200 border border-[#087A48]/30 rounded-lg cursor-pointer"
                              >
                                Isi Contoh Data Siswa
                              </button>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setStudentMenuOpen(false)}
                                  className="px-4 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-300 rounded-lg cursor-pointer"
                                >
                                  Batal
                                </button>
                                <button
                                  type="submit"
                                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                                >
                                  <Save className="w-3.5 h-3.5" />
                                  <span>
                                    {editingStudentId
                                      ? 'Simpan Perubahan Siswa'
                                      : 'Simpan Siswa ke SIAKAD'}
                                  </span>
                                </button>
                              </div>
                            </div>
                          </form>
                        </div>
                      )}

                      {/* MODAL MENU 2: TAMBAH / EDIT GURU */}
                      {teacherMenuOpen && (
                        <div
                          role="dialog"
                          aria-modal="true"
                          aria-label="Menu Data Tenaga Pendidik SIAKAD"
                          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
                        >
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              if (!tchFullName.trim() || !tchSubject.trim()) {
                                showError(
                                  'Nama Lengkap Guru dan Mata Pelajaran Ampuan wajib diisi.'
                                );
                                return;
                              }
                              const payload = {
                                nip:
                                  tchNip.trim() || `1990${Date.now().toString().slice(-6)}`,
                                fullName: tchFullName.trim(),
                                subjectSpecialty: tchSubject.trim(),
                                roleTitle: tchRoleTitle.trim() || 'Guru Mata Pelajaran',
                                phone: tchPhone.trim() || '+06282326110578',
                              };
                              if (editingTeacherId) {
                                await updateTeacher(editingTeacherId, payload);
                                showToast(
                                  `Data guru "${payload.fullName}" berhasil diperbarui.`
                                );
                              } else {
                                await addTeacher(payload);
                                showToast(
                                  `Tenaga pendidik "${payload.fullName}" berhasil ditambahkan.`
                                );
                              }
                              setTeacherMenuOpen(false);
                            }}
                            className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto"
                          >
                            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
                              <div>
                                <p className="text-[11px] font-extrabold text-[#087A48] uppercase">
                                  MENU SIAKAD · TENAGA PENDIDIK &amp; WALI KELAS
                                </p>
                                <h3 className="text-lg font-extrabold text-[#102B3F]">
                                  {editingTeacherId
                                    ? 'Edit Data Tenaga Pendidik'
                                    : 'Tambah Tenaga Pendidik (Guru) Baru'}
                                </h3>
                              </div>
                              <button
                                type="button"
                                onClick={() => setTeacherMenuOpen(false)}
                                aria-label="Tutup Menu Guru"
                                className="p-1.5 text-slate-500 hover:text-slate-800 bg-[#F5F7F5] rounded-lg cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="sm:col-span-2">
                                <label
                                  htmlFor="siakad-tch-name"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Nama Lengkap Guru &amp; Gelar *
                                </label>
                                <input
                                  id="siakad-tch-name"
                                  type="text"
                                  required
                                  value={tchFullName}
                                  onChange={(e) => setTchFullName(e.target.value)}
                                  placeholder="Contoh: Ust. Ahmad Fauzan, S.Pd.I"
                                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor="siakad-tch-nip"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  NIP / NUPTK
                                </label>
                                <input
                                  id="siakad-tch-nip"
                                  type="text"
                                  value={tchNip}
                                  onChange={(e) => setTchNip(e.target.value)}
                                  placeholder="Contoh: 199105142020031002"
                                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor="siakad-tch-phone"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Nomor HP / WhatsApp
                                </label>
                                <input
                                  id="siakad-tch-phone"
                                  type="tel"
                                  value={tchPhone}
                                  onChange={(e) => setTchPhone(e.target.value)}
                                  placeholder="+06282326110578"
                                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                                />
                              </div>

                              <div className="sm:col-span-2">
                                <label
                                  htmlFor="siakad-tch-subject"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Mata Pelajaran Ampuan *
                                </label>
                                <input
                                  id="siakad-tch-subject"
                                  type="text"
                                  required
                                  value={tchSubject}
                                  onChange={(e) => setTchSubject(e.target.value)}
                                  placeholder="Contoh: Bahasa Arab & Kitab Kuning"
                                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                                />
                              </div>

                              <div className="sm:col-span-2">
                                <label
                                  htmlFor="siakad-tch-role"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Jabatan / Tugas Tambahan
                                </label>
                                <select
                                  id="siakad-tch-role"
                                  value={tchRoleTitle}
                                  onChange={(e) => setTchRoleTitle(e.target.value)}
                                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                                >
                                  <option value="Guru Mata Pelajaran">
                                    Guru Mata Pelajaran
                                  </option>
                                  <option value="Wali Kelas & Guru Mapel">
                                    Wali Kelas &amp; Guru Mapel
                                  </option>
                                  <option value="Koordinator Kurikulum Keislaman">
                                    Koordinator Kurikulum Keislaman
                                  </option>
                                  <option value="Kepala Laboratorium Komputer">
                                    Kepala Laboratorium Komputer
                                  </option>
                                  <option value="Pembina Tahfidz Al-Qur'an">
                                    Pembina Tahfidz Al-Qur&apos;an
                                  </option>
                                  <option value="Waka Kesiswaan">Waka Kesiswaan</option>
                                </select>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
                              <button
                                type="button"
                                onClick={() => {
                                  setTchFullName('Ust. Ahmad Fauzan, S.Pd.I');
                                  setTchNip('199105142020031002');
                                  setTchSubject('Bahasa Arab & Nahwu Shorof');
                                  setTchRoleTitle('Pembina Tahfidz Al-Qur\'an');
                                  setTchPhone('+06282326110578');
                                  showToast('Contoh data guru berhasil diisi.');
                                }}
                                className="px-3.5 py-2 text-xs font-bold text-[#087A48] bg-[#F5F7F5] hover:bg-slate-200 border border-[#087A48]/30 rounded-lg cursor-pointer"
                              >
                                Isi Contoh Data Guru
                              </button>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setTeacherMenuOpen(false)}
                                  className="px-4 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-300 rounded-lg cursor-pointer"
                                >
                                  Batal
                                </button>
                                <button
                                  type="submit"
                                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                                >
                                  <Save className="w-3.5 h-3.5" />
                                  <span>
                                    {editingTeacherId
                                      ? 'Simpan Perubahan Guru'
                                      : 'Simpan Guru ke SIAKAD'}
                                  </span>
                                </button>
                              </div>
                            </div>
                          </form>
                        </div>
                      )}

                      {/* MODAL MENU 3: TAMBAH / EDIT MATA PELAJARAN */}
                      {subjectMenuOpen && (
                        <div
                          role="dialog"
                          aria-modal="true"
                          aria-label="Menu Mata Pelajaran SIAKAD"
                          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
                        >
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              if (!subjCode.trim() || !subjName.trim()) {
                                showError(
                                  'Kode Mata Pelajaran dan Nama Mata Pelajaran wajib diisi.'
                                );
                                return;
                              }
                              const payload = {
                                code: subjCode.trim().toUpperCase(),
                                name: subjName.trim(),
                                category: subjCategory,
                                kkm: Math.min(100, Math.max(0, Number(subjKkm) || 75)),
                                curriculumFormat:
                                  subjCurriculumFormat.trim() ||
                                  'Kurikulum Madrasah Terpadu (25% Tugas, 25% UTS, 30% UAS, 20% Praktik)',
                              };
                              if (editingSubjectId) {
                                await updateSubject(editingSubjectId, payload);
                                showToast(
                                  `Mata pelajaran "${payload.name}" berhasil diperbarui.`
                                );
                              } else {
                                await addSubject(payload);
                                showToast(
                                  `Mata pelajaran baru "${payload.name}" (${payload.code}) berhasil ditambahkan.`
                                );
                              }
                              setSubjectMenuOpen(false);
                            }}
                            className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto"
                          >
                            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
                              <div>
                                <p className="text-[11px] font-extrabold text-[#087A48] uppercase">
                                  MENU SIAKAD · KURIKULUM &amp; MATA PELAJARAN
                                </p>
                                <h3 className="text-lg font-extrabold text-[#102B3F]">
                                  {editingSubjectId
                                    ? 'Edit Mata Pelajaran & KKM'
                                    : 'Tambah Mata Pelajaran Baru'}
                                </h3>
                              </div>
                              <button
                                type="button"
                                onClick={() => setSubjectMenuOpen(false)}
                                aria-label="Tutup Menu Mata Pelajaran"
                                className="p-1.5 text-slate-500 hover:text-slate-800 bg-[#F5F7F5] rounded-lg cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label
                                  htmlFor="siakad-subj-code"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Kode Mata Pelajaran *
                                </label>
                                <input
                                  id="siakad-subj-code"
                                  type="text"
                                  required
                                  value={subjCode}
                                  onChange={(e) => setSubjCode(e.target.value)}
                                  placeholder="Contoh: BHS-ARB"
                                  className="w-full px-3 py-2 text-xs font-mono-tabular uppercase border border-slate-300 rounded-lg"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor="siakad-subj-kkm"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Nilai KKM (0–100) *
                                </label>
                                <input
                                  id="siakad-subj-kkm"
                                  type="number"
                                  min={0}
                                  max={100}
                                  required
                                  value={subjKkm}
                                  onChange={(e) => setSubjKkm(Number(e.target.value))}
                                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                                />
                              </div>

                              <div className="sm:col-span-2">
                                <label
                                  htmlFor="siakad-subj-name"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Nama Mata Pelajaran *
                                </label>
                                <input
                                  id="siakad-subj-name"
                                  type="text"
                                  required
                                  value={subjName}
                                  onChange={(e) => setSubjName(e.target.value)}
                                  placeholder="Contoh: Bahasa Arab & Nahwu Shorof"
                                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                                />
                              </div>

                              <div className="sm:col-span-2">
                                <label
                                  htmlFor="siakad-subj-cat"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Kategori Mata Pelajaran *
                                </label>
                                <select
                                  id="siakad-subj-cat"
                                  value={subjCategory}
                                  onChange={(e) =>
                                    setSubjCategory(
                                      e.target.value as
                                        | 'Keislaman'
                                        | 'Akademik Umum'
                                        | 'Teknologi & Bahasa'
                                        | 'Muatan Lokal'
                                    )
                                  }
                                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                                >
                                  <option value="Keislaman">
                                    Keislaman (PAI, Akidah, Fikih, SKI, Tahfidz)
                                  </option>
                                  <option value="Akademik Umum">
                                    Akademik Umum (Matematika, IPA, IPS, PPKn)
                                  </option>
                                  <option value="Teknologi & Bahasa">
                                    Teknologi &amp; Bahasa (Informatika, B. Arab, B. Inggris)
                                  </option>
                                  <option value="Muatan Lokal">
                                    Muatan Lokal (Ke-NU-an Aswaja, B. Jawa, Kitab)
                                  </option>
                                </select>
                              </div>

                              <div className="sm:col-span-2">
                                <label
                                  htmlFor="siakad-subj-format"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Format Kurikulum &amp; Bobot Penilaian
                                </label>
                                <input
                                  id="siakad-subj-format"
                                  type="text"
                                  value={subjCurriculumFormat}
                                  onChange={(e) =>
                                    setSubjCurriculumFormat(e.target.value)
                                  }
                                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
                              <button
                                type="button"
                                onClick={() => {
                                  setSubjCode('BHS-ARB');
                                  setSubjName('Bahasa Arab & Percakapan');
                                  setSubjCategory('Teknologi & Bahasa');
                                  setSubjKkm(75);
                                  setSubjCurriculumFormat(
                                    'Kurikulum Kemenag Terpadu (25% Tugas, 25% UTS, 30% UAS, 20% Praktik)'
                                  );
                                  showToast('Contoh mata pelajaran berhasil diisi.');
                                }}
                                className="px-3.5 py-2 text-xs font-bold text-[#087A48] bg-[#F5F7F5] hover:bg-slate-200 border border-[#087A48]/30 rounded-lg cursor-pointer"
                              >
                                Isi Contoh Mata Pelajaran
                              </button>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSubjectMenuOpen(false)}
                                  className="px-4 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-300 rounded-lg cursor-pointer"
                                >
                                  Batal
                                </button>
                                <button
                                  type="submit"
                                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                                >
                                  <Save className="w-3.5 h-3.5" />
                                  <span>
                                    {editingSubjectId
                                      ? 'Simpan Perubahan Mapel'
                                      : 'Simpan Mata Pelajaran'}
                                  </span>
                                </button>
                              </div>
                            </div>
                          </form>
                        </div>
                      )}

                      {/* MODAL MENU 4: TAMBAH / EDIT ROMBONGAN BELAJAR & JADWAL KELAS */}
                      {classMenuOpen && (
                        <div
                          role="dialog"
                          aria-modal="true"
                          aria-label="Menu Rombongan Belajar dan Jadwal Kelas"
                          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
                        >
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              if (!clsName.trim()) {
                                showError('Nama Kelas (misal: VII-B) wajib diisi.');
                                return;
                              }
                              const payload = {
                                name: clsName.trim().toUpperCase(),
                                gradeLevel: clsGradeLevel,
                                homeroomTeacher:
                                  clsHomeroomTeacher.trim() ||
                                  teachers[0]?.fullName ||
                                  'Wali Kelas',
                                academicYear: clsAcademicYear.trim() || '2027/2028',
                                scheduleSummary:
                                  clsScheduleSummary.trim() ||
                                  'Senin–Sabtu (07.00–13.45 WIB) · Pembelajaran Terpadu',
                              };
                              if (editingClassId) {
                                await updateClassRoom(editingClassId, payload);
                                showToast(
                                  `Rombel & jadwal Kelas ${payload.name} berhasil diperbarui.`
                                );
                              } else {
                                await addClassRoom(payload);
                                showToast(
                                  `Rombongan belajar Kelas ${payload.name} berhasil ditambahkan.`
                                );
                              }
                              setClassMenuOpen(false);
                            }}
                            className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto"
                          >
                            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
                              <div>
                                <p className="text-[11px] font-extrabold text-[#087A48] uppercase">
                                  MENU SIAKAD · ROMBONGAN BELAJAR &amp; JADWAL
                                </p>
                                <h3 className="text-lg font-extrabold text-[#102B3F]">
                                  {editingClassId
                                    ? 'Edit Kelas & Jadwal Pelajaran'
                                    : 'Tambah Kelas & Jadwal Baru'}
                                </h3>
                              </div>
                              <button
                                type="button"
                                onClick={() => setClassMenuOpen(false)}
                                aria-label="Tutup Menu Kelas"
                                className="p-1.5 text-slate-500 hover:text-slate-800 bg-[#F5F7F5] rounded-lg cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label
                                  htmlFor="siakad-cls-name"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Nama Rombel / Kelas *
                                </label>
                                <input
                                  id="siakad-cls-name"
                                  type="text"
                                  required
                                  value={clsName}
                                  onChange={(e) => setClsName(e.target.value)}
                                  placeholder="Contoh: VII-B atau VIII-A"
                                  className="w-full px-3 py-2 text-xs font-mono-tabular uppercase border border-slate-300 rounded-lg"
                                />
                              </div>

                              <div>
                                <label
                                  htmlFor="siakad-cls-level"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Tingkat Kelas *
                                </label>
                                <select
                                  id="siakad-cls-level"
                                  value={clsGradeLevel}
                                  onChange={(e) =>
                                    setClsGradeLevel(
                                      e.target.value as 'VII' | 'VIII' | 'IX'
                                    )
                                  }
                                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                                >
                                  <option value="VII">Kelas VII</option>
                                  <option value="VIII">Kelas VIII</option>
                                  <option value="IX">Kelas IX</option>
                                </select>
                              </div>

                              <div>
                                <label
                                  htmlFor="siakad-cls-wali"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Wali Kelas *
                                </label>
                                <select
                                  id="siakad-cls-wali"
                                  value={clsHomeroomTeacher}
                                  onChange={(e) => setClsHomeroomTeacher(e.target.value)}
                                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                                >
                                  {teachers.map((t) => (
                                    <option key={t.id} value={t.fullName}>
                                      {t.fullName}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label
                                  htmlFor="siakad-cls-year"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Tahun Ajaran
                                </label>
                                <input
                                  id="siakad-cls-year"
                                  type="text"
                                  value={clsAcademicYear}
                                  onChange={(e) => setClsAcademicYear(e.target.value)}
                                  className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                                />
                              </div>

                              <div className="sm:col-span-2">
                                <label
                                  htmlFor="siakad-cls-schedule"
                                  className="block text-xs font-bold text-[#102B3F] mb-1"
                                >
                                  Ringkasan Jadwal Pelajaran &amp; Praktikum
                                </label>
                                <textarea
                                  id="siakad-cls-schedule"
                                  rows={2}
                                  value={clsScheduleSummary}
                                  onChange={(e) => setClsScheduleSummary(e.target.value)}
                                  placeholder="Senin–Sabtu (07.00–13.45 WIB) · Tadarus, Praktikum Lab & Tahfidz..."
                                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
                              <button
                                type="button"
                                onClick={() => {
                                  setClsName('VII-B');
                                  setClsGradeLevel('VII');
                                  setClsHomeroomTeacher(
                                    teachers[0]?.fullName ||
                                      'Ust. Drs. H. M. Arifin, M.Pd.I'
                                  );
                                  setClsAcademicYear('2027/2028');
                                  setClsScheduleSummary(
                                    'Senin–Sabtu (07.00–13.45 WIB) · Tahfidz Pagi & Lab Komputer Selasa/Jumat'
                                  );
                                  showToast('Contoh kelas & jadwal berhasil diisi.');
                                }}
                                className="px-3.5 py-2 text-xs font-bold text-[#087A48] bg-[#F5F7F5] hover:bg-slate-200 border border-[#087A48]/30 rounded-lg cursor-pointer"
                              >
                                Isi Contoh Kelas
                              </button>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setClassMenuOpen(false)}
                                  className="px-4 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-300 rounded-lg cursor-pointer"
                                >
                                  Batal
                                </button>
                                <button
                                  type="submit"
                                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                                >
                                  <Save className="w-3.5 h-3.5" />
                                  <span>
                                    {editingClassId
                                      ? 'Simpan Perubahan Kelas'
                                      : 'Simpan Kelas & Jadwal'}
                                  </span>
                                </button>
                              </div>
                            </div>
                          </form>
                        </div>
                      )}
                    </div>
                  );
                })()}

              {/* MODULE 5: INPUT NILAI & E-RAPOR */}
              {activeModule === 'grading' &&
                canRoleAccessModule(activeRole, 'grading', activeApprovalStatus) && (
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
                    <div>
                      <h2 className="text-base font-extrabold text-[#102B3F]">
                        Input Nilai Akademik, Absensi &amp; Kalkulasi Rapor Digital
                      </h2>
                      <p className="text-xs text-slate-500">
                        Perhitungan otomatis nilai akhir (25% Tugas, 25% UTS, 30% UAS, 20% Praktik) beserta predikat capaian kompetensi dan peringkat kelas.
                      </p>
                    </div>

                    <form
                      onSubmit={handleGradeSubmit}
                      className="p-5 rounded-xl bg-[#F5F7F5] border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4"
                    >
                      <div>
                        <label
                          htmlFor="grade-student"
                          className="block text-xs font-bold text-[#102B3F] mb-1"
                        >
                          Pilih Siswa
                        </label>
                        <select
                          id="grade-student"
                          value={gradeStudentNisn}
                          onChange={(e) => setGradeStudentNisn(e.target.value)}
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        >
                          {students.map((s) => (
                            <option key={s.id} value={s.nisn}>
                              {s.fullName} ({s.nisn})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="grade-subject"
                          className="block text-xs font-bold text-[#102B3F] mb-1"
                        >
                          Mata Pelajaran
                        </label>
                        <select
                          id="grade-subject"
                          value={gradeSubjectCode}
                          onChange={(e) => setGradeSubjectCode(e.target.value)}
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        >
                          {subjects.map((sub) => (
                            <option key={sub.id} value={sub.code}>
                              {sub.name} ({sub.code})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor="score-tugas"
                            className="block text-[11px] font-bold text-[#102B3F] mb-1"
                          >
                            Nilai Tugas
                          </label>
                          <input
                            id="score-tugas"
                            type="number"
                            min={0}
                            max={100}
                            value={scoreTugas}
                            onChange={(e) => setScoreTugas(Number(e.target.value))}
                            className="w-full px-2.5 py-2 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="score-uts"
                            className="block text-[11px] font-bold text-[#102B3F] mb-1"
                          >
                            Nilai UTS
                          </label>
                          <input
                            id="score-uts"
                            type="number"
                            min={0}
                            max={100}
                            value={scoreUts}
                            onChange={(e) => setScoreUts(Number(e.target.value))}
                            className="w-full px-2.5 py-2 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor="score-uas"
                            className="block text-[11px] font-bold text-[#102B3F] mb-1"
                          >
                            Nilai UAS
                          </label>
                          <input
                            id="score-uas"
                            type="number"
                            min={0}
                            max={100}
                            value={scoreUas}
                            onChange={(e) => setScoreUas(Number(e.target.value))}
                            className="w-full px-2.5 py-2 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="score-praktik"
                            className="block text-[11px] font-bold text-[#102B3F] mb-1"
                          >
                            Nilai Praktik
                          </label>
                          <input
                            id="score-praktik"
                            type="number"
                            min={0}
                            max={100}
                            value={scorePraktik}
                            onChange={(e) => setScorePraktik(Number(e.target.value))}
                            className="w-full px-2.5 py-2 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="sm:col-span-2 flex items-end justify-end">
                        <button
                          type="submit"
                          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                        >
                          <Save className="w-4 h-4" />
                          <span>Simpan Nilai ke Rapor Digital</span>
                        </button>
                      </div>
                    </form>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2.5 px-3 font-bold">Siswa</th>
                            <th className="py-2.5 px-3 font-bold">Mata Pelajaran</th>
                            <th className="py-2.5 px-3 font-bold text-right">Tugas</th>
                            <th className="py-2.5 px-3 font-bold text-right">UTS</th>
                            <th className="py-2.5 px-3 font-bold text-right">UAS</th>
                            <th className="py-2.5 px-3 font-bold text-right">Praktik</th>
                            <th className="py-2.5 px-3 font-bold text-right">
                              Nilai Akhir
                            </th>
                            <th className="py-2.5 px-3 font-bold">Predikat</th>
                            <th className="py-2.5 px-3 font-bold text-right">
                              Hubungi Wali
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/70">
                          {grades.map((g) => {
                            const matchedStudent = students.find(
                              (s) => s.nisn === g.studentNisn
                            );
                            return (
                              <tr key={g.id}>
                                <td className="py-2.5 px-3 font-bold text-[#102B3F]">
                                  {g.studentName}
                                </td>
                                <td className="py-2.5 px-3">{g.subjectName}</td>
                                <td className="py-2.5 px-3 text-right font-mono-tabular">
                                  {g.tugas}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono-tabular">
                                  {g.uts}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono-tabular">
                                  {g.uas}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono-tabular">
                                  {g.praktik}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono-tabular font-bold text-[#087A48]">
                                  {g.finalScore}
                                </td>
                                <td className="py-2.5 px-3 font-bold text-[#102B3F]">
                                  {g.predicate}
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setWaContactTarget({
                                        recipientName:
                                          matchedStudent?.parentName ||
                                          `Wali Murid ${g.studentName}`,
                                        recipientRoleLabel: `Wali Murid Kelas ${g.className}`,
                                        phone:
                                          matchedStudent?.whatsapp ||
                                          cms.topBar.whatsappDisplay,
                                        studentName: g.studentName,
                                        defaultTemplateId: 'academic_progress',
                                      })
                                    }
                                    aria-label={`Hubungi WA wali ${g.studentName}`}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
                                  >
                                    <WhatsAppIcon className="w-3 h-3 text-white" />
                                    <span>WA Wali</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

              {/* MODULE 6: PORTAL SISWA & WALI MURID (PERINGKAT SATU KELAS & DETAIL ANAK DIDIK) */}
              {activeModule === 'student_portal' &&
                canRoleAccessModule(
                  activeRole,
                  'student_portal',
                  activeApprovalStatus
                ) && (
                  <div className="space-y-6">
                    {/* SECTION A: PERINGKAT HASIL BELAJAR SATU KELAS (BERDASARKAN RANKING) */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-5 no-print">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                        <div>
                          <p className="text-xs font-extrabold text-[#087A48] flex items-center gap-1.5">
                            <Trophy className="w-4 h-4 text-[#C8A44D]" />
                            <span>
                              REKAPITULASI &amp; PERINGKAT HASIL BELAJAR SATU KELAS (BERDASARKAN RANKING)
                            </span>
                          </p>
                          <h2 className="text-lg font-extrabold text-[#102B3F] mt-0.5">
                            Klasemen Akademik Kelas {selectedRankingClass} — MTs NU NURUSSALAM KUDUS
                          </h2>
                          <p className="text-xs text-slate-500">
                            Wali Murid dapat memantau hasil belajar seluruh siswa dalam satu kelas berdasarkan peringkat, sekaligus memeriksa rincian nilai anak didiknya secara detail.
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <label
                            htmlFor="select-ranking-class"
                            className="text-xs font-bold text-[#102B3F]"
                          >
                            Kelas:
                          </label>
                          <select
                            id="select-ranking-class"
                            value={selectedRankingClass}
                            onChange={(e) => setSelectedRankingClass(e.target.value)}
                            className="px-3 py-2 text-xs font-bold border border-slate-300 rounded-lg bg-white"
                          >
                            {classes.map((c) => (
                              <option key={c.id} value={c.name}>
                                Kelas {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Class Ranking Summary Metrics */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="p-4 rounded-xl bg-[#F5F7F5] border border-slate-200">
                          <span className="text-xs text-slate-500 block">
                            Anak Didik Terpilih / Terhubung
                          </span>
                          <strong className="text-sm font-extrabold text-[#102B3F] block mt-0.5">
                            {verifiedStudent?.fullName || '-'}
                          </strong>
                          <span className="text-[11px] font-mono-tabular text-[#087A48] font-bold">
                            NISN: {verifiedStudent?.nisn || '-'}
                          </span>
                        </div>

                        <div className="p-4 rounded-xl bg-[#F5F7F5] border border-slate-200">
                          <span className="text-xs text-slate-500 block">
                            Peringkat Anak Didik di Kelas {selectedRankingClass}
                          </span>
                          <strong className="text-lg font-mono-tabular font-extrabold text-[#087A48] block mt-0.5">
                            Peringkat #{verifiedStudentRanking?.rank || '-'} dari{' '}
                            {classRankings.length} Siswa
                          </strong>
                          <span className="text-[11px] text-slate-600">
                            Rata-rata Anak:{' '}
                            <strong className="font-mono-tabular">
                              {verifiedStudentRanking?.averageScore || 0}
                            </strong>{' '}
                            (Predikat {verifiedStudentRanking?.predicate || '-'})
                          </span>
                        </div>

                        <div className="p-4 rounded-xl bg-[#F5F7F5] border border-slate-200">
                          <span className="text-xs text-slate-500 block">
                            Rata-Rata Nilai Kelas {selectedRankingClass}
                          </span>
                          <strong className="text-lg font-mono-tabular font-extrabold text-[#102B3F] block mt-0.5">
                            {classAverageScore}
                          </strong>
                          <span className="text-[11px] text-slate-600">
                            Selisih terhadap rata-rata kelas:{' '}
                            <strong className="font-mono-tabular text-[#087A48]">
                              {verifiedStudentRanking
                                ? (
                                    Math.round(
                                      (verifiedStudentRanking.averageScore -
                                        classAverageScore) *
                                        10
                                    ) / 10
                                  ).toFixed(1)
                                : '0'}
                            </strong>{' '}
                            poin
                          </span>
                        </div>
                      </div>

                      {/* Full Class Ranking Table */}
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500">
                              <th className="py-3 px-3 font-bold">Ranking</th>
                              <th className="py-3 px-3 font-bold">Nama Siswa &amp; NISN</th>
                              <th className="py-3 px-3 font-bold">Orang Tua / Wali</th>
                              <th className="py-3 px-3 font-bold text-right">
                                Jml Mapel
                              </th>
                              <th className="py-3 px-3 font-bold text-right">
                                Total Nilai
                              </th>
                              <th className="py-3 px-3 font-bold text-right">
                                Rata-Rata
                              </th>
                              <th className="py-3 px-3 font-bold">Predikat</th>
                              <th className="py-3 px-3 font-bold text-right">
                                Detail Hasil Belajar
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/70">
                            {classRankings.map((entry) => {
                              const isSelectedChild =
                                entry.nisn === verifiedStudent?.nisn;
                              const isOwnAccountChild = entry.nisn === ownChildNisn;
                              return (
                                <tr
                                  key={entry.nisn}
                                  className={
                                    isSelectedChild
                                      ? 'bg-emerald-50/90 font-semibold'
                                      : 'hover:bg-slate-50'
                                  }
                                >
                                  <td className="py-3 px-3 font-mono-tabular">
                                    <span
                                      className={`inline-flex items-center justify-center w-7 h-7 rounded-lg font-extrabold ${
                                        entry.rank === 1
                                          ? 'bg-[#C8A44D] text-[#102B3F]'
                                          : entry.rank === 2
                                          ? 'bg-slate-300 text-[#102B3F]'
                                          : entry.rank === 3
                                          ? 'bg-amber-700/20 text-amber-900'
                                          : 'bg-[#F5F7F5] text-slate-700'
                                      }`}
                                    >
                                      #{entry.rank}
                                    </span>
                                  </td>
                                  <td className="py-3 px-3">
                                    <div className="font-bold text-[#102B3F] flex flex-wrap items-center gap-1.5">
                                      <span>{entry.fullName}</span>
                                      {isOwnAccountChild && (
                                        <span className="text-[10px] font-extrabold text-[#087A48] underline">
                                          (Anak Didik Anda)
                                        </span>
                                      )}
                                    </div>
                                    <div className="font-mono-tabular text-slate-500">
                                      NISN: {entry.nisn}
                                    </div>
                                  </td>
                                  <td className="py-3 px-3 text-slate-700">
                                    {entry.parentName}
                                  </td>
                                  <td className="py-3 px-3 text-right font-mono-tabular">
                                    {entry.subjectCount} Mapel
                                  </td>
                                  <td className="py-3 px-3 text-right font-mono-tabular font-bold text-[#102B3F]">
                                    {entry.totalScore}
                                  </td>
                                  <td className="py-3 px-3 text-right font-mono-tabular font-extrabold text-[#087A48]">
                                    {entry.averageScore}
                                  </td>
                                  <td className="py-3 px-3 font-extrabold text-[#102B3F]">
                                    {entry.predicate}
                                  </td>
                                  <td className="py-3 px-3 text-right">
                                    <button
                                      type="button"
                                      onClick={() => setVerifiedChildNisn(entry.nisn)}
                                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                                        isSelectedChild
                                          ? 'bg-[#087A48] text-white'
                                          : 'bg-[#F5F7F5] hover:bg-slate-200 text-[#102B3F] border border-slate-300'
                                      }`}
                                    >
                                      {isSelectedChild
                                        ? 'Sedang Ditampilkan'
                                        : 'Lihat Detail Rapor'}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* SECTION B: DETAIL HASIL BELAJAR & E-RAPOR ANAK DIDIK */}
                    <div className="bg-white border-2 border-[#087A48] rounded-2xl p-6 sm:p-8 space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
                        <div>
                          <p className="text-xs font-bold text-[#087A48]">
                            LAPORAN DETAIL CAPAIAN HASIL BELAJAR ANAK DIDIK · E-RAPOR DIGITAL
                          </p>
                          <h2 className="text-xl font-extrabold text-[#102B3F] mt-0.5">
                            Detail Nilai Akademik: {verifiedStudent?.fullName} (Peringkat #
                            {verifiedStudentRanking?.rank || '-'} di Kelas{' '}
                            {verifiedStudent?.className})
                          </h2>
                          <p className="text-xs text-slate-500">
                            MTs NU NURUSSALAM KUDUS · NPSN: 20364157 · Akreditasi A · JL. RAYA BESITO NO. 47 A RT. 4 RW. V, Kec. Gebog, Kab. Kudus · TA 2027/2028
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 no-print">
                          <select
                            aria-label="Pilih NISN Anak Didik"
                            value={verifiedChildNisn}
                            onChange={(e) => setVerifiedChildNisn(e.target.value)}
                            className="px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg bg-white"
                          >
                            {students.map((s) => (
                              <option key={s.id} value={s.nisn}>
                                {s.fullName} (NISN: {s.nisn})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              setWaContactTarget({
                                recipientName: 'Admin MTs NU NURUSSALAM KUDUS',
                                recipientRoleLabel: 'Layanan Administrasi & Akademik',
                                phone: cms.topBar.whatsappDisplay,
                                studentName: verifiedStudent?.fullName,
                                defaultTemplateId: 'contact_admin',
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg cursor-pointer"
                          >
                            <WhatsAppIcon className="w-3.5 h-3.5 text-white" />
                            <span>WA Admin ({cms.topBar.whatsappDisplay})</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleDownloadStudentReportTxt}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#102B3F] bg-[#F5F7F5] hover:bg-slate-200 border border-slate-300 rounded-lg cursor-pointer"
                          >
                            <span>Unduh Transkrip (.TXT)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Cetak Rapor PDF</span>
                          </button>
                        </div>
                      </div>

                      {verifiedStudent && (
                        <>
                          {/* Student Biodata & Ranking Summary Grid */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 p-4 rounded-xl bg-[#F5F7F5] border border-slate-200 text-xs">
                            <div>
                              <span className="text-slate-500 block">
                                Nama Peserta Didik
                              </span>
                              <strong className="text-sm text-[#102B3F]">
                                {verifiedStudent.fullName}
                              </strong>
                            </div>
                            <div>
                              <span className="text-slate-500 block">NISN</span>
                              <strong className="text-sm font-mono-tabular text-[#102B3F]">
                                {verifiedStudent.nisn}
                              </strong>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Kelas / Rombel</span>
                              <strong className="text-sm text-[#102B3F]">
                                Kelas {verifiedStudent.className}
                              </strong>
                            </div>
                            <div>
                              <span className="text-slate-500 block">
                                Orang Tua / Wali
                              </span>
                              <strong className="text-sm text-[#102B3F]">
                                {verifiedStudent.parentName}
                              </strong>
                            </div>
                            <div>
                              <span className="text-slate-500 block">
                                Peringkat Kelas
                              </span>
                              <strong className="text-sm font-mono-tabular text-[#087A48]">
                                Ranking #{verifiedStudentRanking?.rank || '-'} /{' '}
                                {classRankings.length} Siswa
                              </strong>
                            </div>
                            <div>
                              <span className="text-slate-500 block">
                                Nilai Rata-Rata &amp; Predikat
                              </span>
                              <strong className="text-sm font-mono-tabular text-[#102B3F]">
                                {verifiedStudentRanking?.averageScore || 0} (Predikat{' '}
                                {verifiedStudentRanking?.predicate || '-'})
                              </strong>
                            </div>
                          </div>

                          {/* Detailed Component Scores Table (Tugas, UTS, UAS, Praktik, Nilai Akhir, Predikat, Deskripsi) */}
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="border-b border-slate-200 text-slate-500">
                                  <th className="py-3 px-3 font-bold">Kode</th>
                                  <th className="py-3 px-3 font-bold">Mata Pelajaran</th>
                                  <th className="py-3 px-3 font-bold text-right">
                                    Tugas (25%)
                                  </th>
                                  <th className="py-3 px-3 font-bold text-right">
                                    UTS (25%)
                                  </th>
                                  <th className="py-3 px-3 font-bold text-right">
                                    UAS (30%)
                                  </th>
                                  <th className="py-3 px-3 font-bold text-right">
                                    Praktik (20%)
                                  </th>
                                  <th className="py-3 px-3 font-bold text-right">
                                    Nilai Akhir
                                  </th>
                                  <th className="py-3 px-3 font-bold">Predikat</th>
                                  <th className="py-3 px-3 font-bold">
                                    Deskripsi Capaian Kompetensi
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-200/70">
                                {verifiedStudentGrades.map((g) => (
                                  <tr key={g.id} className="hover:bg-slate-50">
                                    <td className="py-3 px-3 font-mono-tabular font-bold text-[#087A48]">
                                      {g.subjectCode}
                                    </td>
                                    <td className="py-3 px-3 font-bold text-[#102B3F]">
                                      {g.subjectName}
                                    </td>
                                    <td className="py-3 px-3 text-right font-mono-tabular">
                                      {g.tugas}
                                    </td>
                                    <td className="py-3 px-3 text-right font-mono-tabular">
                                      {g.uts}
                                    </td>
                                    <td className="py-3 px-3 text-right font-mono-tabular">
                                      {g.uas}
                                    </td>
                                    <td className="py-3 px-3 text-right font-mono-tabular">
                                      {g.praktik}
                                    </td>
                                    <td className="py-3 px-3 text-right font-mono-tabular font-extrabold text-[#102B3F]">
                                      {g.finalScore}
                                    </td>
                                    <td className="py-3 px-3 font-extrabold text-[#087A48]">
                                      {g.predicate}
                                    </td>
                                    <td className="py-3 px-3 text-slate-600">
                                      {g.description}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          {/* Attendance & Academic Note Summary */}
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-200 text-xs">
                            <div className="p-3.5 rounded-xl bg-[#F5F7F5] border border-slate-200">
                              <span className="text-slate-500 block">
                                Rekap Kehadiran (Hadir)
                              </span>
                              <strong className="text-sm font-mono-tabular text-[#087A48]">
                                {verifiedStudentGrades[0]?.attendanceHadir ?? 112} Hari
                                Efektif
                              </strong>
                            </div>
                            <div className="p-3.5 rounded-xl bg-[#F5F7F5] border border-slate-200">
                              <span className="text-slate-500 block">
                                Izin / Keperluan
                              </span>
                              <strong className="text-sm font-mono-tabular text-[#102B3F]">
                                {verifiedStudentGrades[0]?.attendanceIzin ?? 1} Hari
                              </strong>
                            </div>
                            <div className="p-3.5 rounded-xl bg-[#F5F7F5] border border-slate-200">
                              <span className="text-slate-500 block">Sakit</span>
                              <strong className="text-sm font-mono-tabular text-[#102B3F]">
                                {verifiedStudentGrades[0]?.attendanceSakit ?? 0} Hari
                              </strong>
                            </div>
                            <div className="p-3.5 rounded-xl bg-[#F5F7F5] border border-slate-200 flex items-center gap-2">
                              <Award className="w-5 h-5 text-[#C8A44D] shrink-0" />
                              <div>
                                <span className="text-slate-500 block">
                                  Status Ketuntasan
                                </span>
                                <strong className="text-[#087A48]">
                                  Tuntas Seluruh Kompetensi
                                </strong>
                              </div>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}

              {/* MODULE 7: FONNTE WHATSAPP GATEWAY & SECURITY AUDIT LOG */}
              {activeModule === 'fonnte_security' &&
                canRoleAccessModule(
                  activeRole,
                  'fonnte_security',
                  activeApprovalStatus
                ) && (
                  <div className="space-y-6">
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="text-base font-extrabold text-[#102B3F] flex items-center gap-2">
                            <MessageSquareShare className="w-4 h-4 text-[#087A48]" />
                            <span>
                              Integrasi Fonnte WhatsApp Gateway (Server-Side Token Architecture)
                            </span>
                          </h2>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Token Fonnte disimpan secara eksklusif di environment backend (`FONNTE_API_TOKEN` di `.env`) dan tidak pernah diekspos di bundle frontend.
                          </p>
                        </div>
                      </div>

                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const res = await sendFonnteNotification({
                            targetPhone: fonnteTargetPhone,
                            recipientName: fonnteRecipient,
                            type: 'selection_result',
                            regNumber: 'SPMB-2027-1001-001',
                            statusLabel: 'LULUS SELEKSI & TERVERIFIKASI',
                          });
                          setLastFonntePreview(res.message);
                          showToast(
                            `Notifikasi WhatsApp Fonnte berhasil dikirim ke ${fonnteTargetPhone}.`
                          );
                        }}
                        className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-[#F5F7F5] border border-slate-200"
                      >
                        <input
                          type="tel"
                          aria-label="Nomor WhatsApp Tujuan Uji"
                          value={fonnteTargetPhone}
                          onChange={(e) => setFonnteTargetPhone(e.target.value)}
                          placeholder="Nomor WA Tujuan..."
                          className="px-3 py-2 text-xs font-mono-tabular bg-white border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          aria-label="Nama Penerima Notifikasi"
                          value={fonnteRecipient}
                          onChange={(e) => setFonnteRecipient(e.target.value)}
                          placeholder="Nama Penerima..."
                          className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                        >
                          Uji Kirim Notifikasi Fonnte
                        </button>
                      </form>

                      {lastFonntePreview && (
                        <div className="p-4 rounded-xl bg-slate-900 text-emerald-300 text-xs font-mono whitespace-pre-wrap">
                          {lastFonntePreview}
                        </div>
                      )}
                    </div>

                    {/* Audit Log Table */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                      <h3 className="text-sm font-extrabold text-[#102B3F]">
                        Audit Log Keamanan, RBAC &amp; Aktivitas Sistem ({auditLogs.length})
                      </h3>
                      <div className="space-y-2 max-h-72 overflow-y-auto">
                        {auditLogs.map((log) => (
                          <div
                            key={log.id}
                            className="p-3 rounded-xl bg-[#F5F7F5] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                          >
                            <div className="space-y-0.5">
                              <div className="font-mono-tabular font-bold text-[#087A48]">
                                {log.action} · {log.channel}
                              </div>
                              <div className="text-[#102B3F] font-medium">
                                {log.summary}
                              </div>
                            </div>
                            <div className="text-right font-mono-tabular text-slate-500 shrink-0">
                              <div>{log.actorName}</div>
                              <div>{log.timestamp}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
            </main>
          </div>
        )}
      </div>

      {/* Modal Komunikasi WhatsApp Islami untuk Guru & Admin */}
      <WhatsappContactModal
        target={waContactTarget}
        senderName={loggedInAccount?.fullName || ROLE_DESCRIPTIONS[activeRole].label}
        onClose={() => setWaContactTarget(null)}
        onSentLog={({ recipientName, phone, templateTitle }) => {
          recordWhatsappContact({ recipientName, phone, templateTitle });
          showToast(
            `Pesan WhatsApp (${templateTitle}) untuk ${recipientName} siap dikirim dan tercatat di Audit Log.`
          );
        }}
      />
    </div>
  );
};
