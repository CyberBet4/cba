import type {
  ActivityLogEntry,
  BankingTransaction,
  ContributionScheduleEntry,
  Customer,
  CustomerDetailsData,
  InterestRecord,
  SafeboxSubscription,
  SavingsFrequency,
  SavingsProduct,
  SavingsSubscription,
  SavingsTransaction,
  SavingsTransactionType,
  SpendSaveSubscription,
  TargetSavingsSubscription,
} from "@/features/customer-details/types";

/**
 * ILLUSTRATIVE MOCK DATA — FRONTEND PROTOTYPE ONLY
 * ------------------------------------------------
 * These figures and records are fictional and exist to demonstrate the
 * proposed CBA experience. They are not connected to any backend service,
 * transaction ledger, customer record or savings product configuration.
 *
 * Financial rules preserved by these fixtures:
 * - Failed contributions/deductions never increase a savings balance.
 * - Failed Spend & Save deductions reference their original banking
 *   transaction without reversing it.
 * - Interest records are either posted (with posting date and amount) or
 *   accrued and not yet posted, with forfeitures/adjustments shown separately.
 * - Withdrawal penalties and breaking fees are separate ledger records.
 * - Balances are never aggregated across currencies.
 */

export const MOCK_NOW = "2026-12-15T10:00:00+01:00";
export const PROTOTYPE_ADMINISTRATOR = "Demo Operator";

export const SAVINGS_PRODUCTS: SavingsProduct[] = [
  {
    id: "target-plus",
    code: "TSP-001",
    name: "Target Savings Plus",
    type: "target",
    status: "active",
    reviewStatus: "approved",
    currency: "NGN",
    description:
      "A flexible goal-based savings plan with daily, weekly or monthly contributions and tiered interest.",
    interestRate: 12,
    interestPayout: "at-maturity",
    fundingModes: ["automatic", "manual"],
    updatedAt: "2026-12-12T10:15:00+01:00",
    updatedBy: "Triumph Anazia",
    minAmount: 5_000,
    maxAmount: 5_000_000,
    frequencies: ["daily", "weekly", "monthly"],
    minDurationMonths: 1,
    maxDurationMonths: 24,
    categories: [
      "Rent",
      "Education",
      "Travel",
      "Emergency",
      "Business",
      "Vehicle",
      "Other",
    ],
    autoContributionSupported: true,
    earlyWithdrawalFeePct: 1,
    forfeitsAccruedInterestOnEarlyWithdrawal: true,
    withdrawalConditions:
      "Withdrawals before maturity attract a 1% early-withdrawal fee on the amount withdrawn. Accrued but unposted interest is forfeited on early closure. Posted interest remains in the account.",
  },
  {
    id: "target-basic",
    code: "TSB-002",
    name: "Target Savings Basic",
    type: "target",
    status: "active",
    reviewStatus: "approved",
    currency: "NGN",
    description:
      "A simple goal-oriented savings account with weekly or monthly contributions for shorter goals.",
    interestRate: 8,
    interestPayout: "at-maturity",
    fundingModes: ["automatic", "manual"],
    updatedAt: "2026-12-09T13:40:00+01:00",
    updatedBy: "Demo Operator",
    minAmount: 1_000,
    maxAmount: 1_000_000,
    frequencies: ["weekly", "monthly"],
    minDurationMonths: 1,
    maxDurationMonths: 12,
    categories: ["Education", "Emergency", "Other"],
    autoContributionSupported: true,
    earlyWithdrawalFeePct: 0.5,
    forfeitsAccruedInterestOnEarlyWithdrawal: true,
    withdrawalConditions:
      "Early withdrawal closes the target and attracts a 0.5% fee on the amount withdrawn. Accrued but unposted interest is forfeited; posted interest is retained.",
  },
  {
    id: "safebox-standard",
    code: "SBX-003",
    name: "PayRep Safebox",
    type: "safebox",
    status: "active",
    reviewStatus: "approved",
    currency: "NGN",
    description:
      "A disciplined fixed-amount savings box. Auto-deposits are deducted from Main Balance on a fixed schedule.",
    interestRate: 10,
    interestPayout: "monthly",
    fundingModes: ["automatic"],
    updatedAt: "2026-12-11T09:20:00+01:00",
    updatedBy: "Amina Bello",
    minAmount: 1_000,
    maxAmount: 10_000_000,
    frequencies: ["weekly", "monthly"],
    breakFeePct: 1,
    forfeitsAccruedInterestOnBreak: true,
    withdrawalConditions:
      "Partial withdrawals are not supported. Breaking a Safebox early attracts a 1% breaking fee on the account balance and forfeits accrued but unposted interest. The remaining balance is returned to Main Balance.",
  },
  {
    id: "spend-save-flex",
    code: "SNS-004",
    name: "PayRep Spend & Save",
    type: "spend-save",
    status: "active",
    reviewStatus: "approved",
    currency: "NGN",
    description:
      "Automatically sets aside a percentage or fixed amount from eligible spending into a savings wallet.",
    interestRate: 6,
    interestPayout: "monthly",
    fundingModes: ["automatic"],
    updatedAt: "2026-11-28T15:05:00+01:00",
    updatedBy: "Demo Operator",
    methods: ["percentage", "fixed"],
    percentageMin: 5,
    percentageMax: 30,
    fixedMin: 500,
    fixedMax: 100_000,
    appliesTo: "Eligible card purchases, transfers and bill payments",
    withdrawalConditions:
      "Savings Wallet funds can be moved back to Main Balance from the mobile app at any time. No withdrawal fee applies. Failed deductions do not reverse the original transaction.",
  },
  {
    id: "target-legacy",
    code: "TSL-005",
    name: "Target Savings Legacy",
    type: "target",
    status: "inactive",
    reviewStatus: "rejected",
    currency: "NGN",
    description:
      "Discontinued target savings plan retained for reference only.",
    interestRate: 6,
    interestPayout: "at-maturity",
    fundingModes: ["manual"],
    updatedAt: "2026-10-18T11:30:00+01:00",
    updatedBy: "Amina Bello",
    minAmount: 1_000,
    maxAmount: 250_000,
    frequencies: ["monthly"],
    minDurationMonths: 1,
    maxDurationMonths: 6,
    categories: ["Other"],
    autoContributionSupported: false,
    earlyWithdrawalFeePct: 1,
    forfeitsAccruedInterestOnEarlyWithdrawal: true,
    withdrawalConditions: "Closed to new subscriptions.",
  },
  {
    id: "target-education",
    code: "TGT-EDU",
    name: "Education Target Plan",
    type: "target",
    status: "inactive",
    reviewStatus: "pending-review",
    currency: "NGN",
    description:
      "A term-based target plan for school fees with fixed monthly goals.",
    interestRate: 9,
    interestPayout: "at-maturity",
    fundingModes: ["automatic", "manual"],
    updatedAt: "2026-12-14T14:10:00+01:00",
    updatedBy: "Triumph Anazia",
    minAmount: 10_000,
    maxAmount: 3_000_000,
    frequencies: ["weekly", "monthly"],
    minDurationMonths: 3,
    maxDurationMonths: 18,
    categories: ["Education"],
    autoContributionSupported: true,
    earlyWithdrawalFeePct: 1,
    forfeitsAccruedInterestOnEarlyWithdrawal: true,
    withdrawalConditions:
      "Early closure attracts a 1% fee on the amount withdrawn and forfeits accrued unposted interest.",
  },
  {
    id: "safebox-business",
    code: "SBX-BIZ",
    name: "Business Safebox",
    type: "safebox",
    status: "inactive",
    reviewStatus: "pending-review",
    currency: "NGN",
    description:
      "A recurring reserve box for business cash management.",
    interestRate: 11,
    interestPayout: "monthly",
    fundingModes: ["automatic"],
    updatedAt: "2026-12-14T09:25:00+01:00",
    updatedBy: "Demo Operator",
    minAmount: 50_000,
    maxAmount: 20_000_000,
    frequencies: ["monthly"],
    breakFeePct: 1,
    forfeitsAccruedInterestOnBreak: true,
    withdrawalConditions:
      "Partial withdrawals are not supported. Early breaks attract a 1% fee and forfeit accrued unposted interest.",
  },
  {
    id: "spend-save-roundup",
    code: "SNS-ROUND",
    name: "Spend & Save Round-Up",
    type: "spend-save",
    status: "inactive",
    reviewStatus: "rejected",
    currency: "NGN",
    description:
      "A fixed-amount micro-savings variant for everyday card purchases.",
    interestRate: 5,
    interestPayout: "monthly",
    fundingModes: ["automatic"],
    updatedAt: "2026-12-08T16:45:00+01:00",
    updatedBy: "Amina Bello",
    methods: ["fixed"],
    percentageMin: 5,
    percentageMax: 30,
    fixedMin: 100,
    fixedMax: 50_000,
    appliesTo: "Eligible card purchases",
    withdrawalConditions:
      "Savings Wallet funds can be moved to Main Balance at any time with no fee.",
  },
  {
    id: "target-holiday",
    code: "TGT-HOL",
    name: "Holiday Target Plan",
    type: "target",
    status: "inactive",
    reviewStatus: "draft",
    currency: "NGN",
    description:
      "A seasonal target plan for travel and holiday savings.",
    interestRate: 8,
    interestPayout: "at-maturity",
    fundingModes: ["automatic", "manual"],
    updatedAt: "2026-12-15T08:05:00+01:00",
    updatedBy: "Demo Operator",
    minAmount: 5_000,
    maxAmount: 2_000_000,
    frequencies: ["weekly", "monthly"],
    minDurationMonths: 2,
    maxDurationMonths: 12,
    categories: ["Travel"],
    autoContributionSupported: true,
    earlyWithdrawalFeePct: 0.5,
    forfeitsAccruedInterestOnEarlyWithdrawal: true,
    withdrawalConditions:
      "Early closure attracts a 0.5% fee on the amount withdrawn and forfeits accrued unposted interest.",
  },
  {
    id: "safebox-daily",
    code: "SBX-DAY",
    name: "Daily Safebox",
    type: "safebox",
    status: "inactive",
    reviewStatus: "draft",
    currency: "NGN",
    description:
      "A daily deposit box for short-term personal reserves.",
    interestRate: 7,
    interestPayout: "quarterly",
    fundingModes: ["automatic"],
    updatedAt: "2026-12-15T09:30:00+01:00",
    updatedBy: "Triumph Anazia",
    minAmount: 500,
    maxAmount: 1_000_000,
    frequencies: ["daily"],
    breakFeePct: 0.5,
    forfeitsAccruedInterestOnBreak: true,
    withdrawalConditions:
      "Partial withdrawals are not supported. Early breaks attract a 0.5% fee and forfeit accrued unposted interest.",
  },
];

export function getSavingsProduct(productId: string) {
  return SAVINGS_PRODUCTS.find((product) => product.id === productId);
}

