import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FolderKanban,
  GraduationCap,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  MessageSquareShare,
  Plus,
  Printer,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { ManagedUserAccount, useSchool } from '../context/SchoolContext';
import {
  calculateClassRankings,
  canManageAccountAndPassword,
  canRoleAccessModule,
  PortalModule,
  UserRole,
  validateAccountRegistration,
} from '../utils/schoolLogic';
import { ResilientImage } from './HomePage';

const ROLE_LABELS: { role: UserRole; label: string; desc: string }[] = [
  {
    role: 'super_admin',
    label: '1. Super Admin',
    desc: 'Kelola semua akun (approve, lihat & edit password guru/siswa/wali murid), CMS, Akademik, SPMB & Fonnte',
  },
  {
    role: 'admin_madrasah',
    label: '2. Admin Madrasah',
    desc: 'Kelola semua akun (approve, lihat & edit password guru/siswa/wali murid), CMS, Media, SPMB & Akademik',
  },
  {
    role: 'panitia_spmb',
    label: '3. Panitia SPMB',
    desc: 'Verifikasi berkas & pembayaran SPMB, seleksi, dan konversi siswa aktif',
  },
  {
    role: 'guru',
    label: '4. Guru',
    desc: 'Manajemen pembelajaran, input absensi, nilai mata pelajaran, dan penerbitan E-Rapor',
  },
  {
    role: 'siswa',
    label: '5. Siswa',
    desc: 'Portal akademik siswa, jadwal, rekap kehadiran, dan Rapor Digital pribadi',
  },
  {
    role: 'wali_murid',
    label: '6. Wali Murid',
    desc: 'Lihat hasil belajar satu kelas berdasarkan ranking & laporan detail anak didik',
  },
];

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

