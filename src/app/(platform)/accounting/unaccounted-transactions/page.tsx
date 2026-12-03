import type { Metadata } from "next";

import { ModulePlaceholder } from "@/components/shell/module-placeholder";
import { routeMeta } from "@/config/navigation";

const meta = routeMeta["/accounting/unaccounted-transactions"];

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default function UnaccountedTransactionsPage() {
  return <ModulePlaceholder path="/accounting/unaccounted-transactions" />;
}
