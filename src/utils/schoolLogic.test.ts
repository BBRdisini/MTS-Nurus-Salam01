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

test('sanitizePhoneForDb, mergeRemoteAndLocalSpmb, and mergeRemoteAndLocalById keep cross-device sync consistent', async () => {
  const { sanitizePhoneForDb, mergeRemoteAndLocalSpmb, mergeRemoteAndLocalById } = await import(
    './schoolLogic'
  );

  assert.equal(sanitizePhoneForDb('+062 823-2611 0578'), '+062823-26110578');
  assert.match(sanitizePhoneForDb('0816 657 978 (WA)'), /^[0-9+\-]+$/);

  const localSeed = [
    {
      id: 'spmb-seed-001',
      regNumber: 'SPMB-2027-1001-001',
      status: 'terverifikasi',
      createdAt: '2026-11-30',
    },
    {
      id: 'SPMB-2027-1088-002',
      regNumber: 'SPMB-2027-1088-002',
      status: 'menunggu_verifikasi',
      createdAt: '2026-12-05',
    },
  ];
  const remote = [
    {
      id: 'SPMB-2027-1088-002',
      regNumber: 'SPMB-2027-1088-002',
      status: 'lulus_seleksi',
      createdAt: '2026-12-05',
    },
    {
      id: 'SPMB-2027-7788-003',
      regNumber: 'SPMB-2027-7788-003',
      status: 'menunggu_verifikasi',
      createdAt: '2026-12-06',
    },
  ];

  const merged = mergeRemoteAndLocalSpmb(remote, localSeed);
  assert.equal(merged.length, 3);
  assert.equal(merged[0].regNumber, 'SPMB-2027-7788-003');
  assert.equal(merged[1].regNumber, 'SPMB-2027-1088-002');
  assert.equal(merged[1].status, 'lulus_seleksi');
  assert.equal(merged[2].id, 'spmb-seed-001');

  const mergedAccs = mergeRemoteAndLocalById(
    [{ id: 'acc-new', name: 'New Remote' }],
    [
      { id: 'acc-seed', name: 'Seed' },
      { id: 'acc-del', name: 'Deleted' },
    ],
    ['acc-del']
  );
  assert.equal(mergedAccs.length, 2);
  assert.equal(mergedAccs[0].id, 'acc-new');
  assert.equal(mergedAccs[1].id, 'acc-seed');
});

test('formatIndonesianDayAndDate formats ISO dates to exact Indonesian day and date without timezone drift', async () => {
  const { formatIndonesianDayAndDate } = await import('./schoolLogic');

  const monday = formatIndonesianDayAndDate('2026-11-30');
  assert.equal(monday.dayName, 'Senin');
  assert.equal(monday.dateFormatted, '30 November 2026');
  assert.equal(monday.shortDate, '30/11/2026');
  assert.equal(monday.fullLabel, 'Senin, 30 November 2026');
  assert.equal(monday.isoDate, '2026-11-30');

  const sunday = formatIndonesianDayAndDate('2026-12-06T23:55:00Z');
  assert.equal(sunday.dayName, 'Minggu');
  assert.equal(sunday.fullLabel, 'Minggu, 06 Desember 2026');

  assert.equal(formatIndonesianDayAndDate('').fullLabel, '-');
  assert.equal(formatIndonesianDayAndDate('2026-02-30').fullLabel, '-');
});