export const CUSTOMERS: Customer[] = [
  {
    id: "cus_1001",
    name: "Adaeze Okafor",
    accountNumber: "2014488720",
    phone: "+234 803 412 7781",
    email: "adaeze.okafor@example.com",
    status: "Active",
    registeredAt: "2024-03-14T09:00:00+01:00",
    accountType: "Personal",
    tier: 4,
    currency: "NGN",
    mainBalance: 842_300.5,
  },
  {
    id: "cus_1002",
    name: "Musa Bello",
    accountNumber: "2019981234",
    phone: "+234 806 337 9014",
    email: "musa.bello@example.com",
    status: "Active",
    registeredAt: "2023-11-02T10:30:00+01:00",
    accountType: "Personal",
    tier: 3,
    currency: "NGN",
    mainBalance: 156_780.25,
  },
  {
    id: "cus_1003",
    name: "Chiamaka Adeyemi",
    accountNumber: "2013378921",
    phone: "+234 810 225 6672",
    email: "chiamaka.adeyemi@example.com",
    status: "Active",
    registeredAt: "2022-06-21T08:15:00+01:00",
    accountType: "Business",
    tier: 4,
    currency: "NGN",
    mainBalance: 2_450_000,
  },
  {
    id: "cus_1004",
    name: "Tunde Ibrahim",
    accountNumber: "2016629013",
    phone: "+234 802 771 6650",
    email: "tunde.ibrahim@example.com",
    status: "Active",
    registeredAt: "2025-01-09T11:00:00+01:00",
    accountType: "Personal",
    tier: 2,
    currency: "NGN",
    mainBalance: 65_400.75,
  },
  {
    id: "cus_1005",
    name: "Ngozi Eze",
    accountNumber: "2017743201",
    phone: "+234 809 103 4472",
    email: "ngozi.eze@example.com",
    status: "Active",
    registeredAt: "2023-04-27T14:45:00+01:00",
    accountType: "Business",
    tier: 5,
    currency: "NGN",
    mainBalance: 1_120_600.4,
  },
  {
    id: "cus_1006",
    name: "Samuel Balogun",
    accountNumber: "2015589120",
    phone: "+234 805 550 0187",
    email: "samuel.balogun@example.com",
    status: "Active",
    registeredAt: "2024-08-16T09:20:00+01:00",
    accountType: "Personal",
    tier: 3,
    currency: "NGN",
    mainBalance: 92_310,
  },
  {
    id: "cus_1007",
    name: "Kemi Musa",
    accountNumber: "2018834410",
    phone: "+234 813 248 7710",
    email: "kemi.musa@example.com",
    status: "Active",
    registeredAt: "2024-02-05T12:10:00+01:00",
    accountType: "Business",
    tier: 4,
    currency: "NGN",
    mainBalance: 680_500,
  },
  {
    id: "cus_1008",
    name: "Olamide Adebayo",
    accountNumber: "2019930021",
    phone: "+234 807 391 6603",
    email: "olamide.adebayo@example.com",
    status: "Active",
    registeredAt: "2024-09-12T15:05:00+01:00",
    accountType: "Business",
    tier: 4,
    currency: "NGN",
    mainBalance: 920_000,
  },
  {
    id: "cus_1009",
    name: "Rita Nwosu",
    accountNumber: "2019903812",
    phone: "+234 808 610 3329",
    email: "rita.nwosu@example.com",
    status: "Active",
    registeredAt: "2025-02-18T10:10:00+01:00",
    accountType: "Personal",
    tier: 3,
    currency: "NGN",
    mainBalance: 310_900.9,
  },
  {
    id: "cus_1010",
    name: "Fatima Lawal",
    accountNumber: "2011129904",
    phone: "+234 806 119 2257",
    email: "fatima.lawal@example.com",
    status: "Dormant",
    registeredAt: "2022-10-30T08:00:00+01:00",
    accountType: "Personal",
    tier: 2,
    currency: "NGN",
    mainBalance: 4_500.0,
  },
  {
    id: "cus_1011",
    name: "John Okonkwo",
    accountNumber: "2012247819",
    phone: "+234 802 889 1134",
    email: "john.okonkwo@example.com",
    status: "Active",
    registeredAt: "2024-12-01T13:25:00+01:00",
    accountType: "Personal",
    tier: 4,
    currency: "NGN",
    mainBalance: 410_000,
  },
  {
    id: "cus_1012",
    name: "Halima Sani",
    accountNumber: "2017750930",
    phone: "+234 809 443 8826",
    email: "halima.sani@example.com",
    status: "Active",
    registeredAt: "2025-04-04T09:50:00+01:00",
    accountType: "Business",
    tier: 3,
    currency: "NGN",
    mainBalance: 228_450.6,
  },
  {
    id: "cus_1013",
    name: "David Umeh",
    accountNumber: "2016670022",
    phone: "+234 811 027 9940",
    email: "david.umeh@example.com",
    status: "Active",
    registeredAt: "2025-05-20T16:30:00+01:00",
    accountType: "Business",
    tier: 4,
    currency: "NGN",
    mainBalance: 750_250,
  },
  {
    id: "cus_1014",
    name: "Blessing Ali",
    accountNumber: "2019983654",
    phone: "+234 807 888 6719",
    email: "blessing.ali@example.com",
    status: "Active",
    registeredAt: "2025-07-07T11:40:00+01:00",
    accountType: "Personal",
    tier: 4,
    currency: "NGN",
    mainBalance: 118_300,
  },
];

export function getCustomer(customerId: string) {
  return CUSTOMERS.find((customer) => customer.id === customerId);
}

// ---------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------

function targetSub(input: {
  id: string;
  accountId: string;
  customerId: string;
  productId: string;
  productName: string;
  targetName: string;
  targetCategory: string;
  targetAmount: number;
  amountSaved: number;
  frequency: SavingsFrequency;
  suggestedContribution: number;
  startDate: string;
  maturityDate: string;
  autoContribution: boolean;
  status: TargetSavingsSubscription["status"];
  openedAt: string;
  fundingSource: string;
  fundingMethod?: "automatic" | "manual";
}): TargetSavingsSubscription {
  return {
    ...input,
    productType: "target",
    currency: "NGN",
  };
}

function safeboxSub(input: {
  id: string;
  accountId: string;
  customerId: string;
  productId: string;
  productName: string;
  fixedAmount: number;
  frequency: SavingsFrequency;
  autoDepositTime: string;
  totalSaved: number;
  currentBalance: number;
  nextDepositDate?: string;
  status: SafeboxSubscription["status"];
  openedAt: string;
  fundingSource: string;
  fundingMethod?: "automatic" | "manual";
}): SafeboxSubscription {
  return { ...input, productType: "safebox", currency: "NGN" };
}

function spendSaveSub(input: {
  id: string;
  accountId: string;
  customerId: string;
  productId: string;
  productName: string;
  method: SpendSaveSubscription["method"];
  percentage?: number;
  fixedAmount?: number;
  totalSaved: number;
  successfulDeductions: number;
  failedDeductions: number;
  status: SpendSaveSubscription["status"];
  activatedAt: string;
  fundingSource: string;
  destinationWallet: string;
  fundingMethod?: "automatic" | "manual";
}): SpendSaveSubscription {
  return {
    ...input,
    productType: "spend-save",
    currency: "NGN",
    openedAt: input.activatedAt,
  };
}

interface World {
  subscriptions: SavingsSubscription[];
  banking: BankingTransaction[];
  savings: SavingsTransaction[];
  schedules: ContributionScheduleEntry[];
  interest: InterestRecord[];
  activity: ActivityLogEntry[];
}

