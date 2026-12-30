import type { Metadata } from "next";

import { SavingsBookView } from "@/features/investments/components/savings-book-view";

export const metadata: Metadata = {
  title: "Savings Book",
  description: "View and manage customer savings subscriptions and activity.",
};

export default function SavingsBookPage() {
  return <SavingsBookView />;
}
