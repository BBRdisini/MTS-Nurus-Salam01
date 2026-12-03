import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateSpmbForm,
  validateAccountRegistration,
  generateSpmbRegNumber,
  calculateFinalGrade,
  canRoleAccessModule,
  canManageAccountAndPassword,
  calculateClassRankings,
  formatFonnteNotificationMessage,
  normalizeWhatsappNumber,
  buildWhatsappChatUrl,
  formatIslamicWaTemplate,
} from './schoolLogic';

test('normalizeWhatsappNumber and buildWhatsappChatUrl handle +06282326110578 and local formats', () => {
  assert.equal(normalizeWhatsappNumber('+06282326110578'), '6282326110578');
  assert.equal(normalizeWhatsappNumber('082326110578'), '6282326110578');
  assert.equal(normalizeWhatsappNumber('+62 823-2611-0578'), '6282326110578');
  const url = buildWhatsappChatUrl('+06282326110578', "Assalamu'alaikum Wr. Wb.");
  assert.ok(url.startsWith('https://wa.me/6282326110578?text='));
});

test('validateSpmbForm accepts valid applicant payload and rejects invalid inputs', () => {
  const validPayload = {
    fullName: 'Ahmad Fauzi',
    nisn: '0123456789',
    birthPlace: 'Kudus',
    birthDate: '2014-05-12',
    gender: 'L' as const,
    previousSchool: 'MI NU Gebog Kudus',
    parentName: 'H. Sulaiman',
    whatsapp: '082326110578',
    address: 'Desa Gondosari RT 02 RW 04, Kec. Gebog, Kab. Kudus',
    waveId: 'gelombang-1',
    paymentMethod: 'qris' as const,
    docKK: 'kk_ahmad.pdf',
    docAkta: 'akta_ahmad.pdf',
    docFoto: 'foto_ahmad.jpg',
    docIjazah: 'skl_ahmad.pdf',
  };

  const res = validateSpmbForm(validPayload);
  assert.equal(res.valid, true);
  assert.equal(Object.keys(res.errors).length, 0);

  const invalidRes = validateSpmbForm({
    ...validPayload,
    fullName: 'A',
    nisn: 'ABC',
    whatsapp: 'invalid-phone',
  });
  assert.equal(invalidRes.valid, false);
  assert.ok(invalidRes.errors.fullName);
  assert.ok(invalidRes.errors.nisn);
  assert.ok(invalidRes.errors.whatsapp);
});

test('validateAccountRegistration enforces active WhatsApp number and linked NISN for wali_murid/siswa', () => {
  const validWali = validateAccountRegistration({
    fullName: 'H. Ahmad Syafi’i',
    username: 'wali.faruq',
    email: 'syafii@mtsnurussalam.sch.id',
    whatsapp: '082326110578',
    password: 'Password123',
    role: 'wali_murid',
    linkedNisn: '0128391001',
  });
  assert.equal(validWali.valid, true);

  const missingWhatsapp = validateAccountRegistration({
    fullName: 'H. Ahmad Syafi’i',
    username: 'wali.faruq',
    email: 'syafii@mtsnurussalam.sch.id',
    whatsapp: '',
    password: 'Password123',
    role: 'guru',
  });
  assert.equal(missingWhatsapp.valid, false);
  assert.ok(missingWhatsapp.errors.whatsapp);

  const missingNisnWali = validateAccountRegistration({
    fullName: 'H. Ahmad Syafi’i',
    username: 'wali.faruq',
    email: 'syafii@mtsnurussalam.sch.id',
    whatsapp: '+06282326110578',
    password: 'Password123',
    role: 'wali_murid',
    linkedNisn: '',
  });
  assert.equal(missingNisnWali.valid, false);
  assert.ok(missingNisnWali.errors.linkedNisn);
});

test('generateSpmbRegNumber produces blueprint-compliant uppercase ID', () => {
  const regNo = generateSpmbRegNumber('0012345678', 7);
  assert.equal(regNo, 'SPMB-2027-5678-007');
  assert.ok(/^[A-Z0-9\-]+$/.test(regNo));
});

test('calculateFinalGrade computes weighted score and predicate accurately', () => {
  const gradeA = calculateFinalGrade({ tugas: 92, uts: 88, uas: 90, praktik: 95 });
  assert.equal(gradeA.predicate, 'A');
  assert.ok(gradeA.finalScore >= 88);

  const gradeB = calculateFinalGrade({ tugas: 80, uts: 80, uas: 80, praktik: 80 });
  assert.equal(gradeB.finalScore, 80);
  assert.equal(gradeB.predicate, 'B');
});