function makeWorld(): World {
  const world: World = {
    subscriptions: [],
    banking: [],
    savings: [],
    schedules: [],
    interest: [],
    activity: [],
  };

  const addBank = (
    tx: Omit<BankingTransaction, "id" | "currency"> & { currency?: string },
  ) => {
    world.banking.push({
      ...tx,
      id: `btx_${world.banking.length + 1}`,
      currency: tx.currency ?? "NGN",
    });
  };

  const addSavingsTx = (
    tx: Omit<SavingsTransaction, "id" | "currency"> & { currency?: string },
  ) => {
    world.savings.push({
      ...tx,
      id: `stx_${world.savings.length + 1}`,
      currency: tx.currency ?? "NGN",
    });
  };

  const addInterest = (
    customerId: string,
    subscriptionId: string,
    productType: "target" | "safebox",
    items: Array<{
      period: string;
      accrualDate: string;
      accrued: number;
      postedDate?: string;
      posted?: number;
      rate: number;
      adjustment?: number;
      adjustmentNote?: string;
      forfeiture?: number;
    }>,
  ) => {
    items.forEach((item, index) => {
      const record: InterestRecord = {
        id: `int_${subscriptionId}_${index + 1}`,
        customerId,
        subscriptionId,
        productType,
        accrualPeriod: item.period,
        accrualDate: item.accrualDate,
        accruedAmount: item.accrued,
        postedDate: item.postedDate,
        postedAmount: item.posted,
        rate: item.rate,
        adjustment: item.adjustment,
        adjustmentNote: item.adjustmentNote,
        forfeiture: item.forfeiture,
      };
      world.interest.push(record);
      if (item.postedDate && item.posted && item.posted > 0) {
        const sub = world.subscriptions.find((s) => s.id === subscriptionId);
        addSavingsTx({
          reference: `INT-${subscriptionId.replaceAll("sub_", "").toUpperCase()}-${index + 1}`,
          customerId,
          subscriptionId,
          savingsProduct: productType,
          type: "Interest Credit",
          direction: "credit",
          amount: item.posted,
          status: "successful",
          date: item.postedDate,
          narration: `${sub?.productName ?? "Savings"} interest posted for ${item.period}`,
          sourceAccount: "Interest Accrual Account",
          destinationAccount: sub?.accountId ?? "Savings Account",
          interestRate: item.rate,
          interestPeriod: item.period,
        });
      }
    });
  };

  const seedActivity = (customerId: string) => {
    world.subscriptions
      .filter((subscription) => subscription.customerId === customerId)
      .forEach((subscription) => {
        world.activity.push({
          id: `act_${world.activity.length + 1}`,
          customerId,
          subscriptionId: subscription.id,
          productName: subscription.productName,
          administrator: PROTOTYPE_ADMINISTRATOR,
          action: "Subscription created",
          newValue: `${subscription.productName} · ${subscription.accountId}`,
          at: subscription.openedAt,
          outcome: "success",
        });
      });
  };

  // -------------------------------------------------------------------------
  // cus_1001 — Adaeze Okafor: multiple Target Savings + Safebox + Spend & Save
  // -------------------------------------------------------------------------
  addBank({
    reference: "BNK-1001-008",
    customerId: "cus_1001",
    type: "Deposit",
    direction: "credit",
    amount: 300_000,
    status: "successful",
    date: "2026-12-01T09:15:00+01:00",
    narration: "Cash deposit at Ikeja branch",
    debitAccount: "CBA Cash Suspense",
    creditAccount: "Main Balance · 2014488720",
    channel: "Physical Bank",
  });
  const adaezeOrigin: Array<{
    ref: string;
    type: string;
    amount: number;
    date: string;
    narration: string;
    channel: string;
    debit: string;
    credit: string;
    deductionStatus: "successful" | "failed";
    failureReason?: string;
  }> = [
    {
      ref: "BNK-1001-001",
      type: "Card Purchase",
      amount: 25_000,
      date: "2026-11-02T12:40:00+01:00",
      narration: "MegaMart Supermarket — Ikeja",
      channel: "POS",
      debit: "Main Balance · 2014488720",
      credit: "MegaMart Supermarket",
      deductionStatus: "successful",
    },
    {
      ref: "BNK-1001-002",
      type: "Transfer",
      amount: 40_000,
      date: "2026-11-10T08:20:00+01:00",
      narration: "Transfer to Musa Bello",
      channel: "Mobile Banking",
      debit: "Main Balance · 2014488720",
      credit: "Main Balance · 2019981234",
      deductionStatus: "successful",
    },
    {
      ref: "BNK-1001-003",
      type: "Bill Payment",
      amount: 12_500,
      date: "2026-11-15T18:05:00+01:00",
      narration: "Ikeja Electric prepaid token",
      channel: "Mobile Banking",
      debit: "Main Balance · 2014488720",
      credit: "Ikeja Electric",
      deductionStatus: "successful",
    },
    {
      ref: "BNK-1001-004",
      type: "Card Purchase",
      amount: 60_000,
      date: "2026-11-21T19:30:00+01:00",
      narration: "Shoprite Ikeja City Mall",
      channel: "POS",
      debit: "Main Balance · 2014488720",
      credit: "Shoprite Nigeria",
      deductionStatus: "successful",
    },
    {
      ref: "BNK-1001-005",
      type: "Airtime Purchase",
      amount: 8_000,
      date: "2026-11-28T09:05:00+01:00",
      narration: "MTN airtime top-up",
      channel: "Mobile Banking",
      debit: "Main Balance · 2014488720",
      credit: "MTN Nigeria",
      deductionStatus: "successful",
    },
    {
      ref: "BNK-1001-006",
      type: "Transfer",
      amount: 30_000,
      date: "2026-12-03T14:10:00+01:00",
      narration: "Transfer to Kemi Musa",
      channel: "Mobile Banking",
      debit: "Main Balance · 2014488720",
      credit: "Main Balance · 2018834410",
      deductionStatus: "successful",
    },
    {
      ref: "BNK-1001-007",
      type: "Card Purchase",
      amount: 15_000,
      date: "2026-12-08T20:15:00+01:00",
      narration: "Chicken Republic — Victoria Island",
      channel: "POS",
      debit: "Main Balance · 2014488720",
      credit: "Chicken Republic",
      deductionStatus: "failed",
      failureReason: "Insufficient Main Balance for 10% savings deduction",
    },
  ];
  adaezeOrigin.forEach((origin, index) => {
    addBank({
      reference: origin.ref,
      customerId: "cus_1001",
      type: origin.type,
      direction: "debit",
      amount: origin.amount,
      status: "successful",
      date: origin.date,
      narration: origin.narration,
      debitAccount: origin.debit,
      creditAccount: origin.credit,
      channel: origin.channel,
    });
    const deduction = Math.round(origin.amount * 0.1 * 100) / 100;
    addSavingsTx({
      reference: `SD-1001-${String(index + 1).padStart(2, "0")}`,
      customerId: "cus_1001",
      subscriptionId: "sub_sns_1001_1",
      savingsProduct: "spend-save",
      type:
        origin.deductionStatus === "successful"
          ? "Savings Deduction"
          : "Failed Savings Deduction",
      direction: "credit",
      amount: deduction,
      status: origin.deductionStatus,
      date: origin.date,
      narration:
        origin.deductionStatus === "successful"
          ? `10% Spend & Save deduction on ${origin.ref}`
          : `Failed 10% Spend & Save deduction on ${origin.ref}`,
      sourceAccount: "Main Balance · 2014488720",
      destinationAccount: "Spend & Save Wallet · SSV-1001-01",
      channel: origin.channel,
      failureReason: origin.failureReason,
      originalTransactionRef: origin.ref,
      originalTransactionAmount: origin.amount,
      savingsMethod: "percentage",
      savingsPercentage: 10,
      savingsDeductionAmount: deduction,
    });
  });
  addBank({
    reference: "BNK-1001-009",
    customerId: "cus_1001",
    type: "Transfer",
    direction: "debit",
    amount: 150_000,
    status: "successful",
    date: "2026-12-05T11:30:00+01:00",
    narration: "Transfer to Musa Bello",
    debitAccount: "Main Balance · 2014488720",
    creditAccount: "Main Balance · 2019981234",
    channel: "Mobile Banking",
  });
  addBank({
    reference: "BNK-1001-010",
    customerId: "cus_1001",
    type: "Airtime Purchase",
    direction: "debit",
    amount: 2_000,
    status: "successful",
    date: "2026-12-06T10:12:00+01:00",
    narration: "Airtel airtime top-up",
    debitAccount: "Main Balance · 2014488720",
    creditAccount: "Airtel Nigeria",
    channel: "Mobile Banking",
  });
  addBank({
    reference: "BNK-1001-011",
    customerId: "cus_1001",
    type: "Data Purchase",
    direction: "debit",
    amount: 5_000,
    status: "successful",
    date: "2026-12-07T13:44:00+01:00",
    narration: "Glo 10GB data bundle",
    debitAccount: "Main Balance · 2014488720",
    creditAccount: "Globacom",
    channel: "Mobile Banking",
  });
  addBank({
    reference: "BNK-1001-012",
    customerId: "cus_1001",
    type: "Bill Payment",
    direction: "debit",
    amount: 12_500,
    status: "successful",
    date: "2026-12-10T17:22:00+01:00",
    narration: "Ikeja Electric prepaid token",
    debitAccount: "Main Balance · 2014488720",
    creditAccount: "Ikeja Electric",
    channel: "Mobile Banking",
  });
  addBank({
    reference: "BNK-1001-013",
    customerId: "cus_1001",
    type: "Transfer",
    direction: "debit",
    amount: 50_000,
    status: "failed",
    date: "2026-12-11T09:02:00+01:00",
    narration: "Transfer to Chiamaka Adeyemi",
    debitAccount: "Main Balance · 2014488720",
    creditAccount: "Main Balance · 2013378921",
    channel: "Mobile Banking",
    failureReason: "Insufficient funds",
  });

  world.subscriptions.push(
    targetSub({
      id: "sub_tgt_1001_1",
      accountId: "TSA-1001-01",
      customerId: "cus_1001",
      productId: "target-plus",
      productName: "Target Savings Plus",
      targetName: "Rent for 2027",
      targetCategory: "Rent",
      targetAmount: 2_000_000,
      amountSaved: 1_250_000,
      frequency: "monthly",
      suggestedContribution: 166_700,
      startDate: "2026-07-01",
      maturityDate: "2027-06-30",
      autoContribution: true,
      status: "active",
      openedAt: "2026-07-01T09:00:00+01:00",
      fundingSource: "Main Balance · 2014488720",
    }),
    targetSub({
      id: "sub_tgt_1001_2",
      accountId: "TSA-1001-02",
      customerId: "cus_1001",
      productId: "target-basic",
      productName: "Target Savings Basic",
      targetName: "School fees",
      targetCategory: "Education",
      targetAmount: 600_000,
      amountSaved: 600_000,
      frequency: "monthly",
      suggestedContribution: 50_000,
      startDate: "2026-01-15",
      maturityDate: "2027-01-14",
      autoContribution: true,
      status: "active",
      openedAt: "2026-01-15T09:00:00+01:00",
      fundingSource: "Main Balance · 2014488720",
    }),
    safeboxSub({
      id: "sub_sbx_1001_1",
      accountId: "SBX-1001-01",
      customerId: "cus_1001",
      productId: "safebox-standard",
      productName: "PayRep Safebox",
      fixedAmount: 50_000,
      frequency: "weekly",
      autoDepositTime: "08:00",
      totalSaved: 400_000,
      currentBalance: 402_400,
      nextDepositDate: "2026-12-18",
      status: "enabled",
      openedAt: "2026-10-20T08:00:00+01:00",
      fundingSource: "Main Balance · 2014488720",
    }),
    spendSaveSub({
      id: "sub_sns_1001_1",
      accountId: "SSV-1001-01",
      customerId: "cus_1001",
      productId: "spend-save-flex",
      productName: "PayRep Spend & Save",
      method: "percentage",
      percentage: 10,
      totalSaved: 17_550,
      successfulDeductions: 6,
      failedDeductions: 1,
      status: "active",
      activatedAt: "2026-10-21T08:30:00+01:00",
      fundingSource: "Main Balance · 2014488720",
      destinationWallet: "Spend & Save Wallet · SSV-1001-01",
    }),
  );

  // Target 1 funding + schedule
  addSavingsTx({
    reference: "TSF-1001-001",
    customerId: "cus_1001",
    subscriptionId: "sub_tgt_1001_1",
    savingsProduct: "target",
    type: "Manual Funding",
    direction: "credit",
    amount: 625_000,
    status: "successful",
    date: "2026-07-01T09:02:00+01:00",
    narration: "Opening contribution to Rent for 2027",
    sourceAccount: "Main Balance · 2014488720",
    destinationAccount: "TSA-1001-01",
    channel: "Mobile Banking",
  });
  const t1Months = [
    "2026-08-01",
    "2026-09-01",
    "2026-10-01",
    "2026-11-01",
    "2026-12-01",
  ];
  t1Months.forEach((date, index) => {
    addSavingsTx({
      reference: `TSA-1001-01-${String(index + 2).padStart(2, "0")}`,
      customerId: "cus_1001",
      subscriptionId: "sub_tgt_1001_1",
      savingsProduct: "target",
      type: "Automatic Contribution",
      direction: "credit",
      amount: 125_000,
      status: "successful",
      date: `${date}T07:30:00+01:00`,
      narration: `Automatic monthly contribution to Rent for 2027`,
      sourceAccount: "Main Balance · 2014488720",
      destinationAccount: "TSA-1001-01",
      channel: "Standing Order",
    });
    world.schedules.push({
      id: `sch_t1_${index + 1}`,
      customerId: "cus_1001",
      subscriptionId: "sub_tgt_1001_1",
      dueDate: date,
      dueTime: "07:30",
      expectedAmount: 125_000,
      actualAmount: 125_000,
      status: "paid",
      transactionRef: `TSA-1001-01-${String(index + 2).padStart(2, "0")}`,
    });
  });
  ["2027-01-01", "2027-02-01", "2027-03-01", "2027-04-01"].forEach(
    (dueDate, index) => {
      world.schedules.push({
        id: `sch_t1_sched_${index + 1}`,
        customerId: "cus_1001",
        subscriptionId: "sub_tgt_1001_1",
        dueDate,
        dueTime: "07:30",
        expectedAmount: 125_000,
        status: "scheduled",
      });
    },
  );
  addInterest("cus_1001", "sub_tgt_1001_1", "target", [
    {
      period: "Jul 2026",
      accrualDate: "2026-07-31T23:59:00+01:00",
      accrued: 8_500,
      postedDate: "2026-08-01T00:05:00+01:00",
      posted: 8_500,
      rate: 12,
    },
    {
      period: "Aug 2026",
      accrualDate: "2026-08-31T23:59:00+01:00",
      accrued: 10_200,
      postedDate: "2026-09-01T00:05:00+01:00",
      posted: 10_200,
      rate: 12,
    },
    {
      period: "Sep 2026",
      accrualDate: "2026-09-30T23:59:00+01:00",
      accrued: 11_600,
      postedDate: "2026-10-01T00:05:00+01:00",
      posted: 11_600,
      rate: 12,
    },
    {
      period: "Oct 2026",
      accrualDate: "2026-10-31T23:59:00+01:00",
      accrued: 12_100,
      rate: 12,
    },
    {
      period: "Nov 2026",
      accrualDate: "2026-11-30T23:59:00+01:00",
      accrued: 12_500,
      rate: 12,
    },
  ]);

  // Target 2 funding
  addSavingsTx({
    reference: "TSF-1001-002",
    customerId: "cus_1001",
    subscriptionId: "sub_tgt_1001_2",
    savingsProduct: "target",
    type: "Manual Funding",
    direction: "credit",
    amount: 100_000,
    status: "successful",
    date: "2026-01-15T09:05:00+01:00",
    narration: "Opening contribution to School fees",
    sourceAccount: "Main Balance · 2014488720",
    destinationAccount: "TSA-1001-02",
    channel: "Branch",
  });
  ["2026-03-02", "2026-04-02", "2026-05-02", "2026-06-02", "2026-07-02", "2026-08-02", "2026-09-02", "2026-10-02", "2026-11-02", "2026-12-02"].forEach(
    (date, index) => {
      addSavingsTx({
        reference: `TSF-1001-02-${String(index + 2).padStart(2, "0")}`,
        customerId: "cus_1001",
        subscriptionId: "sub_tgt_1001_2",
        savingsProduct: "target",
        type: "Automatic Contribution",
        direction: "credit",
        amount: 50_000,
        status: "successful",
        date: `${date}T07:30:00+01:00`,
        narration: "Automatic monthly contribution to School fees",
        sourceAccount: "Main Balance · 2014488720",
        destinationAccount: "TSA-1001-02",
        channel: "Standing Order",
      });
      world.schedules.push({
        id: `sch_t2_${index + 1}`,
        customerId: "cus_1001",
        subscriptionId: "sub_tgt_1001_2",
        dueDate: date,
        dueTime: "07:30",
        expectedAmount: 50_000,
        actualAmount: 50_000,
        status: "paid",
        transactionRef: `TSF-1001-02-${String(index + 2).padStart(2, "0")}`,
      });
    },
  );
  addInterest("cus_1001", "sub_tgt_1001_2", "target", [
    {
      period: "Q1 2026",
      accrualDate: "2026-03-31T23:59:00+01:00",
      accrued: 5_000,
      postedDate: "2026-04-01T00:05:00+01:00",
      posted: 5_000,
      rate: 8,
    },
    {
      period: "Q2 2026",
      accrualDate: "2026-06-30T23:59:00+01:00",
      accrued: 5_200,
      postedDate: "2026-07-01T00:05:00+01:00",
      posted: 5_200,
      rate: 8,
    },
    {
      period: "Q3 2026",
      accrualDate: "2026-09-30T23:59:00+01:00",
      accrued: 5_200,
      postedDate: "2026-10-01T00:05:00+01:00",
      posted: 5_200,
      rate: 8,
    },
    {
      period: "Oct 2026",
      accrualDate: "2026-10-31T23:59:00+01:00",
      accrued: 5_600,
      postedDate: "2026-11-01T00:05:00+01:00",
      posted: 5_600,
      rate: 8,
    },
    {
      period: "Nov 2026",
      accrualDate: "2026-11-30T23:59:00+01:00",
      accrued: 4_500,
      rate: 8,
    },
  ]);

  // Safebox deposits + schedule + interest
  const sbxDates = [
    "2026-10-23",
    "2026-10-30",
    "2026-11-06",
    "2026-11-13",
    "2026-11-20",
    "2026-11-27",
    "2026-12-04",
    "2026-12-11",
  ];
  sbxDates.forEach((date, index) => {
    addSavingsTx({
      reference: `SBX-1001-01-${String(index + 1).padStart(2, "0")}`,
      customerId: "cus_1001",
      subscriptionId: "sub_sbx_1001_1",
      savingsProduct: "safebox",
      type: "Deposit",
      direction: "credit",
      amount: 50_000,
      status: "successful",
      date: `${date}T08:00:00+01:00`,
      narration: "Weekly Safebox auto-deposit",
      sourceAccount: "Main Balance · 2014488720",
      destinationAccount: "SBX-1001-01",
      channel: "Standing Order",
    });
  });
  ["2026-11-27", "2026-12-04", "2026-12-11"].forEach((date, index) => {
    world.schedules.push({
      id: `sch_sbx1001_${index + 1}`,
      customerId: "cus_1001",
      subscriptionId: "sub_sbx_1001_1",
      dueDate: date,
      dueTime: "08:00",
      expectedAmount: 50_000,
      actualAmount: 50_000,
      status: "paid",
      transactionRef: `SBX-1001-01-${String(sbxDates.indexOf(date) + 1).padStart(2, "0")}`,
    });
  });
  ["2026-12-18", "2026-12-25", "2027-01-01"].forEach((date, index) => {
    world.schedules.push({
      id: `sch_sbx1001_next_${index + 1}`,
      customerId: "cus_1001",
      subscriptionId: "sub_sbx_1001_1",
      dueDate: date,
      dueTime: "08:00",
      expectedAmount: 50_000,
      status: "scheduled",
    });
  });
  addInterest("cus_1001", "sub_sbx_1001_1", "safebox", [
    {
      period: "Oct 2026",
      accrualDate: "2026-10-31T23:59:00+01:00",
      accrued: 800,
      postedDate: "2026-11-01T00:05:00+01:00",
      posted: 800,
      rate: 10,
    },
    {
      period: "Nov 2026",
      accrualDate: "2026-11-30T23:59:00+01:00",
      accrued: 800,
      postedDate: "2026-12-01T00:05:00+01:00",
      posted: 800,
      rate: 10,
    },
    {
      period: "Dec 2026 (to date)",
      accrualDate: "2026-12-14T23:59:00+01:00",
      accrued: 800,
      postedDate: "2026-12-15T00:05:00+01:00",
      posted: 800,
      rate: 10,
    },
    {
      period: "Dec 2026 (partial)",
      accrualDate: "2026-12-15T09:00:00+01:00",
      accrued: 650,
      rate: 10,
    },
  ]);

  // -------------------------------------------------------------------------
  // cus_1002 — Musa Bello: Target Savings + paused Safebox + fixed Spend & Save
  // -------------------------------------------------------------------------
  const musaOrigin: Array<{
    ref: string;
    type: string;
    amount: number;
    date: string;
    narration: string;
    channel: string;
    credit: string;
    failed?: boolean;
  }> = [
    {
      ref: "BNK-1002-001",
      type: "Bill Payment",
      amount: 20_000,
      date: "2026-11-04T10:10:00+01:00",
      narration: "DSTV Compact subscription",
      channel: "Mobile Banking",
      credit: "MultiChoice Nigeria",
    },
    {
      ref: "BNK-1002-002",
      type: "Card Purchase",
      amount: 35_000,
      date: "2026-11-12T15:30:00+01:00",
      narration: "Shoprite Surulere",
      channel: "POS",
      credit: "Shoprite Nigeria",
    },
    {
      ref: "BNK-1002-003",
      type: "Data Purchase",
      amount: 10_000,
      date: "2026-11-19T09:25:00+01:00",
      narration: "Airtel 20GB data bundle",
      channel: "Mobile Banking",
      credit: "Airtel Nigeria",
    },
    {
      ref: "BNK-1002-004",
      type: "Transfer",
      amount: 25_000,
      date: "2026-11-26T11:45:00+01:00",
      narration: "Transfer to Samuel Balogun",
      channel: "Mobile Banking",
      credit: "Main Balance · 2015589120",
    },
    {
      ref: "BNK-1002-005",
      type: "Airtime Purchase",
      amount: 5_000,
      date: "2026-12-02T16:05:00+01:00",
      narration: "Glo airtime top-up",
      channel: "Mobile Banking",
      credit: "Globacom",
    },
    {
      ref: "BNK-1002-006",
      type: "Card Purchase",
      amount: 15_000,
      date: "2026-12-09T19:20:00+01:00",
      narration: "Domino's Pizza Surulere",
      channel: "POS",
      credit: "Domino's Pizza",
      failed: true,
    },
  ];
  musaOrigin.forEach((origin, index) => {
    addBank({
      reference: origin.ref,
      customerId: "cus_1002",
      type: origin.type,
      direction: "debit",
      amount: origin.amount,
      status: "successful",
      date: origin.date,
      narration: origin.narration,
      debitAccount: "Main Balance · 2019981234",
      creditAccount: origin.credit,
      channel: origin.channel,
    });
    addSavingsTx({
      reference: `SD-1002-${String(index + 1).padStart(2, "0")}`,
      customerId: "cus_1002",
      subscriptionId: "sub_sns_1002_1",
      savingsProduct: "spend-save",
      type: origin.failed
        ? "Failed Savings Deduction"
        : "Savings Deduction",
      direction: "credit",
      amount: 1_000,
      status: origin.failed ? "failed" : "successful",
      date: origin.date,
      narration: origin.failed
        ? `Failed ₦1,000 fixed deduction on ${origin.ref}`
        : `₦1,000 fixed deduction on ${origin.ref}`,
      sourceAccount: "Main Balance · 2019981234",
      destinationAccount: "Spend & Save Wallet · SSV-1002-01",
      channel: origin.channel,
      failureReason: origin.failed
        ? "Insufficient Main Balance for fixed savings deduction"
        : undefined,
      originalTransactionRef: origin.ref,
      originalTransactionAmount: origin.amount,
      savingsMethod: "fixed",
      savingsFixedAmount: 1_000,
      savingsDeductionAmount: 1_000,
    });
  });
  addBank({
    reference: "BNK-1002-007",
    customerId: "cus_1002",
    type: "Deposit",
    direction: "credit",
    amount: 250_000,
    status: "successful",
    date: "2026-12-01T08:05:00+01:00",
    narration: "Salary credit — Zenith Logistics",
    debitAccount: "Zenith Logistics Payroll",
    creditAccount: "Main Balance · 2019981234",
    channel: "API / BAAS",
  });

  world.subscriptions.push(
    targetSub({
      id: "sub_tgt_1002_1",
      accountId: "TSA-1002-01",
      customerId: "cus_1002",
      productId: "target-basic",
      productName: "Target Savings Basic",
      targetName: "Emergency fund",
      targetCategory: "Emergency",
      targetAmount: 300_000,
      amountSaved: 145_000,
      frequency: "monthly",
      suggestedContribution: 25_000,
      startDate: "2026-05-01",
      maturityDate: "2027-04-30",
      autoContribution: true,
      status: "active",
      openedAt: "2026-05-01T09:00:00+01:00",
      fundingSource: "Main Balance · 2019981234",
    }),
    safeboxSub({
      id: "sub_sbx_1002_1",
      accountId: "SBX-1002-01",
      customerId: "cus_1002",
      productId: "safebox-standard",
      productName: "PayRep Safebox",
      fixedAmount: 20_000,
      frequency: "monthly",
      autoDepositTime: "09:30",
      totalSaved: 120_000,
      currentBalance: 121_150,
      status: "paused",
      openedAt: "2026-06-15T09:30:00+01:00",
      fundingSource: "Main Balance · 2019981234",
    }),
    spendSaveSub({
      id: "sub_sns_1002_1",
      accountId: "SSV-1002-01",
      customerId: "cus_1002",
      productId: "spend-save-flex",
      productName: "PayRep Spend & Save",
      method: "fixed",
      fixedAmount: 1_000,
      totalSaved: 5_000,
      successfulDeductions: 5,
      failedDeductions: 1,
      status: "active",
      activatedAt: "2026-10-28T09:00:00+01:00",
      fundingSource: "Main Balance · 2019981234",
      destinationWallet: "Spend & Save Wallet · SSV-1002-01",
    }),
  );
  addSavingsTx({
    reference: "TSF-1002-001",
    customerId: "cus_1002",
    subscriptionId: "sub_tgt_1002_1",
    savingsProduct: "target",
    type: "Manual Funding",
    direction: "credit",
    amount: 45_000,
    status: "successful",
    date: "2026-05-01T09:10:00+01:00",
    narration: "Opening contribution to Emergency fund",
    sourceAccount: "Main Balance · 2019981234",
    destinationAccount: "TSA-1002-01",
    channel: "Mobile Banking",
  });
  ["2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01"].forEach(
    (date, index) => {
      addSavingsTx({
        reference: `TSF-1002-0${index + 2}`,
        customerId: "cus_1002",
        subscriptionId: "sub_tgt_1002_1",
        savingsProduct: "target",
        type: "Automatic Contribution",
        direction: "credit",
        amount: 25_000,
        status: "successful",
        date: `${date}T07:30:00+01:00`,
        narration: "Automatic monthly contribution to Emergency fund",
        sourceAccount: "Main Balance · 2019981234",
        destinationAccount: "TSA-1002-01",
        channel: "Standing Order",
      });
      world.schedules.push({
        id: `sch_t1002_${index + 1}`,
        customerId: "cus_1002",
        subscriptionId: "sub_tgt_1002_1",
        dueDate: date,
        dueTime: "07:30",
        expectedAmount: 25_000,
        actualAmount: 25_000,
        status: "paid",
        transactionRef: `TSF-1002-0${index + 2}`,
      });
    },
  );
  ["2026-12-01", "2027-01-01"].forEach((dueDate, index) => {
    world.schedules.push({
      id: `sch_t1002_sched_${index + 1}`,
      customerId: "cus_1002",
      subscriptionId: "sub_tgt_1002_1",
      dueDate,
      dueTime: "07:30",
      expectedAmount: 25_000,
      status: "scheduled",
    });
  });
  addInterest("cus_1002", "sub_tgt_1002_1", "target", [
    {
      period: "Jul 2026",
      accrualDate: "2026-07-31T23:59:00+01:00",
      accrued: 1_200,
      postedDate: "2026-08-01T00:05:00+01:00",
      posted: 1_200,
      rate: 8,
    },
    {
      period: "Oct 2026",
      accrualDate: "2026-10-31T23:59:00+01:00",
      accrued: 1_400,
      postedDate: "2026-11-01T00:05:00+01:00",
      posted: 1_400,
      rate: 8,
    },
    {
      period: "Nov 2026",
      accrualDate: "2026-11-30T23:59:00+01:00",
      accrued: 900,
      rate: 8,
    },
  ]);
  ["2026-06-15", "2026-07-15", "2026-08-15", "2026-09-15", "2026-10-15", "2026-11-15"].forEach(
    (date, index) => {
      addSavingsTx({
        reference: `SBX-1002-01-${String(index + 1).padStart(2, "0")}`,
        customerId: "cus_1002",
        subscriptionId: "sub_sbx_1002_1",
        savingsProduct: "safebox",
        type: "Deposit",
        direction: "credit",
        amount: 20_000,
        status: "successful",
        date: `${date}T09:30:00+01:00`,
        narration: "Monthly Safebox auto-deposit",
        sourceAccount: "Main Balance · 2019981234",
        destinationAccount: "SBX-1002-01",
        channel: "Standing Order",
      });
    },
  );
  ["2026-09-15", "2026-10-15", "2026-11-15"].forEach((date, index) => {
    world.schedules.push({
      id: `sch_sbx1002_${index + 1}`,
      customerId: "cus_1002",
      subscriptionId: "sub_sbx_1002_1",
      dueDate: date,
      dueTime: "09:30",
      expectedAmount: 20_000,
      actualAmount: 20_000,
      status: "paid",
      transactionRef: `SBX-1002-01-0${index + 4}`,
    });
  });
  addInterest("cus_1002", "sub_sbx_1002_1", "safebox", [
    {
      period: "Sep 2026",
      accrualDate: "2026-09-30T23:59:00+01:00",
      accrued: 350,
      postedDate: "2026-10-01T00:05:00+01:00",
      posted: 350,
      rate: 10,
    },
    {
      period: "Oct 2026",
      accrualDate: "2026-10-31T23:59:00+01:00",
      accrued: 400,
      postedDate: "2026-11-01T00:05:00+01:00",
      posted: 400,
      rate: 10,
    },
    {
      period: "Nov 2026",
      accrualDate: "2026-11-30T23:59:00+01:00",
      accrued: 400,
      postedDate: "2026-12-01T00:05:00+01:00",
      posted: 400,
      rate: 10,
    },
    {
      period: "Dec 2026 (partial)",
      accrualDate: "2026-12-15T09:00:00+01:00",
      accrued: 300,
      rate: 10,
    },
  ]);

  // -------------------------------------------------------------------------
  // cus_1003 — Chiamaka Adeyemi: Safebox only (business)
  // -------------------------------------------------------------------------
  addBank({
    reference: "BNK-1003-001",
    customerId: "cus_1003",
    type: "Deposit",
    direction: "credit",
    amount: 500_000,
    status: "successful",
    date: "2026-12-01T08:10:00+01:00",
    narration: "Customer inflow — Adeyemi Foods Ltd",
    debitAccount: "Adeyemi Foods Ltd",
    creditAccount: "Main Balance · 2013378921",
    channel: "API / BAAS",
  });
  addBank({
    reference: "BNK-1003-002",
    customerId: "cus_1003",
    type: "Transfer",
    direction: "debit",
    amount: 200_000,
    status: "successful",
    date: "2026-12-04T12:15:00+01:00",
    narration: "Supplier payment — Golden Flour Mills",
    debitAccount: "Main Balance · 2013378921",
    creditAccount: "Golden Flour Mills",
    channel: "Physical Bank",
  });
  addBank({
    reference: "BNK-1003-003",
    customerId: "cus_1003",
    type: "Bill Payment",
    direction: "debit",
    amount: 25_000,
    status: "successful",
    date: "2026-12-08T09:45:00+01:00",
    narration: "Business electricity bill",
    debitAccount: "Main Balance · 2013378921",
    creditAccount: "Eko Electricity Distribution",
    channel: "Mobile Banking",
  });
  world.subscriptions.push(
    safeboxSub({
      id: "sub_sbx_1003_1",
      accountId: "SBX-1003-01",
      customerId: "cus_1003",
      productId: "safebox-standard",
      productName: "PayRep Safebox",
      fixedAmount: 100_000,
      frequency: "monthly",
      autoDepositTime: "07:00",
      totalSaved: 600_000,
      currentBalance: 602_800,
      nextDepositDate: "2027-01-01",
      status: "enabled",
      openedAt: "2026-07-01T07:00:00+01:00",
      fundingSource: "Main Balance · 2013378921",
    }),
  );
  ["2026-07-01", "2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01", "2026-12-01"].forEach(
    (date, index) => {
      addSavingsTx({
        reference: `SBX-1003-01-${String(index + 1).padStart(2, "0")}`,
        customerId: "cus_1003",
        subscriptionId: "sub_sbx_1003_1",
        savingsProduct: "safebox",
        type: "Deposit",
        direction: "credit",
        amount: 100_000,
        status: "successful",
        date: `${date}T07:00:00+01:00`,
        narration: "Monthly Safebox auto-deposit",
        sourceAccount: "Main Balance · 2013378921",
        destinationAccount: "SBX-1003-01",
        channel: "Standing Order",
      });
      world.schedules.push({
        id: `sch_sbx1003_${index + 1}`,
        customerId: "cus_1003",
        subscriptionId: "sub_sbx_1003_1",
        dueDate: date,
        dueTime: "07:00",
        expectedAmount: 100_000,
        actualAmount: 100_000,
        status: "paid",
        transactionRef: `SBX-1003-01-${String(index + 1).padStart(2, "0")}`,
      });
    },
  );
  ["2027-01-01", "2027-02-01"].forEach((dueDate, index) => {
    world.schedules.push({
      id: `sch_sbx1003_next_${index + 1}`,
      customerId: "cus_1003",
      subscriptionId: "sub_sbx_1003_1",
      dueDate,
      dueTime: "07:00",
      expectedAmount: 100_000,
      status: "scheduled",
    });
  });
  addInterest("cus_1003", "sub_sbx_1003_1", "safebox", [
    {
      period: "Aug 2026",
      accrualDate: "2026-08-31T23:59:00+01:00",
      accrued: 800,
      postedDate: "2026-09-01T00:05:00+01:00",
      posted: 800,
      rate: 10,
    },
    {
      period: "Oct 2026",
      accrualDate: "2026-10-31T23:59:00+01:00",
      accrued: 1_000,
      postedDate: "2026-11-01T00:05:00+01:00",
      posted: 1_000,
      rate: 10,
    },
    {
      period: "Dec 2026 (to date)",
      accrualDate: "2026-12-14T23:59:00+01:00",
      accrued: 1_000,
      postedDate: "2026-12-15T00:05:00+01:00",
      posted: 1_000,
      rate: 10,
    },
    {
      period: "Dec 2026 (partial)",
      accrualDate: "2026-12-15T09:00:00+01:00",
      accrued: 1_200,
      rate: 10,
    },
  ]);

  // -------------------------------------------------------------------------
  // cus_1004 — Tunde Ibrahim: no savings, normal banking only
  // -------------------------------------------------------------------------
  addBank({
    reference: "BNK-1004-001",
    customerId: "cus_1004",
    type: "Deposit",
    direction: "credit",
    amount: 180_000,
    status: "successful",
    date: "2026-12-01T08:00:00+01:00",
    narration: "Salary credit — Brightline Services",
    debitAccount: "Brightline Services Payroll",
    creditAccount: "Main Balance · 2016629013",
    channel: "API / BAAS",
  });
  addBank({
    reference: "BNK-1004-002",
    customerId: "cus_1004",
    type: "Transfer",
    direction: "debit",
    amount: 40_000,
    status: "successful",
    date: "2026-12-03T10:20:00+01:00",
    narration: "Transfer to Blessing Ali",
    debitAccount: "Main Balance · 2016629013",
    creditAccount: "Main Balance · 2019983654",
    channel: "Mobile Banking",
  });
  addBank({
    reference: "BNK-1004-003",
    customerId: "cus_1004",
    type: "Airtime Purchase",
    direction: "debit",
    amount: 1_000,
    status: "successful",
    date: "2026-12-06T17:40:00+01:00",
    narration: "MTN airtime top-up",
    debitAccount: "Main Balance · 2016629013",
    creditAccount: "MTN Nigeria",
    channel: "Mobile Banking",
  });
  addBank({
    reference: "BNK-1004-004",
    customerId: "cus_1004",
    type: "Bill Payment",
    direction: "debit",
    amount: 12_000,
    status: "failed",
    date: "2026-12-09T08:35:00+01:00",
    narration: "IBEDC prepaid token",
    debitAccount: "Main Balance · 2016629013",
    creditAccount: "Ibadan Electricity Distribution",
    channel: "Mobile Banking",
    failureReason: "Biller temporarily unavailable",
  });

  // -------------------------------------------------------------------------
  // cus_1005 — Ngozi Eze: Target with withdrawal + penalty, Spend & Save with
  // failed deduction
  // -------------------------------------------------------------------------
  const ngoziOrigin: Array<{
    ref: string;
    type: string;
    amount: number;
    date: string;
    narration: string;
    channel: string;
    credit: string;
    failed?: boolean;
  }> = [
    {
      ref: "BNK-1005-001",
      type: "Card Purchase",
      amount: 20_000,
      date: "2026-11-06T11:00:00+01:00",
      narration: "Spar Lekki Phase 1",
      channel: "POS",
      credit: "Spar Nigeria",
    },
    {
      ref: "BNK-1005-002",
      type: "Transfer",
      amount: 20_000,
      date: "2026-11-14T09:30:00+01:00",
      narration: "Transfer to John Okonkwo",
      channel: "Mobile Banking",
      credit: "Main Balance · 2012247819",
    },
    {
      ref: "BNK-1005-003",
      type: "Bill Payment",
      amount: 20_000,
      date: "2026-11-24T16:15:00+01:00",
      narration: "Spectranet monthly subscription",
      channel: "Mobile Banking",
      credit: "Spectranet",
    },
    {
      ref: "BNK-1005-004",
      type: "Card Purchase",
      amount: 18_000,
      date: "2026-12-06T14:20:00+01:00",
      narration: "Ebeano Supermarket Lekki",
      channel: "POS",
      credit: "Ebeano Supermarket",
      failed: true,
    },
  ];
  ngoziOrigin.forEach((origin, index) => {
    addBank({
      reference: origin.ref,
      customerId: "cus_1005",
      type: origin.type,
      direction: "debit",
      amount: origin.amount,
      status: "successful",
      date: origin.date,
      narration: origin.narration,
      debitAccount: "Main Balance · 2017743201",
      creditAccount: origin.credit,
      channel: origin.channel,
    });
    const deduction = Math.round(origin.amount * 0.15 * 100) / 100;
    addSavingsTx({
      reference: `SD-1005-${String(index + 1).padStart(2, "0")}`,
      customerId: "cus_1005",
      subscriptionId: "sub_sns_1005_1",
      savingsProduct: "spend-save",
      type: origin.failed
        ? "Failed Savings Deduction"
        : "Savings Deduction",
      direction: "credit",
      amount: deduction,
      status: origin.failed ? "failed" : "successful",
      date: origin.date,
      narration: origin.failed
        ? `Failed 15% Spend & Save deduction on ${origin.ref}`
        : `15% Spend & Save deduction on ${origin.ref}`,
      sourceAccount: "Main Balance · 2017743201",
      destinationAccount: "Spend & Save Wallet · SSV-1005-01",
      channel: origin.channel,
      failureReason: origin.failed
        ? "Insufficient Main Balance for 15% savings deduction"
        : undefined,
      originalTransactionRef: origin.ref,
      originalTransactionAmount: origin.amount,
      savingsMethod: "percentage",
      savingsPercentage: 15,
      savingsDeductionAmount: deduction,
    });
  });
  addBank({
    reference: "BNK-1005-005",
    customerId: "cus_1005",
    type: "Deposit",
    direction: "credit",
    amount: 600_000,
    status: "successful",
    date: "2026-12-02T09:10:00+01:00",
    narration: "Invoice payment — Eze Interiors",
    debitAccount: "Eze Interiors Client Account",
    creditAccount: "Main Balance · 2017743201",
    channel: "API / BAAS",
  });
  addBank({
    reference: "BNK-1005-006",
    customerId: "cus_1005",
    type: "Transfer",
    direction: "debit",
    amount: 125_000,
    status: "successful",
    date: "2026-12-07T15:40:00+01:00",
    narration: "Transfer to Adaeze Okafor",
    debitAccount: "Main Balance · 2017743201",
    creditAccount: "Main Balance · 2014488720",
    channel: "Mobile Banking",
  });

  world.subscriptions.push(
    targetSub({
      id: "sub_tgt_1005_1",
      accountId: "TSA-1005-01",
      customerId: "cus_1005",
      productId: "target-plus",
      productName: "Target Savings Plus",
      targetName: "Business expansion",
      targetCategory: "Business",
      targetAmount: 1_500_000,
      amountSaved: 450_000,
      frequency: "monthly",
      suggestedContribution: 125_000,
      startDate: "2026-09-01",
      maturityDate: "2027-08-31",
      autoContribution: true,
      status: "active",
      openedAt: "2026-09-01T09:00:00+01:00",
      fundingSource: "Main Balance · 2017743201",
    }),
    spendSaveSub({
      id: "sub_sns_1005_1",
      accountId: "SSV-1005-01",
      customerId: "cus_1005",
      productId: "spend-save-flex",
      productName: "PayRep Spend & Save",
      method: "percentage",
      percentage: 15,
      totalSaved: 9_000,
      successfulDeductions: 3,
      failedDeductions: 1,
      status: "active",
      activatedAt: "2026-10-28T10:00:00+01:00",
      fundingSource: "Main Balance · 2017743201",
      destinationWallet: "Spend & Save Wallet · SSV-1005-01",
    }),
  );
  addSavingsTx({
    reference: "TSF-1005-001",
    customerId: "cus_1005",
    subscriptionId: "sub_tgt_1005_1",
    savingsProduct: "target",
    type: "Manual Funding",
    direction: "credit",
    amount: 400_000,
    status: "successful",
    date: "2026-09-01T09:05:00+01:00",
    narration: "Opening contribution to Business expansion",
    sourceAccount: "Main Balance · 2017743201",
    destinationAccount: "TSA-1005-01",
    channel: "Mobile Banking",
  });
  ["2026-10-01", "2026-11-01", "2026-12-01"].forEach((date, index) => {
    addSavingsTx({
      reference: `TSF-1005-0${index + 2}`,
      customerId: "cus_1005",
      subscriptionId: "sub_tgt_1005_1",
      savingsProduct: "target",
      type: "Automatic Contribution",
      direction: "credit",
      amount: 50_000,
      status: "successful",
      date: `${date}T08:00:00+01:00`,
      narration: "Automatic monthly contribution to Business expansion",
      sourceAccount: "Main Balance · 2017743201",
      destinationAccount: "TSA-1005-01",
      channel: "Standing Order",
    });
  });
  addSavingsTx({
    reference: "TSW-1005-001",
    customerId: "cus_1005",
    subscriptionId: "sub_tgt_1005_1",
    savingsProduct: "target",
    type: "Withdrawal",
    direction: "debit",
    amount: 100_000,
    status: "successful",
    date: "2026-11-20T10:15:00+01:00",
    narration: "Partial early withdrawal from Business expansion",
    sourceAccount: "TSA-1005-01",
    destinationAccount: "Main Balance · 2017743201",
    channel: "Mobile Banking",
  });
  addSavingsTx({
    reference: "TSP-1005-001",
    customerId: "cus_1005",
    subscriptionId: "sub_tgt_1005_1",
    savingsProduct: "target",
    type: "Penalty",
    direction: "debit",
    amount: 1_000,
    status: "successful",
    date: "2026-11-20T10:15:00+01:00",
    narration: "Early withdrawal fee — 1% of ₦100,000 withdrawn",
    sourceAccount: "TSA-1005-01",
    destinationAccount: "CBA Fee Income",
    channel: "System",
  });
  ["2026-10-01", "2026-11-01", "2026-12-01"].forEach((date, index) => {
    world.schedules.push({
      id: `sch_t1005_${index + 1}`,
      customerId: "cus_1005",
      subscriptionId: "sub_tgt_1005_1",
      dueDate: date,
      dueTime: "08:00",
      expectedAmount: 50_000,
      actualAmount: 50_000,
      status: "paid",
      transactionRef: `TSF-1005-0${index + 2}`,
    });
  });
  world.schedules.push({
    id: "sch_t1005_next_1",
    customerId: "cus_1005",
    subscriptionId: "sub_tgt_1005_1",
    dueDate: "2027-01-01",
    dueTime: "08:00",
    expectedAmount: 50_000,
    status: "scheduled",
  });
  addInterest("cus_1005", "sub_tgt_1005_1", "target", [
    {
      period: "Oct 2026",
      accrualDate: "2026-10-31T23:59:00+01:00",
      accrued: 4_000,
      postedDate: "2026-11-01T00:05:00+01:00",
      posted: 4_000,
      rate: 12,
    },
    {
      period: "Nov 2026",
      accrualDate: "2026-11-30T23:59:00+01:00",
      accrued: 4_500,
      rate: 12,
    },
  ]);

  // -------------------------------------------------------------------------
  // cus_1006 — Samuel Balogun: disabled Safebox after early break
  // -------------------------------------------------------------------------
  ["2026-10-09", "2026-10-16", "2026-10-23", "2026-10-30", "2026-11-06", "2026-11-13", "2026-11-20"].forEach(
    (date, index) => {
      addSavingsTx({
        reference: `SBX-1006-01-${String(index + 1).padStart(2, "0")}`,
        customerId: "cus_1006",
        subscriptionId: "sub_sbx_1006_1",
        savingsProduct: "safebox",
        type: "Deposit",
        direction: "credit",
        amount: 10_000,
        status: "successful",
        date: `${date}T09:00:00+01:00`,
        narration: "Weekly Safebox auto-deposit",
        sourceAccount: "Main Balance · 2015589120",
        destinationAccount: "SBX-1006-01",
        channel: "Standing Order",
      });
    },
  );
  addSavingsTx({
    reference: "SBX-1006-01-08",
    customerId: "cus_1006",
    subscriptionId: "sub_sbx_1006_1",
    savingsProduct: "safebox",
    type: "Withdrawal",
    direction: "debit",
    amount: 70_300,
    status: "successful",
    date: "2026-11-28T14:20:00+01:00",
    narration: "Early break — full Safebox balance returned to Main Balance",
    sourceAccount: "SBX-1006-01",
    destinationAccount: "Main Balance · 2015589120",
    channel: "Mobile Banking",
  });
  addSavingsTx({
    reference: "SBF-1006-01",
    customerId: "cus_1006",
    subscriptionId: "sub_sbx_1006_1",
    savingsProduct: "safebox",
    type: "Breaking Fee",
    direction: "debit",
    amount: 703,
    status: "successful",
    date: "2026-11-28T14:20:00+01:00",
    narration: "Early breaking fee — 1% of ₦70,300 balance",
    sourceAccount: "Main Balance · 2015589120",
    destinationAccount: "CBA Fee Income",
    channel: "System",
  });
  ["2026-11-13", "2026-11-20"].forEach((date, index) => {
    world.schedules.push({
      id: `sch_sbx1006_${index + 1}`,
      customerId: "cus_1006",
      subscriptionId: "sub_sbx_1006_1",
      dueDate: date,
      dueTime: "09:00",
      expectedAmount: 10_000,
      actualAmount: 10_000,
      status: "paid",
      transactionRef: `SBX-1006-01-0${index + 6}`,
    });
  });
  addBank({
    reference: "BNK-1006-001",
    customerId: "cus_1006",
    type: "Deposit",
    direction: "credit",
    amount: 95_000,
    status: "successful",
    date: "2026-12-01T08:05:00+01:00",
    narration: "Salary credit — Northgate Schools",
    debitAccount: "Northgate Schools Payroll",
    creditAccount: "Main Balance · 2015589120",
    channel: "API / BAAS",
  });
  addBank({
    reference: "BNK-1006-002",
    customerId: "cus_1006",
    type: "Transfer",
    direction: "debit",
    amount: 20_000,
    status: "successful",
    date: "2026-12-05T12:00:00+01:00",
    narration: "Transfer to Tunde Ibrahim",
    debitAccount: "Main Balance · 2015589120",
    creditAccount: "Main Balance · 2016629013",
    channel: "Mobile Banking",
  });
  world.subscriptions.push(
    safeboxSub({
      id: "sub_sbx_1006_1",
      accountId: "SBX-1006-01",
      customerId: "cus_1006",
      productId: "safebox-standard",
      productName: "PayRep Safebox",
      fixedAmount: 10_000,
      frequency: "weekly",
      autoDepositTime: "09:00",
      totalSaved: 70_000,
      currentBalance: 0,
      status: "disabled",
      openedAt: "2026-10-09T09:00:00+01:00",
      fundingSource: "Main Balance · 2015589120",
    }),
  );
  addInterest("cus_1006", "sub_sbx_1006_1", "safebox", [
    {
      period: "Oct 2026",
      accrualDate: "2026-10-31T23:59:00+01:00",
      accrued: 300,
      postedDate: "2026-11-01T00:05:00+01:00",
      posted: 300,
      rate: 10,
    },
    {
      period: "Nov 2026",
      accrualDate: "2026-11-30T23:59:00+01:00",
      accrued: 150,
      forfeiture: 150,
      rate: 10,
      adjustmentNote: "Accrued interest forfeited on early break",
    },
  ]);
  world.activity.push({
    id: "act_seed_sbx1006",
    customerId: "cus_1006",
    subscriptionId: "sub_sbx_1006_1",
    productName: "PayRep Safebox",
    administrator: PROTOTYPE_ADMINISTRATOR,
    action: "Safebox disabled on customer early break",
    previousValue: "enabled",
    newValue: "disabled",
    at: "2026-11-28T14:20:00+01:00",
    outcome: "success",
    note: "Breaking fee ₦703 recorded separately.",
  });

  // -------------------------------------------------------------------------
  // cus_1007 — Kemi Musa: no savings
  // -------------------------------------------------------------------------
  addBank({
    reference: "BNK-1007-001",
    customerId: "cus_1007",
    type: "Deposit",
    direction: "credit",
    amount: 420_000,
    status: "successful",
    date: "2026-12-02T10:00:00+01:00",
    narration: "Wholesale settlement — Musa Ventures",
    debitAccount: "Musa Ventures Collections",
    creditAccount: "Main Balance · 2018834410",
    channel: "API / BAAS",
  });
  addBank({
    reference: "BNK-1007-002",
    customerId: "cus_1007",
    type: "Transfer",
    direction: "debit",
    amount: 80_000,
    status: "successful",
    date: "2026-12-06T11:30:00+01:00",
    narration: "Transfer to Adaeze Okafor",
    debitAccount: "Main Balance · 2018834410",
    creditAccount: "Main Balance · 2014488720",
    channel: "Mobile Banking",
  });

  // -------------------------------------------------------------------------
  // cus_1008 — Olamide Adebayo: enabled Safebox
  // -------------------------------------------------------------------------
  world.subscriptions.push(
    safeboxSub({
      id: "sub_sbx_1008_1",
      accountId: "SBX-1008-01",
      customerId: "cus_1008",
      productId: "safebox-standard",
      productName: "PayRep Safebox",
      fixedAmount: 50_000,
      frequency: "monthly",
      autoDepositTime: "06:30",
      totalSaved: 150_000,
      currentBalance: 150_750,
      nextDepositDate: "2027-01-05",
      status: "enabled",
      openedAt: "2026-10-05T06:30:00+01:00",
      fundingSource: "Main Balance · 2019930021",
    }),
  );
  ["2026-10-05", "2026-11-05", "2026-12-05"].forEach((date, index) => {
    addSavingsTx({
      reference: `SBX-1008-01-0${index + 1}`,
      customerId: "cus_1008",
      subscriptionId: "sub_sbx_1008_1",
      savingsProduct: "safebox",
      type: "Deposit",
      direction: "credit",
      amount: 50_000,
      status: "successful",
      date: `${date}T06:30:00+01:00`,
      narration: "Monthly Safebox auto-deposit",
      sourceAccount: "Main Balance · 2019930021",
      destinationAccount: "SBX-1008-01",
      channel: "Standing Order",
    });
    world.schedules.push({
      id: `sch_sbx1008_${index + 1}`,
      customerId: "cus_1008",
      subscriptionId: "sub_sbx_1008_1",
      dueDate: date,
      dueTime: "06:30",
      expectedAmount: 50_000,
      actualAmount: 50_000,
      status: "paid",
      transactionRef: `SBX-1008-01-0${index + 1}`,
    });
  });
  world.schedules.push({
    id: "sch_sbx1008_next",
    customerId: "cus_1008",
    subscriptionId: "sub_sbx_1008_1",
    dueDate: "2027-01-05",
    dueTime: "06:30",
    expectedAmount: 50_000,
    status: "scheduled",
  });
  addInterest("cus_1008", "sub_sbx_1008_1", "safebox", [
    {
      period: "Nov 2026",
      accrualDate: "2026-11-30T23:59:00+01:00",
      accrued: 750,
      postedDate: "2026-12-01T00:05:00+01:00",
      posted: 750,
      rate: 10,
    },
    {
      period: "Dec 2026 (partial)",
      accrualDate: "2026-12-15T09:00:00+01:00",
      accrued: 375,
      rate: 10,
    },
  ]);

  // -------------------------------------------------------------------------
  // cus_1009 — Rita Nwosu: Target Savings Basic
  // -------------------------------------------------------------------------
  world.subscriptions.push(
    targetSub({
      id: "sub_tgt_1009_1",
      accountId: "TSA-1009-01",
      customerId: "cus_1009",
      productId: "target-basic",
      productName: "Target Savings Basic",
      targetName: "New shop stock",
      targetCategory: "Business",
      targetAmount: 800_000,
      amountSaved: 320_000,
      frequency: "monthly",
      suggestedContribution: 66_700,
      startDate: "2026-06-01",
      maturityDate: "2027-05-31",
      autoContribution: true,
      status: "active",
      openedAt: "2026-06-01T09:00:00+01:00",
      fundingSource: "Main Balance · 2019903812",
    }),
  );
  addSavingsTx({
    reference: "TSF-1009-001",
    customerId: "cus_1009",
    subscriptionId: "sub_tgt_1009_1",
    savingsProduct: "target",
    type: "Manual Funding",
    direction: "credit",
    amount: 80_000,
    status: "successful",
    date: "2026-06-01T09:05:00+01:00",
    narration: "Opening contribution to New shop stock",
    sourceAccount: "Main Balance · 2019903812",
    destinationAccount: "TSA-1009-01",
    channel: "Mobile Banking",
  });
  ["2026-07-01", "2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01", "2026-12-01", "2026-12-08", "2026-12-12"].forEach(
    (date, index) => {
      addSavingsTx({
        reference: `TSF-1009-0${String(index + 2).padStart(2, "0")}`,
        customerId: "cus_1009",
        subscriptionId: "sub_tgt_1009_1",
        savingsProduct: "target",
        type: "Automatic Contribution",
        direction: "credit",
        amount: 30_000,
        status: "successful",
        date: `${date}T07:30:00+01:00`,
        narration: "Automatic monthly contribution to New shop stock",
        sourceAccount: "Main Balance · 2019903812",
        destinationAccount: "TSA-1009-01",
        channel: "Standing Order",
      });
      world.schedules.push({
        id: `sch_t1009_${index + 1}`,
        customerId: "cus_1009",
        subscriptionId: "sub_tgt_1009_1",
        dueDate: date,
        dueTime: "07:30",
        expectedAmount: 30_000,
        actualAmount: 30_000,
        status: "paid",
        transactionRef: `TSF-1009-0${String(index + 2).padStart(2, "0")}`,
      });
    },
  );
  world.schedules.push({
    id: "sch_t1009_next",
    customerId: "cus_1009",
    subscriptionId: "sub_tgt_1009_1",
    dueDate: "2027-01-01",
    dueTime: "07:30",
    expectedAmount: 30_000,
    status: "scheduled",
  });
  addInterest("cus_1009", "sub_tgt_1009_1", "target", [
    {
      period: "Sep 2026",
      accrualDate: "2026-09-30T23:59:00+01:00",
      accrued: 1_800,
      postedDate: "2026-10-01T00:05:00+01:00",
      posted: 1_800,
      rate: 8,
    },
    {
      period: "Oct 2026",
      accrualDate: "2026-10-31T23:59:00+01:00",
      accrued: 1_900,
      postedDate: "2026-11-01T00:05:00+01:00",
      posted: 1_900,
      rate: 8,
    },
    {
      period: "Nov 2026",
      accrualDate: "2026-11-30T23:59:00+01:00",
      accrued: 1_900,
      postedDate: "2026-12-01T00:05:00+01:00",
      posted: 1_900,
      rate: 8,
    },
    {
      period: "Dec 2026 (partial)",
      accrualDate: "2026-12-15T09:00:00+01:00",
      accrued: 1_800,
      rate: 8,
    },
  ]);
  addBank({
    reference: "BNK-1009-001",
    customerId: "cus_1009",
    type: "Deposit",
    direction: "credit",
    amount: 210_000,
    status: "successful",
    date: "2026-12-01T08:15:00+01:00",
    narration: "Salary credit — Halcyon Media",
    debitAccount: "Halcyon Media Payroll",
    creditAccount: "Main Balance · 2019903812",
    channel: "API / BAAS",
  });

  // -------------------------------------------------------------------------
  // cus_1010 — Fatima Lawal: no savings and no transactions
  // -------------------------------------------------------------------------

  // -------------------------------------------------------------------------
  // cus_1011 — John Okonkwo: fixed Spend & Save
  // -------------------------------------------------------------------------
  const johnOrigin = [
    {
      ref: "BNK-1011-001",
      type: "Card Purchase",
      amount: 12_000,
      date: "2026-11-18T10:00:00+01:00",
      narration: "Konga online purchase",
      channel: "Mobile Banking",
      credit: "Konga",
    },
    {
      ref: "BNK-1011-002",
      type: "Transfer",
      amount: 15_000,
      date: "2026-11-25T13:20:00+01:00",
      narration: "Transfer to Halima Sani",
      channel: "Mobile Banking",
      credit: "Main Balance · 2017750930",
    },
    {
      ref: "BNK-1011-003",
      type: "Bill Payment",
      amount: 6_000,
      date: "2026-12-03T09:10:00+01:00",
      narration: "Water board bill",
      channel: "Mobile Banking",
      credit: "Lagos Water Corporation",
    },
  ];
  johnOrigin.forEach((origin, index) => {
    addBank({
      reference: origin.ref,
      customerId: "cus_1011",
      type: origin.type,
      direction: "debit",
      amount: origin.amount,
      status: "successful",
      date: origin.date,
      narration: origin.narration,
      debitAccount: "Main Balance · 2012247819",
      creditAccount: origin.credit,
      channel: origin.channel,
    });
    addSavingsTx({
      reference: `SD-1011-0${index + 1}`,
      customerId: "cus_1011",
      subscriptionId: "sub_sns_1011_1",
      savingsProduct: "spend-save",
      type: "Savings Deduction",
      direction: "credit",
      amount: 2_000,
      status: "successful",
      date: origin.date,
      narration: `₦2,000 fixed deduction on ${origin.ref}`,
      sourceAccount: "Main Balance · 2012247819",
      destinationAccount: "Spend & Save Wallet · SSV-1011-01",
      channel: origin.channel,
      originalTransactionRef: origin.ref,
      originalTransactionAmount: origin.amount,
      savingsMethod: "fixed",
      savingsFixedAmount: 2_000,
      savingsDeductionAmount: 2_000,
    });
  });
  world.subscriptions.push(
    spendSaveSub({
      id: "sub_sns_1011_1",
      accountId: "SSV-1011-01",
      customerId: "cus_1011",
      productId: "spend-save-flex",
      productName: "PayRep Spend & Save",
      method: "fixed",
      fixedAmount: 2_000,
      totalSaved: 6_000,
      successfulDeductions: 3,
      failedDeductions: 0,
      status: "active",
      activatedAt: "2026-11-15T09:00:00+01:00",
      fundingSource: "Main Balance · 2012247819",
      destinationWallet: "Spend & Save Wallet · SSV-1011-01",
    }),
  );

  // -------------------------------------------------------------------------
  // cus_1012 — Halima Sani: enabled Safebox, weekly
  // -------------------------------------------------------------------------
  world.subscriptions.push(
    safeboxSub({
      id: "sub_sbx_1012_1",
      accountId: "SBX-1012-01",
      customerId: "cus_1012",
      productId: "safebox-standard",
      productName: "PayRep Safebox",
      fixedAmount: 25_000,
      frequency: "weekly",
      autoDepositTime: "08:15",
      totalSaved: 125_000,
      currentBalance: 125_625,
      nextDepositDate: "2026-12-20",
      status: "enabled",
      openedAt: "2026-11-15T08:15:00+01:00",
      fundingSource: "Main Balance · 2017750930",
    }),
  );
  ["2026-11-15", "2026-11-22", "2026-11-29", "2026-12-06", "2026-12-13"].forEach(
    (date, index) => {
      addSavingsTx({
        reference: `SBX-1012-01-0${index + 1}`,
        customerId: "cus_1012",
        subscriptionId: "sub_sbx_1012_1",
        savingsProduct: "safebox",
        type: "Deposit",
        direction: "credit",
        amount: 25_000,
        status: "successful",
        date: `${date}T08:15:00+01:00`,
        narration: "Weekly Safebox auto-deposit",
        sourceAccount: "Main Balance · 2017750930",
        destinationAccount: "SBX-1012-01",
        channel: "Standing Order",
      });
      world.schedules.push({
        id: `sch_sbx1012_${index + 1}`,
        customerId: "cus_1012",
        subscriptionId: "sub_sbx_1012_1",
        dueDate: date,
        dueTime: "08:15",
        expectedAmount: 25_000,
        actualAmount: 25_000,
        status: "paid",
        transactionRef: `SBX-1012-01-0${index + 1}`,
      });
    },
  );
  world.schedules.push({
    id: "sch_sbx1012_next",
    customerId: "cus_1012",
    subscriptionId: "sub_sbx_1012_1",
    dueDate: "2026-12-20",
    dueTime: "08:15",
    expectedAmount: 25_000,
    status: "scheduled",
  });
  addInterest("cus_1012", "sub_sbx_1012_1", "safebox", [
    {
      period: "Nov 2026",
      accrualDate: "2026-11-30T23:59:00+01:00",
      accrued: 325,
      postedDate: "2026-12-01T00:05:00+01:00",
      posted: 325,
      rate: 10,
    },
    {
      period: "Dec 2026 (to date)",
      accrualDate: "2026-12-14T23:59:00+01:00",
      accrued: 300,
      postedDate: "2026-12-15T00:05:00+01:00",
      posted: 300,
      rate: 10,
    },
    {
      period: "Dec 2026 (partial)",
      accrualDate: "2026-12-15T09:00:00+01:00",
      accrued: 260,
      rate: 10,
    },
  ]);
  addBank({
    reference: "BNK-1012-001",
    customerId: "cus_1012",
    type: "Deposit",
    direction: "credit",
    amount: 300_000,
    status: "successful",
    date: "2026-12-02T08:10:00+01:00",
    narration: "Sales settlement — Sani Fabrics",
    debitAccount: "Sani Fabrics Collections",
    creditAccount: "Main Balance · 2017750930",
    channel: "API / BAAS",
  });

  // -------------------------------------------------------------------------
  // cus_1013 — David Umeh: no savings
  // -------------------------------------------------------------------------
  addBank({
    reference: "BNK-1013-001",
    customerId: "cus_1013",
    type: "Deposit",
    direction: "credit",
    amount: 700_000,
    status: "successful",
    date: "2026-12-03T09:00:00+01:00",
    narration: "Retainer — Umeh & Co.",
    debitAccount: "Umeh & Co. Client Account",
    creditAccount: "Main Balance · 2016670022",
    channel: "API / BAAS",
  });
  addBank({
    reference: "BNK-1013-002",
    customerId: "cus_1013",
    type: "Transfer",
    direction: "debit",
    amount: 50_000,
    status: "successful",
    date: "2026-12-09T14:30:00+01:00",
    narration: "Transfer to Chiamaka Adeyemi",
    debitAccount: "Main Balance · 2016670022",
    creditAccount: "Main Balance · 2013378921",
    channel: "Mobile Banking",
  });

  // Completed Target Savings account for David Umeh (manual funding).
  world.subscriptions.push(
    targetSub({
      id: "sub_tgt_1013_1",
      accountId: "TSA-1013-01",
      customerId: "cus_1013",
      productId: "target-plus",
      productName: "Target Savings Plus",
      targetName: "Office expansion",
      targetCategory: "Business",
      targetAmount: 500_000,
      amountSaved: 500_000,
      frequency: "monthly",
      suggestedContribution: 41_700,
      startDate: "2026-01-15",
      maturityDate: "2026-12-15",
      autoContribution: false,
      status: "matured",
      openedAt: "2026-01-15T09:00:00+01:00",
      fundingSource: "Main Balance · 2016670022",
      fundingMethod: "manual",
    }),
  );
  ["2026-01-15", "2026-03-15", "2026-05-15", "2026-07-15", "2026-09-15", "2026-11-15"].forEach(
    (date, index) => {
      addSavingsTx({
        reference: `TSM-1013-0${index + 1}`,
        customerId: "cus_1013",
        subscriptionId: "sub_tgt_1013_1",
        savingsProduct: "target",
        type: "Manual Funding",
        direction: "credit",
        amount: 80_000,
        status: "successful",
        date: `${date}T10:15:00+01:00`,
        narration: "Manual contribution to Office expansion",
        sourceAccount: "Main Balance · 2016670022",
        destinationAccount: "TSA-1013-01",
        channel: "Mobile Banking",
      });
    },
  );
  // Final balancing manual contribution to reach the 500,000 target.
  addSavingsTx({
    reference: "TSM-1013-07",
    customerId: "cus_1013",
    subscriptionId: "sub_tgt_1013_1",
    savingsProduct: "target",
    type: "Manual Funding",
    direction: "credit",
    amount: 20_000,
    status: "successful",
    date: "2026-12-14T11:45:00+01:00",
    narration: "Final manual contribution to Office expansion",
    sourceAccount: "Main Balance · 2016670022",
    destinationAccount: "TSA-1013-01",
    channel: "Mobile Banking",
  });

  // -------------------------------------------------------------------------
  // cus_1014 — Blessing Ali: Target Savings Basic, no banking transactions
  // -------------------------------------------------------------------------
  world.subscriptions.push(
    targetSub({
      id: "sub_tgt_1014_1",
      accountId: "TSA-1014-01",
      customerId: "cus_1014",
      productId: "target-basic",
      productName: "Target Savings Basic",
      targetName: "Baby arrival",
      targetCategory: "Emergency",
      targetAmount: 400_000,
      amountSaved: 180_000,
      frequency: "monthly",
      suggestedContribution: 33_400,
      startDate: "2026-07-01",
      maturityDate: "2027-06-30",
      autoContribution: true,
      status: "active",
      openedAt: "2026-07-01T09:00:00+01:00",
      fundingSource: "Main Balance · 2019983654",
    }),
  );
  addSavingsTx({
    reference: "TSF-1014-001",
    customerId: "cus_1014",
    subscriptionId: "sub_tgt_1014_1",
    savingsProduct: "target",
    type: "Manual Funding",
    direction: "credit",
    amount: 60_000,
    status: "successful",
    date: "2026-07-01T09:05:00+01:00",
    narration: "Opening contribution to Baby arrival",
    sourceAccount: "Main Balance · 2019983654",
    destinationAccount: "TSA-1014-01",
    channel: "Mobile Banking",
  });
  ["2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01", "2026-12-01", "2026-12-10"].forEach(
    (date, index) => {
      addSavingsTx({
        reference: `TSF-1014-0${String(index + 2).padStart(2, "0")}`,
        customerId: "cus_1014",
        subscriptionId: "sub_tgt_1014_1",
        savingsProduct: "target",
        type: "Automatic Contribution",
        direction: "credit",
        amount: 20_000,
        status: "successful",
        date: `${date}T07:30:00+01:00`,
        narration: "Automatic monthly contribution to Baby arrival",
        sourceAccount: "Main Balance · 2019983654",
        destinationAccount: "TSA-1014-01",
        channel: "Standing Order",
      });
      world.schedules.push({
        id: `sch_t1014_${index + 1}`,
        customerId: "cus_1014",
        subscriptionId: "sub_tgt_1014_1",
        dueDate: date,
        dueTime: "07:30",
        expectedAmount: 20_000,
        actualAmount: 20_000,
        status: "paid",
        transactionRef: `TSF-1014-0${String(index + 2).padStart(2, "0")}`,
      });
    },
  );
  addInterest("cus_1014", "sub_tgt_1014_1", "target", [
    {
      period: "Sep 2026",
      accrualDate: "2026-09-30T23:59:00+01:00",
      accrued: 1_050,
      postedDate: "2026-10-01T00:05:00+01:00",
      posted: 1_050,
      rate: 8,
    },
    {
      period: "Oct 2026",
      accrualDate: "2026-10-31T23:59:00+01:00",
      accrued: 1_050,
      postedDate: "2026-11-01T00:05:00+01:00",
      posted: 1_050,
      rate: 8,
    },
    {
      period: "Nov 2026",
      accrualDate: "2026-11-30T23:59:00+01:00",
      accrued: 1_200,
      rate: 8,
    },
  ]);

  // Seed activity for each customer's pre-existing subscriptions.
  CUSTOMERS.forEach((customer) => seedActivity(customer.id));

  return world;
}

