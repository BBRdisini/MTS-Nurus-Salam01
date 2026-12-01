# Security Specification — MTs Nurus Salam Kudus (Phase 0 TDD)

## 1. Data Invariants

1. **Default-Deny Catch-All**: Every unmatched path in Firestore is strictly denied (`allow read, write: if false;`).
2. **Verified Admin & Staff Gate**: Admin mutations require `isSignedIn() && request.auth.token.email_verified == true` and either the bootstrapped super admin email (`kg18rn@gmail.com`) or existence in `/admins/{uid}`.
3. **Self-Assigned Role Prevention**: A regular user creating their own `/users/{userId}` document can only set `role` to `'siswa'` or `'wali_murid'`, never `'super_admin'`, `'admin_madrasah'`, `'panitia_spmb'`, or `'guru'`, and cannot modify `role` on update unless `isAdmin()`.
4. **PII Isolation**: `/users/{userId}` and `/spmb_registrations/{regId}` contain PII (`email`, `whatsapp`, `address`, `nisn`) and must NEVER allow blanket public `list` or `get` by unauthenticated or non-owner users.
5. **Strict Key & Size Enforcement**: Every `create` validates exact required and allowed keys (`hasAll` + `hasOnly`), string max lengths from `firebase-blueprint.json`, and server timestamps (`request.time`). Every `update` begins with `isValid[Entity](incoming())` and restricts mutated keys with `affectedKeys().hasOnly(...)`.
6. **Terminal State Locking**: Once an `SpmbRegistration` reaches `selectionStatus == 'daftar_ulang_selesai'`, non-admin users cannot mutate it further.
7. **Immutable Audit Logs**: `/audit_logs/{logId}` documents can never be updated or deleted after creation.

## 2. The "Dirty Dozen" Payloads

1. **Payload 1 (Privilege Escalation on User Creation)**: User attempts to create `/users/user123` with `role: "super_admin"`. -> `PERMISSION_DENIED`
2. **Payload 2 (Shadow Field Injection on CMS Item)**: Admin or user sends extra field `isHacked: true` to `/cms_items/item1`. -> `PERMISSION_DENIED`
3. **Payload 3 (Unverified Email Spoofing)**: Attacker with `email: "kg18rn@gmail.com"` but `email_verified: false` attempts to write `/cms_settings/hero`. -> `PERMISSION_DENIED`
4. **Payload 4 (PII Blanket Read on Users)**: Authenticated user `userA` attempts `get` on `/users/userB`. -> `PERMISSION_DENIED`
5. **Payload 5 (PII Query Scraping on SPMB Registrations)**: Non-owner user runs unscoped `list` on `/spmb_registrations`. -> `PERMISSION_DENIED`
6. **Payload 6 (Identity Spoofing on SPMB Creation)**: User `userA` creates `/spmb_registrations/reg1` with `applicantUid: "userB"`. -> `PERMISSION_DENIED`
7. **Payload 7 (Terminal State Mutation)**: Applicant attempts to update `/spmb_registrations/reg1` after `selectionStatus == "daftar_ulang_selesai"`. -> `PERMISSION_DENIED`
8. **Payload 8 (ID Poisoning Attack)**: Attacker attempts to create `/cms_items/invalid$$$id` with disallowed characters. -> `PERMISSION_DENIED`
9. **Payload 9 (Denial of Wallet Oversized String)**: User submits `address` with 5,000 characters (> 500 max) to `/spmb_registrations/reg1`. -> `PERMISSION_DENIED`
10. **Payload 10 (Forged Client Timestamp)**: User submits `createdAt` in the past or future (`!= request.time`). -> `PERMISSION_DENIED`
11. **Payload 11 (Immutable Field Mutation)**: User attempts to change `createdAt` or `applicantUid` during an update on `/spmb_registrations/reg1`. -> `PERMISSION_DENIED`
12. **Payload 12 (Audit Log Tampering)**: User or Admin attempts to `update` or `delete` `/audit_logs/log1`. -> `PERMISSION_DENIED`