test('canRoleAccessModule enforces 6-tier RBAC permissions and blocks pending accounts', () => {
  assert.equal(canRoleAccessModule('guru', 'grading', 'pending'), false);
  assert.equal(canRoleAccessModule('wali_murid', 'student_portal', 'pending'), false);
  assert.equal(canRoleAccessModule('admin_madrasah', 'user_management', 'rejected'), false);

  assert.equal(canRoleAccessModule('super_admin', 'user_management', 'approved'), true);
  assert.equal(canRoleAccessModule('super_admin', 'fonnte_security', 'approved'), true);
  assert.equal(canRoleAccessModule('admin_madrasah', 'user_management', 'approved'), true);
  assert.equal(canRoleAccessModule('admin_madrasah', 'cms', 'approved'), true);
  assert.equal(canRoleAccessModule('admin_madrasah', 'fonnte_security', 'approved'), false);
  assert.equal(canRoleAccessModule('panitia_spmb', 'spmb_admin', 'approved'), true);
  assert.equal(canRoleAccessModule('panitia_spmb', 'user_management', 'approved'), false);
  assert.equal(canRoleAccessModule('guru', 'grading', 'approved'), true);
  assert.equal(canRoleAccessModule('guru', 'user_management', 'approved'), false);
  assert.equal(canRoleAccessModule('siswa', 'student_portal', 'approved'), true);
  assert.equal(canRoleAccessModule('siswa', 'cms', 'approved'), false);
  assert.equal(canRoleAccessModule('wali_murid', 'student_portal', 'approved'), true);
  assert.equal(canRoleAccessModule('wali_murid', 'spmb_admin', 'approved'), false);
});

test('canManageAccountAndPassword allows only approved Super Admin and Admin Madrasah to manage accounts & passwords', () => {
  assert.equal(canManageAccountAndPassword('super_admin', 'guru', 'approved'), true);
  assert.equal(canManageAccountAndPassword('super_admin', 'siswa', 'approved'), true);
  assert.equal(canManageAccountAndPassword('super_admin', 'wali_murid', 'approved'), true);
  assert.equal(canManageAccountAndPassword('admin_madrasah', 'guru', 'approved'), true);
  assert.equal(canManageAccountAndPassword('admin_madrasah', 'siswa', 'approved'), true);
  assert.equal(canManageAccountAndPassword('admin_madrasah', 'wali_murid', 'approved'), true);

  assert.equal(canManageAccountAndPassword('admin_madrasah', 'guru', 'pending'), false);
  assert.equal(canManageAccountAndPassword('guru', 'siswa', 'approved'), false);
  assert.equal(canManageAccountAndPassword('wali_murid', 'siswa', 'approved'), false);
});

test('calculateClassRankings sorts class learning results accurately by averageScore and assigns rank 1..N', () => {
  const students = [
    { nisn: '001', fullName: 'Budi Santoso', className: 'VII-A', parentName: 'Pak Santoso' },
    { nisn: '002', fullName: 'Aisyah Putri', className: 'VII-A', parentName: 'Ibu Fatimah' },
    { nisn: '003', fullName: 'Zaki Mubarak', className: 'VII-A', parentName: 'Pak Abdullah' },
  ];
  const grades = [
    {
      studentNisn: '001',
      subjectCode: 'PAI-QH',
      subjectName: 'Al-Quran Hadis',
      tugas: 80,
      uts: 80,
      uas: 80,
      praktik: 80,
      finalScore: 80,
      predicate: 'B' as const,
      description: 'Baik',
    },
    {
      studentNisn: '002',
      subjectCode: 'PAI-QH',
      subjectName: 'Al-Quran Hadis',
      tugas: 95,
      uts: 92,
      uas: 94,
      praktik: 96,
      finalScore: 94.2,
      predicate: 'A' as const,
      description: 'Sangat Baik',
    },
    {
      studentNisn: '003',
      subjectCode: 'PAI-QH',
      subjectName: 'Al-Quran Hadis',
      tugas: 88,
      uts: 88,
      uas: 88,
      praktik: 88,
      finalScore: 88,
      predicate: 'A' as const,
      description: 'Sangat Baik',
    },
  ];

  const rankings = calculateClassRankings(students, grades, 'VII-A');
  assert.equal(rankings.length, 3);
  assert.equal(rankings[0].rank, 1);
  assert.equal(rankings[0].nisn, '002');
  assert.equal(rankings[0].averageScore, 94.2);
  assert.equal(rankings[1].rank, 2);
  assert.equal(rankings[1].nisn, '003');
  assert.equal(rankings[2].rank, 3);
  assert.equal(rankings[2].nisn, '001');
});

