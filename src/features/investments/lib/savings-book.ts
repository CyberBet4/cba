import { CUSTOMERS } from "@/features/customer-details/mock-data";
import type { SavingsStoreState } from "@/features/customer-details/lib/savings-store";
import {
  savingsBookStatus,
  savingsBookStatusLabel,
  subscriptionBalance,
  subscriptionContributions,
  subscriptionFundingMethod,
  subscriptionWithdrawals,
} from "@/features/customer-details/lib/savings";
import type {
  Customer,
  CustomerDetailsData,
  SavingsProduct,
  SavingsSubscription,
} from "@/features/customer-details/types";

export interface SavingsBookRecord {
  id: string;
  customer: Customer;
  subscription: SavingsSubscription;
  data: CustomerDetailsData;
  product?: SavingsProduct;
  balance: number;
  contributions: number;
  withdrawals: number;
  fundingMethod: "automatic" | "manual";
  status: ReturnType<typeof savingsBookStatus>;
  statusLabel: string;
  openedAt: string;
}

export function buildSavingsBookRecords(
  state: SavingsStoreState,
): SavingsBookRecord[] {
  const customerById = new Map(CUSTOMERS.map((customer) => [customer.id, customer]));
  const productById = new Map(
    state.products.map((product) => [product.id, product]),
  );
  const records: SavingsBookRecord[] = [];
  for (const [customerId, customerState] of Object.entries(state.customers)) {
    const customer = customerById.get(customerId);
    if (!customer) continue;
    for (const subscription of customerState.data.subscriptions) {
      records.push({
        id: subscription.id,
        customer: {
          ...customer,
          mainBalance: customerState.mainBalance,
        },
        subscription,
        data: customerState.data,
        product: productById.get(subscription.productId),
        balance: subscriptionBalance(
          subscription,
          customerState.data.savingsTransactions,
        ),
        contributions: subscriptionContributions(
          customerState.data.savingsTransactions,
          subscription.id,
        ),
        withdrawals: subscriptionWithdrawals(
          customerState.data.savingsTransactions,
          subscription.id,
        ),
        fundingMethod: subscriptionFundingMethod(subscription),
        status: savingsBookStatus(subscription),
        statusLabel: savingsBookStatusLabel(subscription),
        openedAt: subscription.openedAt,
      });
    }
  }
  return records.sort(
    (left, right) =>
      left.customer.name.localeCompare(right.customer.name) ||
      left.subscription.accountId.localeCompare(right.subscription.accountId),
  );
}