const ROLE_DISPLAY_NAMES: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin_madrasah: 'Admin Madrasah',
  panitia_spmb: 'Panitia SPMB',
  guru: 'Guru',
  siswa: 'Siswa',
  wali_murid: 'Wali Murid',
};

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
    setActiveRole,
    setVerifiedChildNisn,
    loginWithCredentials,
    registerNewAccount,
    approveOrRejectAccount,
    updateUserAccountCredentials,
    logoutPortalAccount,
    signInWithGoogle,
    signOutUser,
    updateCmsState,
    addMediaPhoto,
    addNewsItem,
    deleteNewsItem,
    addCalendarAgenda,
    addAchievementItem,
    addPartnerItem,
    addTestimonialItem,
    updateSpmbStatus,
    convertApplicantToStudent,
    addStudent,
    addTeacher,
    addSubject,
    saveStudentGrade,
    sendFonnteNotification,
  } = useSchool();

  const [activeModule, setActiveModule] = useState<PortalModule>('user_management');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Login & Register Account Panel states
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [regFullName, setRegFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('wali_murid');
  const [regLinkedNisn, setRegLinkedNisn] = useState(students[0]?.nisn || '0128391001');

  // Password visibility & edit states for Super Admin & Admin Madrasah
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [editingAccount, setEditingAccount] = useState<ManagedUserAccount | null>(null);
  const [editPasswordInput, setEditPasswordInput] = useState('');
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

  // Academic quick-add states
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentNisn, setNewStudentNisn] = useState('');
  const [newTeacherName, setNewTeacherName] = useState('');
  const [newTeacherSubject, setNewTeacherSubject] = useState('');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectCode, setNewSubjectCode] = useState('');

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
  const [fonnteTargetPhone, setFonnteTargetPhone] = useState('085700178277');
  const [fonnteRecipient, setFonnteRecipient] = useState('Wali Murid MTs Nurus Salam');
  const [lastFonntePreview, setLastFonntePreview] = useState('');

  // Auto-switch to an allowed module when activeRole or activeApprovalStatus changes
  useEffect(() => {
    if (
      activeApprovalStatus === 'approved' &&
      !canRoleAccessModule(activeRole, activeModule, activeApprovalStatus)
    ) {
      const firstAllowed = MODULE_TABS.find((t) =>
        canRoleAccessModule(activeRole, t.id, activeApprovalStatus)
      );
      if (firstAllowed) {
        setActiveModule(firstAllowed.id);
      }
    }
  }, [activeRole, activeModule, activeApprovalStatus]);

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
      setShowAuthModal(false);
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
      setRegPassword('');
      setShowAuthModal(false);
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
    setEditRoleInput(acc.role);
    setEditLinkedNisnInput(acc.linkedNisn || students[0]?.nisn || '0128391001');
  };

  const handleSaveAccountCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;

    const res = updateUserAccountCredentials({
      accountId: editingAccount.id,
      newPassword: editPasswordInput,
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
    if (!newNewsTitle.trim()) return;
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
    if (!newAgendaTitle.trim()) return;
    await addCalendarAgenda({
      title: newAgendaTitle.trim(),
      date: newAgendaDate,
      type: newAgendaType,
      description: `Agenda resmi MTs Nurus Salam Kudus (${newAgendaType.toUpperCase()})`,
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
    if (!mediaTitle.trim() || !mediaUrlInput.trim()) return;
    await addMediaPhoto({
      title: mediaTitle.trim(),
      category: mediaCategory,
      caption: mediaCaption.trim() || mediaTitle.trim(),
      url: mediaUrlInput.trim(),
    });
    setMediaTitle('');
    setMediaCaption('');
    showToast('Foto berhasil ditambahkan ke Media Library & Galeri Kegiatan.');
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

  return (
    <div className="min-h-screen bg-[#F5F7F5] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Workspace Header, Login/Register Trigger & RBAC Role Switcher */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs no-print space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <p className="text-xs font-bold text-[#087A48]">
                SISTEM INFORMASI MADRASAH TERINTEGRASI · RBAC 6-ROLE &amp; PERSETUJUAN AKUN
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#102B3F] mt-0.5">
                Portal Login, Manajemen Akun, CMS, SPMB &amp; SIAKAD MTs Nurus Salam
              </h1>
              {loggedInAccount && (
                <p className="text-xs text-slate-600 mt-1">
                  Sesi Aktif:{' '}
                  <strong className="text-[#102B3F]">{loggedInAccount.fullName}</strong> (
                  <span className="font-mono-tabular">{loggedInAccount.username}</span> ·{' '}
                  <span className="font-bold text-[#087A48]">
                    {ROLE_DISPLAY_NAMES[loggedInAccount.role]}
                  </span>{' '}
                  · Status:{' '}
                  <span
                    className={`font-bold uppercase ${
                      activeApprovalStatus === 'approved'
                        ? 'text-[#087A48]'
                        : activeApprovalStatus === 'pending'
                        ? 'text-amber-700'
                        : 'text-red-700'
                    }`}
                  >
                    {activeApprovalStatus}
                  </span>
                  )
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setShowAuthModal((prev) => !prev);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#102B3F] bg-[#F5F7F5] hover:bg-slate-200 border border-slate-300 rounded-lg cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#087A48]" />
                <span>Login Akun / Ganti Akun</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthTab('register');
                  setShowAuthModal(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#102B3F] bg-[#C8A44D] hover:bg-[#b8933e] rounded-lg cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Daftar Akun Baru (Pending Approval)</span>
              </button>

              {firebaseUser ? (
                <button
                  type="button"
                  onClick={signOutUser}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar Google</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Google Auth</span>
                </button>
              )}
            </div>
          </div>

          {/* Collapsible / Always-Accessible Login & Register New Account Panel */}
          {showAuthModal && (
            <div className="p-5 rounded-2xl bg-[#F5F7F5] border-2 border-[#087A48] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAuthTab('login')}
                    className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      authTab === 'login'
                        ? 'bg-[#087A48] text-white'
                        : 'bg-white text-[#102B3F] border border-slate-300'
                    }`}
                  >
                    Masuk dengan Username &amp; Password
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthTab('register')}
                    className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      authTab === 'register'
                        ? 'bg-[#087A48] text-white'
                        : 'bg-white text-[#102B3F] border border-slate-300'
                    }`}
                  >
                    Daftar Akun Baru (Status Pending)
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAuthModal(false)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Tutup Panel ✕
                </button>
              </div>

              {authTab === 'login' ? (
                <form
                  onSubmit={handleLoginSubmit}
                  className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
                >
                  <div>
                    <label
                      htmlFor="login-identifier"
                      className="block text-xs font-bold text-[#102B3F] mb-1"
                    >
                      Username atau Email
                    </label>
                    <input
                      id="login-identifier"
                      type="text"
                      required
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      placeholder="Contoh: wali.syafii atau guru.arifin"
                      className="w-full px-3.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-bold text-[#102B3F] mb-1"
                    >
                      Password Akun
                    </label>
                    <input
                      id="login-password"
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Masukkan password..."
                      className="w-full px-3.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                    >
                      Login ke Portal Madrasah
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    <strong>Mekanisme Persetujuan Akun Baru:</strong> Setiap pendaftaran
                    akun baru (Guru, Siswa, Wali Murid, Panitia, atau Admin) akan otomatis
                    berstatus <strong>PENDING</strong> dan baru dapat mengakses sistem
                    setelah disetujui oleh <strong>Super Admin</strong> atau{' '}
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
                        htmlFor="reg-password"
                        className="block text-xs font-bold text-[#102B3F] mb-1"
                      >
                        Password Baru (Min. 6 Karakter) *
                      </label>
                      <input
                        id="reg-password"
                        type="password"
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

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Ajukan Pendaftaran Akun Baru (Pending Approval)</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* 6-Role RBAC Selector */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#102B3F]">
                Simulasi &amp; Beralih Cepat Hak Akses 6 Role Pengguna:
              </span>
              <span className="text-xs text-[#087A48] font-semibold">
                Role Aktif: {ROLE_DISPLAY_NAMES[activeRole].toUpperCase()} (
                {activeApprovalStatus.toUpperCase()})
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {ROLE_LABELS.map((r) => {
                const isSelected =
                  activeRole === r.role && activeApprovalStatus === 'approved';
                return (
                  <button
                    key={r.role}
                    type="button"
                    onClick={() => setActiveRole(r.role)}
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#064D32] text-white border-[#064D32]'
                        : 'bg-[#F5F7F5] text-[#102B3F] border-slate-200 hover:bg-slate-200/60'
                    }`}
                  >
                    <div className="text-xs font-bold">{r.label}</div>
                    <p
                      className={`text-[10px] mt-0.5 line-clamp-2 ${
                        isSelected ? 'text-white/80' : 'text-slate-500'
                      }`}
                    >
                      {r.desc}
                    </p>
                  </button>
                );
              })}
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

        {/* PENDING APPROVAL SCREEN: Shown when a newly registered or pending account is active */}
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
                Demi keamanan data akademik siswa, guru, dan wali murid MTs Nurus Salam
                Kudus, setiap pendaftaran akun baru berstatus <strong>Pending</strong> dan
                tidak dapat membuka modul internal sebelum diverifikasi oleh{' '}
                <strong>Super Admin</strong> atau <strong>Admin Madrasah</strong>.
              </p>
            </div>

            {loggedInAccount && (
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
                  <span className="text-slate-500 block">Hak Akses Diajukan</span>
                  <strong className="text-[#087A48]">
                    {ROLE_DISPLAY_NAMES[loggedInAccount.role]}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Tanggal Pendaftaran</span>
                  <strong className="font-mono-tabular text-[#102B3F]">
                    {loggedInAccount.createdAt}
                  </strong>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setActiveRole('super_admin');
                  setActiveModule('user_management');
                  showToast(
                    'Beralih ke Super Admin — Silakan setujui akun pending pada tabel di bawah.'
                  );
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-xl cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Buka sebagai Super Admin untuk Menyetujui Akun Ini</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveRole('admin_madrasah');
                  setActiveModule('user_management');
                  showToast(
                    'Beralih ke Admin Madrasah — Silakan setujui akun pending pada tabel di bawah.'
                  );
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-[#102B3F] bg-[#C8A44D] hover:bg-[#b8933e] rounded-xl cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                <span>Buka sebagai Admin Madrasah untuk Menyetujui</span>
              </button>

              <button
                type="button"
                onClick={logoutPortalAccount}
                className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Keluar Sesi
              </button>
            </div>
          </div>
        ) : (
          /* Workspace Layout: Left Module Navigation + Main Content */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Sidebar Modules */}
            <aside className="lg:col-span-3 space-y-2 no-print">
              <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-1">
                {MODULE_TABS.map((tab) => {
                  const allowed = canRoleAccessModule(
                    activeRole,
                    tab.id,
                    activeApprovalStatus
                  );
                  const Icon = tab.icon;
                  const isCurrent = activeModule === tab.id;
                  const showPendingCount =
                    tab.id === 'user_management' && pendingAccounts.length > 0;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      disabled={!allowed}
                      onClick={() => allowed && setActiveModule(tab.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                        isCurrent
                          ? 'bg-[#087A48] text-white'
                          : allowed
                          ? 'text-[#102B3F] hover:bg-[#F5F7F5] cursor-pointer'
                          : 'text-slate-400 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-left">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{tab.label}</span>
                      </span>
                      {showPendingCount && allowed ? (
                        <span
                          className={`font-mono-tabular text-[11px] font-extrabold px-1.5 py-0.5 rounded ${
                            isCurrent
                              ? 'bg-[#C8A44D] text-[#102B3F]'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {pendingAccounts.length}
                        </span>
                      ) : (
                        !allowed && <Lock className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Hak Akses Role Information Card */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
                <div className="font-extrabold text-[#102B3F] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#087A48]" />
                  <span>Hak Akses: {ROLE_DISPLAY_NAMES[activeRole]}</span>
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {ROLE_LABELS.find((r) => r.role === activeRole)?.desc}
                </p>
              </div>
            </aside>

            {/* Main Workspace Panel */}
            <main className="lg:col-span-9 space-y-6">
              {/* MODULE 0: MANAJEMEN AKUN, PERSETUJUAN PENDING & EDIT PASSWORD (SUPER ADMIN & ADMIN) */}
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
                        <button
                          type="button"
                          onClick={() => {
                            setAuthTab('register');
                            setShowAuthModal(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#102B3F] bg-[#C8A44D] hover:bg-[#b8933e] rounded-lg cursor-pointer shrink-0"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>+ Simulasikan Daftar Akun Baru</span>
                        </button>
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
                                <th className="py-2.5 px-3 font-bold">Username &amp; Email</th>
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
                                  </td>
                                  <td className="py-3 px-3 font-bold text-[#102B3F]">
                                    {ROLE_DISPLAY_NAMES[acc.role]}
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

                        <div className="flex items-center gap-2">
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

                      {/* Edit Password & Role Modal / Inline Box */}
                      {editingAccount && (
                        <form
                          onSubmit={handleSaveAccountCredentials}
                          className="p-5 rounded-xl bg-[#F5F7F5] border-2 border-[#087A48] space-y-4"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-xs font-extrabold text-[#087A48]">
                                EDIT PASSWORD &amp; HAK AKSES AKUN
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

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div>
                              <label
                                htmlFor="edit-acc-password"
                                className="block text-xs font-bold text-[#102B3F] mb-1"
                              >
                                Password Akun (Dapat Dilihat &amp; Diedit) *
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
                              <th className="py-3 px-3 font-bold">Nama Pengguna</th>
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
                                  </td>
                                  <td className="py-3 px-3 font-mono-tabular font-bold text-[#087A48]">
                                    {acc.username}
                                  </td>
                                  <td className="py-3 px-3 font-bold text-[#102B3F]">
                                    {ROLE_DISPLAY_NAMES[acc.role]}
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
                            Setiap perubahan langsung memperbarui tampilan halaman publik secara real-time.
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
                              className="text-xs p-2 rounded-lg bg-[#F5F7F5] flex items-center justify-between"
                            >
                              <span className="font-semibold text-[#102B3F] truncate">
                                {ag.title}
                              </span>
                              <span className="font-mono-tabular text-slate-500 shrink-0">
                                {ag.date}
                              </span>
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
                          if (!newPartnerName.trim()) return;
                          await addPartnerItem({
                            name: newPartnerName.trim(),
                            category: newPartnerCategory,
                            description: 'Mitra resmi MTs Nurus Salam Kudus',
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
                          if (!newAchTitle.trim()) return;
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
                          if (!newTestiName.trim() || !newTestiQuote.trim()) return;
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
                        Kelola 4 foto utama MTs Nurus Salam Kudus (Gedung, Laboratorium Komputer, Pembelajaran Komputer, Siswa &amp; Guru) atau unggah dokumentasi baru.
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
                          <div className="p-4 space-y-1">
                            <span className="text-[11px] font-semibold text-[#087A48]">
                              {photo.category} · {photo.dateAdded}
                            </span>
                            <h3 className="text-sm font-bold text-[#102B3F]">
                              {photo.title}
                            </h3>
                            <p className="text-xs text-slate-600">{photo.caption}</p>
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
                                <div className="font-mono-tabular text-slate-500">
                                  WA: {app.whatsapp}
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
                ) && (
                  <div className="space-y-6">
                    {/* Students & Teachers Management */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Data Siswa Aktif */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-extrabold text-[#102B3F] flex items-center gap-2">
                            <Users className="w-4 h-4 text-[#087A48]" />
                            <span>Database Siswa Aktif ({students.length})</span>
                          </h3>
                          <span className="text-xs font-mono-tabular text-slate-500">
                            TA 2027/2028
                          </span>
                        </div>

                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!newStudentName.trim() || !newStudentNisn.trim()) return;
                            await addStudent({
                              fullName: newStudentName.trim(),
                              nisn: newStudentNisn.trim(),
                              gender: 'L',
                              className: 'VII-A',
                              academicYear: '2027/2028',
                              parentName: 'Wali Murid Terdaftar',
                              whatsapp: '085700178277',
                              status: 'Aktif',
                            });
                            setNewStudentName('');
                            setNewStudentNisn('');
                            showToast('Data siswa aktif baru berhasil ditambahkan.');
                          }}
                          className="grid grid-cols-1 sm:grid-cols-3 gap-2"
                        >
                          <input
                            type="text"
                            aria-label="Nama Siswa Baru"
                            value={newStudentName}
                            onChange={(e) => setNewStudentName(e.target.value)}
                            placeholder="Nama Siswa..."
                            className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            aria-label="NISN Siswa Baru"
                            value={newStudentNisn}
                            onChange={(e) => setNewStudentNisn(e.target.value)}
                            placeholder="NISN..."
                            className="px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                          />
                          <button
                            type="submit"
                            className="px-3 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                          >
                            + Tambah Siswa
                          </button>
                        </form>

                        <div className="space-y-2 max-h-56 overflow-y-auto">
                          {students.map((s) => (
                            <div
                              key={s.id}
                              className="p-3 rounded-xl bg-[#F5F7F5] border border-slate-200 flex items-center justify-between text-xs"
                            >
                              <div>
                                <div className="font-bold text-[#102B3F]">
                                  {s.fullName}
                                </div>
                                <div className="font-mono-tabular text-slate-500">
                                  NISN: {s.nisn} · Kelas {s.className} · Wali:{' '}
                                  {s.parentName}
                                </div>
                              </div>
                              <span className="font-bold text-[#087A48]">{s.status}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Data Guru */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                        <h3 className="text-sm font-extrabold text-[#102B3F] flex items-center gap-2">
                          <GraduationCap className="w-4 h-4 text-[#087A48]" />
                          <span>Database Tenaga Pendidik ({teachers.length})</span>
                        </h3>

                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!newTeacherName.trim() || !newTeacherSubject.trim())
                              return;
                            await addTeacher({
                              nip: `1990${Date.now().toString().slice(-6)}`,
                              fullName: newTeacherName.trim(),
                              subjectSpecialty: newTeacherSubject.trim(),
                              roleTitle: 'Guru Mata Pelajaran',
                              phone: '0857-0017-8277',
                            });
                            setNewTeacherName('');
                            setNewTeacherSubject('');
                            showToast('Data tenaga pendidik berhasil ditambahkan.');
                          }}
                          className="grid grid-cols-1 sm:grid-cols-3 gap-2"
                        >
                          <input
                            type="text"
                            aria-label="Nama Guru Baru"
                            value={newTeacherName}
                            onChange={(e) => setNewTeacherName(e.target.value)}
                            placeholder="Nama Guru & Gelar..."
                            className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            aria-label="Mata Pelajaran Ampuan"
                            value={newTeacherSubject}
                            onChange={(e) => setNewTeacherSubject(e.target.value)}
                            placeholder="Mapel Ampuan..."
                            className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                          <button
                            type="submit"
                            className="px-3 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                          >
                            + Tambah Guru
                          </button>
                        </form>

                        <div className="space-y-2 max-h-56 overflow-y-auto">
                          {teachers.map((t) => (
                            <div
                              key={t.id}
                              className="p-3 rounded-xl bg-[#F5F7F5] border border-slate-200 text-xs"
                            >
                              <div className="font-bold text-[#102B3F]">
                                {t.fullName}
                              </div>
                              <div className="text-slate-600">
                                {t.subjectSpecialty} · {t.roleTitle}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Flexible Curriculum & Classes */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                      <div>
                        <h3 className="text-sm font-extrabold text-[#102B3F]">
                          Kurikulum Fleksibel, Mata Pelajaran &amp; Jadwal Kelas
                        </h3>
                        <p className="text-xs text-slate-500">
                          Admin dapat mengatur format kurikulum dan bobot penilaian mata pelajaran.
                        </p>
                      </div>

                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!newSubjectName.trim() || !newSubjectCode.trim()) return;
                          await addSubject({
                            code: newSubjectCode.trim().toUpperCase(),
                            name: newSubjectName.trim(),
                            category: 'Keislaman',
                            curriculumFormat:
                              'Kurikulum Madrasah Terpadu (25% Tugas, 25% UTS, 30% UAS, 20% Praktik)',
                            kkm: 75,
                          });
                          setNewSubjectName('');
                          setNewSubjectCode('');
                          showToast('Mata pelajaran baru berhasil ditambahkan.');
                        }}
                        className="grid grid-cols-1 sm:grid-cols-3 gap-3"
                      >
                        <input
                          type="text"
                          aria-label="Kode Mata Pelajaran"
                          value={newSubjectCode}
                          onChange={(e) => setNewSubjectCode(e.target.value)}
                          placeholder="Kode Mapel (misal: BHS-ARB)"
                          className="px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          aria-label="Nama Mata Pelajaran"
                          value={newSubjectName}
                          onChange={(e) => setNewSubjectName(e.target.value)}
                          placeholder="Nama Mata Pelajaran..."
                          className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 text-xs font-bold text-white bg-[#087A48] hover:bg-[#064D32] rounded-lg cursor-pointer"
                        >
                          + Tambah Mata Pelajaran
                        </button>
                      </form>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {subjects.map((sub) => (
                          <div
                            key={sub.id}
                            className="p-3.5 rounded-xl bg-[#F5F7F5] border border-slate-200 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono-tabular font-bold text-[#087A48]">
                                {sub.code}
                              </span>
                              <span className="font-mono-tabular text-slate-500">
                                KKM: {sub.kkm}
                              </span>
                            </div>
                            <div className="font-bold text-[#102B3F]">{sub.name}</div>
                            <div className="text-[11px] text-slate-600">
                              {sub.curriculumFormat}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-slate-200">
                        {classes.map((c) => (
                          <div
                            key={c.id}
                            className="text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2"
                          >
                            <span>
                              <strong>Kelas {c.name}</strong> (Wali Kelas:{' '}
                              {c.homeroomTeacher})
                            </span>
                            <span>{c.scheduleSummary}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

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
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/70">
                          {grades.map((g) => (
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
                            </tr>
                          ))}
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
                            Klasemen Akademik Kelas {selectedRankingClass} — Semester Ganjil 2027/2028
                          </h2>
                          <p className="text-xs text-slate-500">
                            Wali Murid dapat memantau hasil belajar seluruh siswa dalam satu kelas berdasarkan peringkat, sekaligus memilih anak didiknya untuk melihat rincian nilai per mata pelajaran.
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
                            MTs Nurus Salam Gebog, Kudus · Tahun Ajaran 2027/2028 · Semester Ganjil
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 no-print">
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
    </div>
  );
};
