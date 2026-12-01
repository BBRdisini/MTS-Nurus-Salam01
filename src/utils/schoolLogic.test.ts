import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateSpmbForm,
  generateSpmbRegNumber,
  calculateFinalGrade,
  canRoleAccessModule,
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

test('canRoleAccessModule strictly enforces 6-tier RBAC permissions', () => {
  assert.equal(canRoleAccessModule('super_admin', 'fonnte_security'), true);
  assert.equal(canRoleAccessModule('admin_madrasah', 'cms'), true);
  assert.equal(canRoleAccessModule('admin_madrasah', 'fonnte_security'), false);
  assert.equal(canRoleAccessModule('panitia_spmb', 'spmb_admin'), true);
  assert.equal(canRoleAccessModule('panitia_spmb', 'grading'), false);
  assert.equal(canRoleAccessModule('guru', 'grading'), true);
  assert.equal(canRoleAccessModule('guru', 'cms'), false);
  assert.equal(canRoleAccessModule('siswa', 'student_portal'), true);
  assert.equal(canRoleAccessModule('siswa', 'cms'), false);
  assert.equal(canRoleAccessModule('wali_murid', 'student_portal'), true);
  assert.equal(canRoleAccessModule('wali_murid', 'spmb_admin'), false);
});

test('formatFonnteNotificationMessage includes registration number and official contact', () => {
  const msg = formatFonnteNotificationMessage({
    type: 'registration',
    recipientName: 'Ahmad Fauzi',
    regNumber: 'SPMB-2027-5678-001',
  });
  assert.ok(msg.includes('SPMB-2027-5678-001'));
  assert.ok(msg.includes('MTs NURUS SALAM KUDUS'));
});
