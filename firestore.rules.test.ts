import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesContent = fs.readFileSync('firestore.rules', 'utf8');

test('Phase 0 Dirty Dozen & Eight Pillars Security Rule Verification', () => {
  // 1. Default-deny catch-all exists
  assert.ok(rulesContent.includes('match /{document=**}'));
  assert.ok(rulesContent.includes('allow read, write: if false;'));

  // 2. Verified email check exists to prevent email spoofing
  assert.ok(rulesContent.includes('request.auth.token.email_verified == true'));

  // 3. Path variable hardening (isValidId)
  assert.ok(rulesContent.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')"));

  // 4. Self-assigned privilege escalation blocked on /users/{userId}
  assert.ok(rulesContent.includes("(incoming().role == 'siswa' || incoming().role == 'wali_murid')"));

  // 5. Shadow field injection blocked via hasOnly on all entities
  assert.ok(rulesContent.includes('isValidCmsSetting'));
  assert.ok(rulesContent.includes('isValidCmsItem'));
  assert.ok(rulesContent.includes('isValidUserProfile'));
  assert.ok(rulesContent.includes('isValidSpmbRegistration'));
  assert.ok(rulesContent.includes('isValidSpmbPublicStatus'));
  assert.ok(rulesContent.includes('isValidPortalAccount'));
  assert.ok(rulesContent.includes('isValidAcademicRecord'));
  assert.ok(rulesContent.includes('isValidLoginActivity'));
  assert.ok(rulesContent.includes('isValidAuditLog'));

  // 6. Terminal state locking & cross-device scoped staff sync on SPMB registrations
  assert.ok(rulesContent.includes("existing().selectionStatus == 'menunggu_verifikasi'"));
  assert.ok(rulesContent.includes("hasSpmbStaffScope"));
  assert.ok(rulesContent.includes("hasPortalAccountScope"));
  assert.ok(rulesContent.includes("hasAcademicScope"));
  assert.ok(rulesContent.includes("hasLoginMonitorScope"));

  // 7. Temporal integrity (strict server timestamps)
  assert.ok(rulesContent.includes('incoming().createdAt == request.time'));
  assert.ok(rulesContent.includes('incoming().updatedAt == request.time'));

  // 8. Immutable audit logs
  assert.ok(rulesContent.includes('allow update, delete: if false;'));
});