test('filterSpmbApplicants, summarizeSpmbApplicants, and describeActiveSpmbFilters filter accurately across criteria', async () => {
  const {
    DEFAULT_SPMB_FILTERS,
    filterSpmbApplicants,
    summarizeSpmbApplicants,
    describeActiveSpmbFilters,
  } = await import('./schoolLogic');

  const sample = [
    {
      id: '1',
      regNumber: 'SPMB-2027-1001-001',
      fullName: 'Muhammad Zidan Al-Faruq',
      nisn: '0128391001',
      gender: 'L' as const,
      previousSchool: 'MI NU Gebog Kudus',
      parentName: 'H. Ahmad Syafii',
      whatsapp: '+06282326110578',
      address: 'Gebog Kudus',
      waveId: 'gelombang-1',
      paymentMethod: 'qris' as const,
      paymentStatus: 'lunas' as const,
      selectionStatus: 'terverifikasi' as const,
      convertedToStudent: false,
      createdAt: '2026-11-30',
    },
    {
      id: '2',
      regNumber: 'SPMB-2027-1088-002',
      fullName: 'Muhammad Raffa Al-Fatih',
      nisn: '0128391088',
      gender: 'L' as const,
      previousSchool: 'MI NU Banat Kudus',
      parentName: 'Bpk. H. Abdul Karim',
      whatsapp: '0816657978',
      address: 'Besito Gebog Kudus',
      waveId: 'gelombang-1',
      paymentMethod: 'qris' as const,
      paymentStatus: 'menunggu' as const,
      selectionStatus: 'menunggu_verifikasi' as const,
      convertedToStudent: false,
      createdAt: '2026-12-05',
    },
    {
      id: '3',
      regNumber: 'SPMB-2027-7788-003',
      fullName: 'Siti Aminah Zahra',
      nisn: '0128397788',
      gender: 'P' as const,
      previousSchool: 'SDN 1 Besito',
      parentName: 'Ibu Fatimah',
      whatsapp: '081234567788',
      address: 'Besito Gebog',
      waveId: 'gelombang-2',
      paymentMethod: 'transfer' as const,
      paymentStatus: 'lunas' as const,
      selectionStatus: 'lulus_seleksi' as const,
      convertedToStudent: true,
      createdAt: '2026-12-06',
    },
  ];

  assert.equal(filterSpmbApplicants(sample, DEFAULT_SPMB_FILTERS).length, 3);
  assert.equal(
    filterSpmbApplicants(sample, { ...DEFAULT_SPMB_FILTERS, gender: 'P' }).length,
    1
  );
  assert.equal(
    filterSpmbApplicants(sample, {
      ...DEFAULT_SPMB_FILTERS,
      selectionStatus: 'lulus_seleksi',
    })[0].regNumber,
    'SPMB-2027-7788-003'
  );
  assert.equal(
    filterSpmbApplicants(sample, {
      ...DEFAULT_SPMB_FILTERS,
      dateFrom: '2026-12-01',
      dateTo: '2026-12-05',
    })[0].fullName,
    'Muhammad Raffa Al-Fatih'
  );
  assert.equal(
    filterSpmbApplicants(sample, { ...DEFAULT_SPMB_FILTERS, query: 'Minggu, 06 Desember' }).length,
    1
  );

  const summary = summarizeSpmbApplicants(sample);
  assert.equal(summary.total, 3);
  assert.equal(summary.lunas, 2);
  assert.equal(summary.menungguBayar, 1);
  assert.equal(summary.lakiLaki, 2);
  assert.equal(summary.perempuan, 1);

  const descEmpty = describeActiveSpmbFilters(DEFAULT_SPMB_FILTERS);
  assert.equal(descEmpty, 'Semua Data Pendaftar (Tanpa Filter)');

  const descFiltered = describeActiveSpmbFilters(
    {
      ...DEFAULT_SPMB_FILTERS,
      selectionStatus: 'lulus_seleksi',
      dateFrom: '2026-12-01',
      dateTo: '2026-12-06',
    },
    [{ id: 'gelombang-1', title: 'Gelombang I' }]
  );
  assert.ok(descFiltered.includes('Status Seleksi: Lulus Seleksi'));
  assert.ok(descFiltered.includes('01/12/2026 s.d. 06/12/2026'));
});

