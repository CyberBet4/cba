export type SavingsProductType = "target" | "safebox" | "spend-save";

export type SavingsFrequency = "daily" | "weekly" | "monthly";

export type SpendSaveMethod = "percentage" | "fixed";

export type ProductStatus = "active" | "inactive";

export interface SavingsProductBase {
  id: string;
  name: string;
  type: SavingsProductType;
  status: ProductStatus;
  currency: string;
  description: string;
  /** Annual nominal interest rate, percent. Illustrative. */
  interestRate: number;
  withdrawalConditions: string;
}

export interface TargetSavingsProduct extends SavingsProductBase {
  type: "target";
  minAmount: number;
  maxAmount: number;
  frequencies: SavingsFrequency[];
  minDurationMonths: number;
  maxDurationMonths: number;
  categories: string[];
  autoContributionSupported: boolean;
  earlyWithdrawalFeePct: number;
  /** Product terms: accrued but unposted interest is forfeited on early closure. */
  forfeitsAccruedInterestOnEarlyWithdrawal: boolean;
}

export interface SafeboxProduct extends SavingsProductBase {
  type: "safebox";
  minAmount: number;
  maxAmount: number;
  frequencies: SavingsFrequency[];
  breakFeePct: number;
  /** Product terms: accrued but unposted interest is forfeited on early break. */
  forfeitsAccruedInterestOnBreak: boolean;
}

export interface SpendSaveProduct extends SavingsProductBase {
  type: "spend-save";
  methods: SpendSaveMethod[];
  percentageMin: number;
  percentageMax: number;
  fixedMin: number;
  fixedMax: number;
  appliesTo: string;
}

export type SavingsProduct =
  | TargetSavingsProduct
  | SafeboxProduct
  | SpendSaveProduct;

export type CustomerStatus = "Active" | "Dormant" | "Suspended";

export type CustomerAccountType = "Personal" | "Business";

export interface Customer {
  id: string;
  name: string;
  accountNumber: string;
  phone: string;
  email: string;
  status: CustomerStatus;
  registeredAt: string;
  accountType: CustomerAccountType;
  tier: number;
  currency: string;
  mainBalance: number;
}

export type TargetSavingsStatus =
  | "active"
  | "paused"
  | "disabled"
  | "matured"
  | "withdrawn";
export type SafeboxStatus = "enabled" | "paused" | "disabled";
export type SpendSaveStatus = "active" | "paused" | "disabled";

interface SubscriptionBase {
  id: string;
  customerId: string;
  productId: string;
  productName: string;
  accountId: string;
  currency: string;
  fundingSource: string;
  openedAt: string;
  pausedAt?: string;
  pauseReason?: string;
  disabledAt?: string;
  disableReason?: string;
  /** Net amount returned to Main Balance on disable. */
  returnedAmount?: number;
  /** Fee/penalty deducted during disable, where configured. */
  disableFeeAmount?: number;
}

export interface TargetSavingsSubscription extends SubscriptionBase {
  productType: "target";
  status: TargetSavingsStatus;
  targetName: string;
  targetCategory: string;
  targetAmount: number;
  amountSaved: number;
  frequency: SavingsFrequency;
  suggestedContribution: number;
  startDate: string;
  maturityDate: string;
  autoContribution: boolean;
}

export interface SafeboxSubscription extends SubscriptionBase {
  productType: "safebox";
  status: SafeboxStatus;
  fixedAmount: number;
  frequency: SavingsFrequency;
  autoDepositTime: string;
  /** Cumulative deposits (principal) — not reduced by withdrawals. */
  totalSaved: number;
  /** Current value of the Safebox (principal + posted interest − withdrawals). */
  currentBalance: number;
  nextDepositDate?: string;
}

export interface SpendSaveSubscription extends SubscriptionBase {
  productType: "spend-save";
  status: SpendSaveStatus;
  method: SpendSaveMethod;
  percentage?: number;
  fixedAmount?: number;
  /** Cumulative successful savings deductions only. */
  totalSaved: number;
  successfulDeductions: number;
  failedDeductions: number;
  destinationWallet: string;
  activatedAt: string;
}

export type SavingsSubscription =
  | TargetSavingsSubscription
  | SafeboxSubscription
  | SpendSaveSubscription;

export type TransactionStatus = "successful" | "pending" | "failed";

