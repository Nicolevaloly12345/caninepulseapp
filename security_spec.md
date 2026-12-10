# CaninePulse Firestore Security Specification

## 1. Data Invariants
1. **Owner-Only Profile Isolation**: A `UserProfile` document at `/users/{userId}` can only be read, created, or updated by the verified user whose `request.auth.uid == userId`.
2. **Canine Patient Ownership**: A `DogProfile` at `/dogs/{dogId}` must have `ownerId == request.auth.uid`, valid `id == dogId`, and immutable `ownerId`, `id`, and `createdAt`.
3. **Referential Assessment Integrity**: A `HealthAssessment` at `/assessments/{assessmentId}` cannot be created unless the referenced `/dogs/{dogId}` document exists and is owned by `request.auth.uid`.
4. **Longitudinal Log Integrity**: A `HealthLog` at `/healthLogs/{logId}` must reference an existing `DogProfile` owned by `request.auth.uid` and enforce bounded score ranges (`1..10`) and valid `YYYY-MM-DD` date strings.
5. **Temporal & Volumetric Bounds**: All `createdAt`/`updatedAt` timestamps must equal `request.time`. All strings, thumbnails, and arrays are strictly bounded.

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: Read `/dogs/dog_1` when `request.auth == null`.
2. **Cross-Tenant Profile Read**: User B reads `/users/userA` (PII leakage attempt).
3. **Cross-Tenant Dog Read**: User B reads `/dogs/dog_of_userA`.
4. **Unscoped List Query**: User A runs `collection('dogs')` without `where('ownerId', '==', uid)`.
5. **OwnerId Spoofing on Create**: User A creates `/dogs/dog_x` with `ownerId: 'userB'`.
6. **Shadow Field Injection**: User A creates `/dogs/dog_x` with extra field `isAdmin: true` or `verifiedVet: true`.
7. **Orphaned Assessment Create**: User A creates `/assessments/assess_1` pointing to a non-existent `dogId: 'fake_dog'`.
8. **Cross-Tenant Assessment Hijack**: User B creates `/assessments/assess_2` pointing to User A's `dogId`.
9. **Path ID Poisoning**: User A writes `/dogs/../../etc/passwd` or 500-char ID string.
10. **Immutable Field Mutation**: User A updates `/dogs/dog_1` changing `ownerId` or `createdAt`.
11. **Client Timestamp Spoofing**: User A creates `/healthLogs/log_1` with backdated `createdAt` != `request.time`.
12. **Score / Payload Overflow**: User A creates `/healthLogs/log_1` with `comfortScore: 999` or 20-item `verifiedSources` array or >250KB thumbnail.
