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