export interface BankingTransaction {
  id: string;
  reference: string;
  customerId: string;
  type: string;
  direction: "debit" | "credit";
  amount: number;
  currency: string;
  status: TransactionStatus;
  date: string;
  narration: string;
  debitAccount: string;
  creditAccount: string;
  channel?: string;
  failureReason?: string;
}

export type SavingsTransactionType =
  | "Manual Funding"
  | "Automatic Contribution"
  | "Interest Credit"
  | "Withdrawal"
  | "Penalty"
  | "Deposit"
  | "Breaking Fee"
  | "Savings Deduction"
  | "Failed Savings Deduction";

export interface SavingsTransaction {
  id: string;
  reference: string;
  customerId: string;
  subscriptionId: string;
  savingsProduct: SavingsProductType;
  type: SavingsTransactionType;
  direction: "credit" | "debit";
  amount: number;
  currency: string;
  status: TransactionStatus;
  date: string;
  narration: string;
  sourceAccount: string;
  destinationAccount: string;
  channel?: string;
  failureReason?: string;
  originalTransactionRef?: string;
  originalTransactionAmount?: number;
  savingsMethod?: SpendSaveMethod;
  savingsPercentage?: number;
  savingsFixedAmount?: number;
  savingsDeductionAmount?: number;
  interestRate?: number;
  interestPeriod?: string;
  /** Fee deducted when returning a disabled account's balance. */
  feeAmount?: number;
  feeNote?: string;
}

export interface ContributionScheduleEntry {
  id: string;
  customerId: string;
  subscriptionId: string;
  dueDate: string;
  dueTime?: string;
  expectedAmount: number;
  actualAmount?: number;
  status: "scheduled" | "paid" | "failed";
  failureReason?: string;
  transactionRef?: string;
}

export interface InterestRecord {
  id: string;
  customerId: string;
  subscriptionId: string;
  productType: "target" | "safebox";
  accrualPeriod: string;
  accrualDate: string;
  accruedAmount: number;
  postedDate?: string;
  postedAmount?: number;
  rate: number;
  adjustment?: number;
  adjustmentNote?: string;
  forfeiture?: number;
}

export interface ActivityLogEntry {
  id: string;
  customerId: string;
  subscriptionId?: string;
  productName?: string;
  administrator: string;
  action: string;
  previousValue?: string;
  newValue?: string;
  at: string;
  outcome: "success" | "failed";
  note?: string;
  reason?: string;
  amountReturned?: number;
  feeAmount?: number;
  verificationType?: VerificationType;
  /** Masked verification identifier or reset reference for traceability. */
  verificationReference?: string;
}

export interface CustomerDetailsData {
  subscriptions: SavingsSubscription[];
  bankingTransactions: BankingTransaction[];
  savingsTransactions: SavingsTransaction[];
  schedules: ContributionScheduleEntry[];
  interestRecords: InterestRecord[];
  activityLog: ActivityLogEntry[];
}

export interface UnifiedTransaction {
  id: string;
  category: "banking" | "savings";
  reference: string;
  type: string;
  narration: string;
  amount: number;
  currency: string;
  direction: "debit" | "credit";
  status: TransactionStatus;
  date: string;
  debitAccount: string;
  creditAccount: string;
  channel?: string;
  failureReason?: string;
  savings?: SavingsTransaction;
}


// ---------------------------------------------------------------------------
// KYC & additional customer management sections
// ---------------------------------------------------------------------------

export type VerificationType = "BVN" | "NIN";

export type KycVerificationStatus =
  | "verified"
  | "pending"
  | "failed"
  | "unverified";

export type KycLookupOutcome = "successful" | "failed";

export interface KycLookupRecord {
  id: string;
  verificationType: VerificationType;
  administratorName: string;
  administratorAccountId: string;
  lookupAt: string;
  attemptNumber: number;
  outcome: KycLookupOutcome;
  /** Identifier context at the time of this lookup (masked/internal only). */
  maskedIdentifier?: string;
  identifierKey?: string;
  failureReason?: string;
}

export interface KycPreviousIdentifier {
  maskedIdentifier: string;
  identifierKey: string;
  replacedAt: string;
  replacedBy: string;
}

export type KycResetType = "normal" | "exception-authorised";