let cachedWorld: World | null = null;

function getWorld(): World {
  if (!cachedWorld) cachedWorld = makeWorld();
  return cachedWorld;
}

/** Returns an isolated, mutable copy of a customer's illustrative data. */
export function createCustomerDetailsData(
  customerId: string,
): CustomerDetailsData | null {
  const customer = getCustomer(customerId);
  if (!customer) return null;
  const world = getWorld();
  return {
    subscriptions: structuredClone(
      world.subscriptions.filter((item) => item.customerId === customerId),
    ),
    bankingTransactions: structuredClone(
      world.banking.filter((item) => item.customerId === customerId),
    ),
    savingsTransactions: structuredClone(
      world.savings.filter((item) => item.customerId === customerId),
    ),
    schedules: structuredClone(
      world.schedules.filter((item) => item.customerId === customerId),
    ),
    interestRecords: structuredClone(
      world.interest.filter((item) => item.customerId === customerId),
    ),
    activityLog: structuredClone(
      world.activity
        .filter((item) => item.customerId === customerId)
        .sort(
          (left, right) =>
            new Date(right.at).getTime() - new Date(left.at).getTime(),
        ),
    ),
  };
}

/** Returns only spending/savings transactions linked to a customer. */
export function getBankingTransactionByReference(
  data: CustomerDetailsData,
  reference: string,
) {
  return data.bankingTransactions.find((tx) => tx.reference === reference);
}

export type SavingsTransactionTypeLabel = SavingsTransactionType;
