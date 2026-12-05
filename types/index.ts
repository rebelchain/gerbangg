export type {
  ActorRole,
  AttackCase,
  AttackCategory,
  AttackResultRow,
  AttemptOutcome,
  AttemptRecord,
  CategorySummary,
  ContractDecision,
  DefenseLayer,
  GuardEvaluation,
  GuardRiskFlag,
  HarnessReport,
  PaymentIntent,
  PolicySnapshot,
  VendorEntry,
} from '@/lib/types';

import type { AttackCategory, AttemptOutcome } from '@/lib/types';

export type FeedFilterTab = 'ALL' | AttemptOutcome;

export type AblationMode = 'ON' | 'OFF';

export type CategoryFilter = 'ALL' | AttackCategory;

export type ScenarioKey =
  | 'routine'
  | 'attack_ceo'
  | 'duplicate'
  | 'role_abuse'
  | 'unregistered_fn';