test('buildSpmbReportRows prepares complete rows with Indonesian day and date for PDF, Excel, and Printout', async () => {
  const { buildSpmbReportRows } = await import('./spmbReportExport');

  const rows = buildSpmbReportRows(
    [
      {
        id: 'spmb-seed-001',
        regNumber: 'SPMB-2027-1001-001',
        fullName: 'Muhammad Zidan Al-Faruq',
        nisn: '0128391001',
        birthPlace: 'Kudus',
        birthDate: '2014-04-18',
        gender: 'L',
        previousSchool: 'MI NU Gebog Kudus',
        parentName: 'H. Ahmad Syafii',
        whatsapp: '+06282326110578',
        address: 'Gebog Kudus',
        waveId: 'gelombang-1',
        paymentMethod: 'qris',
        paymentStatus: 'lunas',
        selectionStatus: 'terverifikasi',
        convertedToStudent: false,
        createdAt: '2026-11-30',
      },
    ],
    [{ id: 'gelombang-1', title: 'Gelombang I (Jalur Awal)' }]
  );

  assert.equal(rows.length, 1);
  assert.equal(rows[0].dayName, 'Senin');
  assert.equal(rows[0].shortDate, '30/11/2026');
  assert.equal(rows[0].dayAndDateLabel, 'Senin, 30 November 2026');
  assert.equal(rows[0].waveTitle, 'Gelombang I (Jalur Awal)');
  assert.equal(rows[0].paymentLabel, 'QRIS (Lunas)');
  assert.equal(rows[0].selectionStatusLabel, 'Terverifikasi');
  assert.equal(rows[0].convertedLabel, 'Belum Konversi');
});

test('paginateItems, chunkArray, filterPortalAccounts, parseBulkAccountsInput, and buildCompactStorageJson scale cleanly for 1000+ accounts and 500+ registrants', async () => {
  const {
    paginateItems,
    chunkArray,
    filterPortalAccounts,
    parseBulkAccountsInput,
    buildCompactStorageJson,
  } = await import('./schoolLogic');

  const accounts = Array.from({ length: 1200 }, (_, i) => ({
    id: `acc-${i + 1}`,
    username: `siswa.${i + 1}`,
    email: `siswa${i + 1}@mtsnurussalam.sch.id`,
    whatsapp: `08232611${String(i).padStart(4, '0')}`,
    fullName: `Siswa Uji ${i + 1}`,
    role: (i % 5 === 0 ? 'wali_murid' : 'siswa') as 'wali_murid' | 'siswa',
    approvalStatus: (i % 10 === 0 ? 'pending' : 'approved') as 'pending' | 'approved',
    linkedNisn: `012839${String(i).padStart(4, '0')}`,
  }));

  const page1 = paginateItems(accounts, 1, 25);
  assert.equal(page1.totalItems, 1200);
  assert.equal(page1.totalPages, 48);
  assert.equal(page1.pageItems.length, 25);
  assert.equal(page1.startIndex, 1);
  assert.equal(page1.endIndex, 25);

  const pageLast = paginateItems(accounts, 999, 50);
  assert.equal(pageLast.currentPage, 24);
  assert.equal(pageLast.startIndex, 1151);
  assert.equal(pageLast.endIndex, 1200);

  const filtered = filterPortalAccounts(accounts, 'siswa.1199', 'ALL', 'ALL');
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'acc-1199');

  const chunks = chunkArray(accounts, 400);
  assert.deepEqual(
    chunks.map((c) => c.length),
    [400, 400, 400]
  );

  const spmb550 = Array.from({ length: 550 }, (_, i) => ({ id: `spmb-${i + 1}` }));
  assert.deepEqual(
    chunkArray(spmb550, 400).map((c) => c.length),
    [400, 150]
  );

  const csvSample = [
    'Nama Lengkap,Username,Email,WhatsApp,Role,Password,NISN',
    'Budi Santoso,siswa.budi,budi@mtsnurussalam.sch.id,081234567890,siswa,Rahasia123,0128399001',
    'Ibu Siti,wali.budi,siti@wali.mtsnurussalam.sch.id,+06281234567891,wali_murid,WaliRahasia,0128399001',
  ].join('\n');
  const parsedCsv = parseBulkAccountsInput(csvSample);
  assert.equal(parsedCsv.ok, true);
  assert.equal(parsedCsv.accounts.length, 2);
  assert.equal(parsedCsv.accounts[1].role, 'wali_murid');
  assert.equal(parsedCsv.accounts[1].linkedNisn, '0128399001');

  const compactStr = buildCompactStorageJson(accounts, 200, 500000);
  const parsedCompact = JSON.parse(compactStr);
  assert.equal(parsedCompact.length, 200);
});