test('formatFonnteNotificationMessage and formatIslamicWaTemplate generate polite Islamic messages with official WhatsApp', () => {
  const msg = formatFonnteNotificationMessage({
    type: 'registration',
    recipientName: 'Ahmad Fauzi',
    regNumber: 'SPMB-2027-5678-001',
  });
  assert.ok(msg.includes('SPMB-2027-5678-001'));
  assert.ok(msg.includes('MTs NU NURUSSALAM KUDUS'));
  assert.ok(msg.includes('6282326110578'));

  const islamicMsg = formatIslamicWaTemplate('academic_progress', {
    recipientName: 'H. Ahmad Syafi’i',
    studentName: 'Muhammad Zidan Al-Faruq',
    senderName: 'Ust. Drs. H. M. Arifin, M.Pd.I',
  });
  assert.ok(islamicMsg.includes("Assalamu'alaikum Wr. Wb."));
  assert.ok(islamicMsg.includes("Wassalamu'alaikum Wr. Wb."));
  assert.ok(islamicMsg.includes('H. Ahmad Syafi’i'));
  assert.ok(islamicMsg.includes('Muhammad Zidan Al-Faruq'));
});

test('parseVideoSource converts YouTube watch, shorts, youtu.be, Vimeo, Google Drive, and direct MP4 URLs safely', async () => {
  const { parseVideoSource } = await import('./schoolLogic');

  assert.equal(parseVideoSource('').kind, 'empty');

  const ytWatch = parseVideoSource('https://www.youtube.com/watch?v=abc123XYZ&t=10s');
  assert.equal(ytWatch.kind, 'iframe_embed');
  assert.equal(ytWatch.videoId, 'abc123XYZ');
  assert.equal(ytWatch.playableUrl, 'https://www.youtube.com/embed/abc123XYZ?rel=0');

  const ytShortLink = parseVideoSource('https://youtu.be/xyz789LMN?si=test');
  assert.equal(ytShortLink.kind, 'iframe_embed');
  assert.equal(ytShortLink.playableUrl, 'https://www.youtube.com/embed/xyz789LMN?rel=0');

  const ytShorts = parseVideoSource('https://www.youtube.com/shorts/short999');
  assert.equal(ytShorts.kind, 'iframe_embed');
  assert.equal(ytShorts.playableUrl, 'https://www.youtube.com/embed/short999?rel=0');

  const vimeo = parseVideoSource('https://vimeo.com/76979871');
  assert.equal(vimeo.kind, 'iframe_embed');
  assert.equal(vimeo.playableUrl, 'https://player.vimeo.com/video/76979871');

  const gdrive = parseVideoSource('https://drive.google.com/file/d/1AbCdEfGh/view?usp=sharing');
  assert.equal(gdrive.kind, 'iframe_embed');
  assert.equal(gdrive.playableUrl, 'https://drive.google.com/file/d/1AbCdEfGh/preview');

  const mp4 = parseVideoSource('https://cdn.example.com/profil-madrasah.mp4?v=1');
  assert.equal(mp4.kind, 'direct_video');
  assert.equal(mp4.isEmbeddable, true);
});

test('filterStudentsByQuery and findExactStudentByQuery locate students quickly by NISN or Name', async () => {
  const { filterStudentsByQuery, findExactStudentByQuery } = await import('./schoolLogic');

  const sampleStudents = [
    { id: '1', nisn: '0128391001', fullName: 'Muhammad Zidan Al-Faruq', className: 'VII-A', parentName: 'H. Ahmad Syafi’i' },
    { id: '2', nisn: '0128391002', fullName: 'Aisyah Nurul Izzah', className: 'VII-A', parentName: 'Ibu Siti Aminah' },
    { id: '3', nisn: '0128391004', fullName: 'Nabila Zahra Khairunnisa', className: 'VII-A', parentName: 'Bpk. H. Lukman Hakim' },
  ];

  // Exact NISN auto-resolution
  const byNisn = findExactStudentByQuery(sampleStudents, '0128391004');
  assert.equal(byNisn?.fullName, 'Nabila Zahra Khairunnisa');

  // Exact Name resolution (case-insensitive)
  const byName = findExactStudentByQuery(sampleStudents, 'aisyah nurul izzah');
  assert.equal(byName?.nisn, '0128391002');

  // Partial NISN prioritizes exact/prefix matches cleanly
  const filteredNisn = filterStudentsByQuery(sampleStudents, '0128391001');
  assert.equal(filteredNisn[0].nisn, '0128391001');

  // Partial Name search
  const filteredName = filterStudentsByQuery(sampleStudents, 'Zidan');
  assert.equal(filteredName.length, 1);
  assert.equal(filteredName[0].nisn, '0128391001');

  // Unknown query returns empty
  const unknown = filterStudentsByQuery(sampleStudents, '9999999999');
  assert.equal(unknown.length, 0);
  assert.equal(findExactStudentByQuery(sampleStudents, 'Zidan'), undefined);
});

