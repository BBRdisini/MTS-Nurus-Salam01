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
} from './schoolLogic';

test('validateSpmbForm accepts valid applicant payload and rejects invalid inputs', () => {
  const validPayload = {
    fullName: 'Ahmad Fauzi',
    nisn: '0123456789',
    birthPlace: 'Kudus',
    birthDate: '2014-05-12',
    gender: 'L' as const,
    previousSchool: 'MI NU Gebog Kudus',
    parentName: 'H. Sulaiman',
    whatsapp: '085700178277',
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

test('validateAccountRegistration validates username, password, and linked NISN for wali_murid/siswa', () => {
  const validWali = validateAccountRegistration({
    fullName: 'H. Ahmad Syafi’i',
    username: 'wali.faruq',
    email: 'syafii@mtsnurussalam.sch.id',
    password: 'Password123',
    role: 'wali_murid',
    linkedNisn: '0128391001',
  });
  assert.equal(validWali.valid, true);

  const missingNisnWali = validateAccountRegistration({
    fullName: 'H. Ahmad Syafi’i',
    username: 'wali.faruq',
    email: 'syafii@mtsnurussalam.sch.id',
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
  // Pending accounts are blocked from accessing any portal module until approved
  assert.equal(canRoleAccessModule('guru', 'grading', 'pending'), false);
  assert.equal(canRoleAccessModule('wali_murid', 'student_portal', 'pending'), false);
  assert.equal(canRoleAccessModule('admin_madrasah', 'user_management', 'rejected'), false);

  // Approved accounts have distinct role-based module access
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

  // Pending admin or non-admin roles cannot manage passwords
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

test('formatFonnteNotificationMessage includes registration number and official contact', () => {
  const msg = formatFonnteNotificationMessage({
    type: 'registration',
    recipientName: 'Ahmad Fauzi',
    regNumber: 'SPMB-2027-5678-001',
  });
  assert.ok(msg.includes('SPMB-2027-5678-001'));
  assert.ok(msg.includes('MTs NU NURUSSALAM KUDUS'));
});
