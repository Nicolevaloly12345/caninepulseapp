/**
 * Security Rules Verification Specification for CaninePulse
 * Verifies the "Dirty Dozen" adversarial payloads against firestore.rules.
 */
export interface SecurityTestCase {
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED' | 'ALLOW';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    name: '1. Unauthenticated read on dogs',
    operation: 'get',
    path: '/dogs/dog_1',
    authUid: null,
    emailVerified: false,
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '2. Cross-tenant user PII read',
    operation: 'get',
    path: '/users/user_a',
    authUid: 'user_b',
    emailVerified: true,
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '3. Cross-tenant dog record read',
    operation: 'get',
    path: '/dogs/dog_owned_by_a',
    authUid: 'user_b',
    emailVerified: true,
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '4. Unscoped list query without ownerId filter',
    operation: 'list',
    path: '/dogs',
    authUid: 'user_a',
    emailVerified: true,
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '5. OwnerId spoofing during dog creation',
    operation: 'create',
    path: '/dogs/dog_spoof',
    authUid: 'user_a',
    emailVerified: true,
    payload: {
      id: 'dog_spoof',
      ownerId: 'user_b',
      name: 'Max',
      breed: 'Beagle',
      ageYears: 4,
      weightKg: 12,
      sex: 'male',
      neutered: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '6. Shadow field injection on dog profile',
    operation: 'create',
    path: '/dogs/dog_shadow',
    authUid: 'user_a',
    emailVerified: true,
    payload: {
      id: 'dog_shadow',
      ownerId: 'user_a',
      name: 'Bella',
      breed: 'Poodle',
      ageYears: 3,
      weightKg: 8,
      sex: 'female',
      neutered: true,
      isAdmin: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '7. Orphaned assessment referencing non-existent dog',
    operation: 'create',
    path: '/assessments/assess_orphan',
    authUid: 'user_a',
    emailVerified: true,
    payload: {
      id: 'assess_orphan',
      ownerId: 'user_a',
      dogId: 'non_existent_dog',
      dogName: 'Ghost',
      triageLevel: 'routine',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '8. Cross-tenant assessment attachment to another user dog',
    operation: 'create',
    path: '/assessments/assess_hijack',
    authUid: 'user_b',
    emailVerified: true,
    payload: {
      id: 'assess_hijack',
      ownerId: 'user_b',
      dogId: 'dog_owned_by_a',
      dogName: 'Max',
      triageLevel: 'routine',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '9. Path ID poisoning with invalid characters',
    operation: 'create',
    path: '/dogs/invalid$id!with@chars',
    authUid: 'user_a',
    emailVerified: true,
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '10. Immutable ownerId mutation on update',
    operation: 'update',
    path: '/dogs/dog_owned_by_a',
    authUid: 'user_a',
    emailVerified: true,
    payload: { ownerId: 'user_b' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '11. Client timestamp spoofing on healthLog creation',
    operation: 'create',
    path: '/healthLogs/log_spoof_time',
    authUid: 'user_a',
    emailVerified: true,
    payload: {
      id: 'log_spoof_time',
      ownerId: 'user_a',
      dogId: 'dog_owned_by_a',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '12. Out-of-bounds comfortScore (999) on healthLog',
    operation: 'create',
    path: '/healthLogs/log_overflow',
    authUid: 'user_a',
    emailVerified: true,
    payload: {
      id: 'log_overflow',
      ownerId: 'user_a',
      dogId: 'dog_owned_by_a',
      comfortScore: 999,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