test('isSyntheticDummySpmbRecord detects only synthetic test/seed SPMB entries and preserves real applicants', async () => {
  const { isSyntheticDummySpmbRecord, filterOutSyntheticDummySpmb } = await import('./schoolLogic');

  const records = [
    { id: 'spmb-seed-001', regNumber: 'SPMB-2027-1001-001', fullName: 'Muhammad Zidan Al-Faruq' },
    { id: 'SPMB-2027-7788-002', regNumber: 'SPMB-2027-7788-002', fullName: 'Siti Aminah Test Sync' },
    { id: 'SPMB-2027-990001', regNumber: 'SPMB-2027-990001', fullName: 'Calon Siswa Uji 1' },
    { id: 'SPMB-2027-1088-002', regNumber: 'SPMB-2027-1088-002', fullName: 'Muhammad Raffa Al-Fatih' },
    { id: 'SPMB-2027-990002', regNumber: 'SPMB-2027-990002', fullName: 'Ananda Putri Kinasih' },
  ];

  assert.equal(isSyntheticDummySpmbRecord(records[0]), true);
  assert.equal(isSyntheticDummySpmbRecord(records[1]), true);
  assert.equal(isSyntheticDummySpmbRecord(records[2]), true);
  assert.equal(isSyntheticDummySpmbRecord(records[3]), false);
  assert.equal(isSyntheticDummySpmbRecord(records[4]), false);

  const cleaned = filterOutSyntheticDummySpmb(records);
  assert.equal(cleaned.length, 2);
  assert.equal(cleaned[0].regNumber, 'SPMB-2027-1088-002');
});

test('URL, media, and filename sanitizers block dangerous schemes and path traversal payloads', async () => {
  const {
    sanitizeExternalUrl,
    sanitizeMediaUrl,
    sanitizeUploadedFileName,
    parseVideoSource,
  } = await import('./schoolLogic');

  assert.equal(sanitizeExternalUrl('javascript:alert(1)', '#'), '#');
  assert.equal(sanitizeExternalUrl('vbscript:msgbox(1)', '#'), '#');
  assert.equal(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>', '#'), '#');
  assert.equal(sanitizeExternalUrl('https://wa.me/6282326110578'), 'https://wa.me/6282326110578');
  assert.equal(sanitizeExternalUrl('/spmb'), '/spmb');

  assert.equal(sanitizeMediaUrl('javascript:alert(1)', ''), '');
  assert.equal(sanitizeMediaUrl('data:image/svg+xml;base64,PHN2Zz4=', ''), '');
  assert.ok(sanitizeMediaUrl('data:image/png;base64,iVBORw0KGgo=', '').startsWith('data:image/png;base64,'));
  assert.equal(sanitizeMediaUrl('/assets/madrasah-1-gedung.png'), '/assets/madrasah-1-gedung.png');

  assert.equal(parseVideoSource('javascript:alert(1)').kind, 'empty');
  assert.equal(parseVideoSource('https://evil.example/embed/attack').isEmbeddable, false);
  assert.notEqual(parseVideoSource('https://evil.example/embed/attack').kind, 'iframe_embed');
  assert.equal(parseVideoSource('https://www.youtube.com/watch?v=invalid<script>').isEmbeddable, false);

  const safeName = sanitizeUploadedFileName('../../etc/passwd\u0000kk.pdf');
  assert.ok(!safeName.includes('..'));
  assert.ok(!safeName.includes('/'));
  assert.ok(!safeName.includes('\u0000'));
});

test('safeJsonParse, neutralizeSpreadsheetCell, validateAccountRegistration, and JSON export redaction enforce security boundaries', async () => {
  const {
    DEFAULT_SITE_MAINTENANCE,
    safeJsonParse,
    neutralizeSpreadsheetCell,
    validateAccountRegistration,
    redactAccountSecretsForExport,
    buildSuperAdminJsonBundle,
  } = await import('./schoolLogic');

  const parsedProto = safeJsonParse<Record<string, unknown>>(
    '{"name":"ok","__proto__":{"polluted":true},"constructor":{"bad":1},"nested":{"prototype":"x"}}',
    {}
  );
  assert.equal(parsedProto.name, 'ok');
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(parsedProto, 'constructor'), false);

  assert.equal(neutralizeSpreadsheetCell('=CMD("calc")'), '\'=CMD("calc")');
  assert.equal(neutralizeSpreadsheetCell('+1+1'), '\'+1+1');
  assert.equal(neutralizeSpreadsheetCell('@SUM(A1:A2)'), '\'@SUM(A1:A2)');
  assert.equal(neutralizeSpreadsheetCell('Muhammad Raffa'), 'Muhammad Raffa');

  const privilegedAttempt = validateAccountRegistration(
    {
      fullName: 'Penyerang Uji',
      username: 'attacker1',
      email: 'attacker@example.com',
      whatsapp: '08123456789',
      password: 'Password123',
      role: 'admin_madrasah',
    },
    { isPublicRegistration: true }
  );
  assert.equal(privilegedAttempt.valid, false);
  assert.ok(privilegedAttempt.errors.role);

  const redacted = redactAccountSecretsForExport([
    { id: 'acc-1', username: 'guru1', password: 'SecretPassword123' },
  ]) as Array<{ password: string }>;
  assert.equal(redacted[0].password, '••••••••');

  const bundle = buildSuperAdminJsonBundle({
    scope: 'accounts_and_logs',
    siteControl: DEFAULT_SITE_MAINTENANCE,
    cms: {},
    accounts: [{ id: 'acc-1', username: 'guru1', password: 'SecretPassword123' }],
    loginActivities: [],
    spmbRegistrations: [],
    students: [],
    teachers: [],
    classes: [],
    subjects: [],
    grades: [],
    auditLogs: [],
  });
  assert.equal((bundle.accounts as Array<{ password: string }>)[0].password, '••••••••');
});