export interface KycResetRecord {
  id: string;
  reference: string;
  verificationType: VerificationType;
  /** Underlying BVN/NIN key used to enforce the shared reset policy. */
  identifierKey: string;
  previousAttempts: number;
  newAttempts: number;
  reason: string;
  resetBy: string;
  resetByAccountId: string;
  resetAt: string;
  resetType: KycResetType;
  exceptionReference?: string;
}

export type ResetExceptionStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "consumed";

export interface KycExceptionApproval {
  /** Approval reference when approved/consumed; empty for pending/rejected. */
  reference: string;
  requestReference: string;
  approvalReference?: string;
  verificationType: VerificationType;
  identifierKey: string;
  maskedIdentifier: string;
  customerId: string;
  customerName: string;
  accountNumber?: string;
  requestedBy: string;
  requestedByAccountId: string;
  requestedAt: string;
  requestReason: string;
  resetCountAtRequest: number;
  status: ResetExceptionStatus;
  approvedBy?: string;
  approvedByAccountId?: string;
  approvedAt?: string;
  approvalReason?: string;
  rejectedBy?: string;
  rejectedByAccountId?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  note?: string;
  consumedAt?: string;
  consumedBy?: string;
  consumedByAccountId?: string;
  consumedByResetReference?: string;
  resetExecutionStatus?: "not-executed" | "executed";
}

export interface KycVerificationRecord {
  type: VerificationType;
  maskedIdentifier: string;
  /** Full mock identifier used only to prefill the update form. */
  identifier?: string;
  /** Underlying identifier key — used only for the shared reset policy. */
  identifierKey: string;
  identifierMissing?: boolean;
  /** Previous verified identifiers retained for history/reset audit. */
  previousIdentifiers?: KycPreviousIdentifier[];
  status: KycVerificationStatus;
  attemptsUsed: number;
  maxAttempts: number;
  lookupHistory: KycLookupRecord[];
}

export type DocumentVerificationStatus =
  | "verified"
  | "pending"
  | "rejected"
  | "expired";

export interface CustomerDocumentRecord {
  id: string;
  name: string;
  documentType: string;
  reference: string;
  uploadedAt: string;
  expiryDate?: string;
  status: DocumentVerificationStatus;
  verifiedBy?: string;
  note?: string;
}

export interface SecurityActivityRecord {
  id: string;
  at: string;
  action: string;
  channel: string;
  status: "successful" | "failed";
  detail?: string;
}

export interface CustomerSecurityProfile {
  securityStatus: "protected" | "attention-required";
  twoFactorEnabled: boolean;
  transactionPinSet: boolean;
  biometricLoginEnabled: boolean;
  lastPasswordChangeAt: string;
  lastLoginAt: string;
  failedLoginAttemptsLast30Days: number;
  activeSessions: number;
  activity: SecurityActivityRecord[];
}

export type NotificationChannel = "Email" | "SMS" | "Push" | "In-app";

export interface NotificationPreference {
  id: string;
  category: string;
  description: string;
  channels: Record<NotificationChannel, boolean>;
}

export interface NotificationHistoryRecord {
  id: string;
  title: string;
  message: string;
  channel: NotificationChannel;
  sentAt: string;
  status: "delivered" | "failed" | "pending";
  destination: string;
}

export interface CustomerNotificationsData {
  preferences: NotificationPreference[];
  history: NotificationHistoryRecord[];
}

export interface BonusStructureRecord {
  id: string;
  name: string;
  type: string;
  status: "active" | "inactive" | "expired";
  startDate: string;
  endDate?: string;
  summary: string;
  value: string;
  qualification?: string;
}

export interface AddressRecord {
  id: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  country: string;
  postalCode?: string;
  effectiveFrom: string;
  effectiveTo?: string;
  status: "current" | "previous";
}

export interface AddressActivityRecord {
  id: string;
  at: string;
  action: string;
  status: "verified" | "pending" | "rejected";
  changedBy: string;
  note?: string;
}

export interface CustomerAddressesData {
  current: AddressRecord;
  previous: AddressRecord[];
  updateStatus: "verified" | "pending-verification";
  lastUpdatedAt: string;
  activity: AddressActivityRecord[];
}

export interface CustomerManagementData {
  kyc: KycVerificationRecord[];
  documents: CustomerDocumentRecord[];
  security: CustomerSecurityProfile;
  notifications: CustomerNotificationsData;
  bonusStructures: BonusStructureRecord[];
  addresses: CustomerAddressesData;
}
