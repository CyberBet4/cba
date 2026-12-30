import type { Metadata } from "next";

import { SavingsProductsView } from "@/features/investments/components/savings-products-view";

export const metadata: Metadata = {
  title: "Savings Products",
  description:
    "Configure savings products, funding rules, interest and withdrawal policies.",
};

export default function SavingsProductsPage() {
  return <SavingsProductsView />;
}