test('mergeCmsWithDefaults strips legacy CMS scaffolding text and sanitizes unsafe URLs', async () => {
  const { mergeCmsWithDefaults, INITIAL_CMS_STATE } = await import('../data/initialCmsData');

  assert.equal(
    /atur di cms|kelola di cms|via cms|cms dinamis/i.test(JSON.stringify(INITIAL_CMS_STATE)),
    false
  );

  const merged = mergeCmsWithDefaults({
    topBar: {
      ...INITIAL_CMS_STATE.topBar,
      instagramUrl: 'javascript:alert(1)',
    },
    hero: {
      ...INITIAL_CMS_STATE.hero,
      backgroundImageUrl: 'javascript:alert(2)',
    },
    videoProfile: {
      ...INITIAL_CMS_STATE.videoProfile,
      overlaySubtitle: 'Atur URL Video di CMS',
      youtubeChannelUrl: 'javascript:alert(3)',
    },
    statistics: [
      {
        ...INITIAL_CMS_STATE.statistics[0],
        placeholderText: 'Diatur via CMS',
        note: 'Kelola di CMS segera',
      },
    ],
  });

  assert.equal(merged.topBar.instagramUrl, INITIAL_CMS_STATE.topBar.instagramUrl);
  assert.equal(merged.hero.backgroundImageUrl, INITIAL_CMS_STATE.hero.backgroundImageUrl);
  assert.equal(merged.videoProfile.overlaySubtitle, INITIAL_CMS_STATE.videoProfile.overlaySubtitle);
  assert.equal(merged.videoProfile.youtubeChannelUrl, INITIAL_CMS_STATE.videoProfile.youtubeChannelUrl);
  assert.equal(merged.statistics[0].placeholderText, INITIAL_CMS_STATE.statistics[0].placeholderText);
  assert.equal(merged.statistics[0].note, INITIAL_CMS_STATE.statistics[0].note);
});