test('Super Admin exclusive permissions, maintenance lock, login activity filter, and JSON generator/validator work accurately', async () => {
  const {
    canAccessSuperAdminTools,
    canRoleAccessModule,
    DEFAULT_SITE_MAINTENANCE,
    isSiteBlockedForVisitor,
    filterLoginActivities,
    summarizeLoginActivities,
    buildSuperAdminJsonBundle,
    validateSuperAdminJsonImport,
  } = await import('./schoolLogic');

  // 1. Exclusive RBAC for super_admin_control
  assert.equal(canAccessSuperAdminTools('super_admin', 'approved'), true);
  assert.equal(canAccessSuperAdminTools('super_admin', 'pending'), false);
  assert.equal(canAccessSuperAdminTools('admin_madrasah', 'approved'), false);
  assert.equal(canAccessSuperAdminTools('guru', 'approved'), false);
  assert.equal(canRoleAccessModule('super_admin', 'super_admin_control', 'approved'), true);
  assert.equal(canRoleAccessModule('admin_madrasah', 'super_admin_control', 'approved'), false);

  // 2. Maintenance lock blocks public routes for visitors/non-super-admin, keeps /portal open
  const maintOn = { ...DEFAULT_SITE_MAINTENANCE, isMaintenanceMode: true };
  assert.equal(
    isSiteBlockedForVisitor({
      siteControl: maintOn,
      pathname: '/',
      isLoggedIn: false,
      activeRole: 'wali_murid',
      approvalStatus: 'approved',
    }),
    true
  );
  assert.equal(
    isSiteBlockedForVisitor({
      siteControl: maintOn,
      pathname: '/spmb',
      isLoggedIn: true,
      activeRole: 'admin_madrasah',
      approvalStatus: 'approved',
    }),
    true
  );
  assert.equal(
    isSiteBlockedForVisitor({
      siteControl: maintOn,
      pathname: '/portal',
      isLoggedIn: false,
      activeRole: 'wali_murid',
      approvalStatus: 'approved',
    }),
    false
  );
  assert.equal(
    isSiteBlockedForVisitor({
      siteControl: maintOn,
      pathname: '/',
      isLoggedIn: true,
      activeRole: 'super_admin',
      approvalStatus: 'approved',
    }),
    false
  );

  // 3. Login activity filtering and summary
  const sampleLogs = [
    {
      id: 'l1',
      identifierUsed: 'superadmin',
      matchedUsername: 'superadmin',
      matchedFullName: 'Super Admin',
      role: 'super_admin' as const,
      status: 'success' as const,
      method: 'Kredensial Portal' as const,
      reason: 'Login berhasil',
      timestamp: '08:00 WIB',
      isoTimestamp: '2026-12-03T01:00:00.000Z',
      deviceInfo: 'Chrome Android',
    },
    {
      id: 'l2',
      identifierUsed: 'guru.arifin',
      matchedUsername: 'guru.arifin',
      matchedFullName: 'Ust. Arifin',
      role: 'guru' as const,
      status: 'failed_password' as const,
      method: 'Kredensial Portal' as const,
      reason: 'Password salah',
      timestamp: '08:05 WIB',
      isoTimestamp: '2026-12-03T01:05:00.000Z',
      deviceInfo: 'Chrome Desktop',
    },
    {
      id: 'l3',
      identifierUsed: 'unknown.user',
      status: 'failed_unknown' as const,
      method: 'Kredensial Portal' as const,
      reason: 'Akun tidak ditemukan',
      timestamp: '08:10 WIB',
      isoTimestamp: '2026-12-03T01:10:00.000Z',
      deviceInfo: 'Firefox',
    },
  ];
  const summary = summarizeLoginActivities(sampleLogs);
  assert.equal(summary.total, 3);
  assert.equal(summary.successCount, 1);
  assert.equal(summary.failedAttemptCount, 2);
  assert.equal(filterLoginActivities(sampleLogs, 'attempts').length, 2);
  assert.equal(filterLoginActivities(sampleLogs, 'success').length, 1);
  assert.equal(filterLoginActivities(sampleLogs, 'all', 'unknown.user').length, 1);

  // 4. JSON generator & validator
  const bundle = buildSuperAdminJsonBundle({
    scope: 'full_system',
    siteControl: maintOn,
    cms: { hero: { headline: 'Test' } },
    accounts: [],
    loginActivities: sampleLogs,
    spmbRegistrations: [],
    students: [],
    teachers: [],
    classes: [],
    subjects: [],
    grades: [],
    auditLogs: [],
  });
  const jsonText = JSON.stringify(bundle);
  const validation = validateSuperAdminJsonImport(jsonText);
  assert.equal(validation.ok, true);
  assert.ok(validation.detectedSections.includes('siteControl'));
  assert.ok(validation.detectedSections.includes('cms'));
  assert.equal(validateSuperAdminJsonImport('{bad json').ok, false);
});