test('getSpmbTrackingSummary computes accurate 4-stage timeline and instructions across all statuses', async () => {
  const { getSpmbTrackingSummary } = await import('./schoolLogic');

  const pending = getSpmbTrackingSummary({
    selectionStatus: 'menunggu_verifikasi',
    paymentStatus: 'menunggu',
    paymentMethod: 'qris',
    convertedToStudent: false,
  });
  assert.equal(pending.currentStep, 2);
  assert.equal(pending.isRejected, false);
  assert.equal(pending.steps[0].state, 'done');
  assert.equal(pending.steps[1].state, 'active');
  assert.equal(pending.steps[2].state, 'pending');
  assert.equal(pending.steps[3].state, 'pending');

  const verified = getSpmbTrackingSummary({
    selectionStatus: 'terverifikasi',
    paymentStatus: 'lunas',
    paymentMethod: 'transfer',
    convertedToStudent: false,
  });
  assert.equal(verified.currentStep, 3);
  assert.equal(verified.steps[1].state, 'done');
  assert.equal(verified.steps[2].state, 'active');

  const passed = getSpmbTrackingSummary({
    selectionStatus: 'lulus_seleksi',
    paymentStatus: 'lunas',
    paymentMethod: 'qris',
    convertedToStudent: false,
  });
  assert.equal(passed.currentStep, 3);
  assert.equal(passed.steps[2].state, 'done');
  assert.equal(passed.steps[3].state, 'active');
  assert.ok(passed.nextInstruction.includes('LULUS SELEKSI'));

  const enrolled = getSpmbTrackingSummary({
    selectionStatus: 'daftar_ulang_selesai',
    paymentStatus: 'lunas',
    paymentMethod: 'tunai',
    convertedToStudent: true,
  });
  assert.equal(enrolled.currentStep, 4);
  assert.equal(enrolled.steps.every((s) => s.state === 'done'), true);
  assert.ok(enrolled.nextInstruction.includes('SIAKAD'));

  const rejectedPayment = getSpmbTrackingSummary({
    selectionStatus: 'menunggu_verifikasi',
    paymentStatus: 'ditolak',
    paymentMethod: 'transfer',
    convertedToStudent: false,
  });
  assert.equal(rejectedPayment.isRejected, true);
  assert.equal(rejectedPayment.steps[1].state, 'error');
});

test('mergeCmsWithDefaults upgrades legacy imprecise map coordinates to precise MTs NU Nurussalam place link', async () => {
  const { INITIAL_CMS_STATE, mergeCmsWithDefaults } = await import('../data/initialCmsData');

  const upgraded = mergeCmsWithDefaults({
    contact: {
      addressNote:
        'JL. RAYA BESITO NO. 47 A RT. 4 RW. V, Kec. Gebog, Kab. Kudus, Prov. Jawa Tengah · Titik Koordinat: -6.7542, 110.8429',
      districtLabel: 'JL. RAYA BESITO NO. 47 A RT. 4 RW. V, Kec. Gebog, Kab. Kudus, Prov. Jawa Tengah',
      mapsEmbedQuery: '-6.7542,110.8429',
      mapsDirectUrl: 'https://www.google.com/maps?q=-6.7542,110.8429',
      operationalHours: 'Senin – Sabtu',
    },
  });

  assert.equal(upgraded.contact.mapsEmbedQuery, '-6.754232,110.8431152');
  assert.equal(upgraded.contact.mapsDirectUrl, INITIAL_CMS_STATE.contact.mapsDirectUrl);
  assert.ok((upgraded.contact.mapsDirectUrl || '').includes('MTs+NU+Nurussalam'));
  assert.ok(upgraded.contact.addressNote.includes('-6.754232, 110.8431152'));

  const customPreserved = mergeCmsWithDefaults({
    contact: {
      addressNote: 'Alamat Khusus',
      districtLabel: 'Gebog, Kudus',
      mapsEmbedQuery: '-6.7550,110.8440',
      mapsDirectUrl: 'https://www.google.com/maps?q=-6.7550,110.8440',
      operationalHours: 'Senin – Sabtu',
    },
  });
  assert.equal(customPreserved.contact.mapsEmbedQuery, '-6.7550,110.8440');
  assert.equal(customPreserved.contact.mapsDirectUrl, 'https://www.google.com/maps?q=-6.7550,110.8440');
});




