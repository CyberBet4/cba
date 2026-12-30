import type { Metadata } from "next";

import { ModulePlaceholder } from "@/components/shell/module-placeholder";

export const metadata: Metadata = {
  title: "Fixed Deposit",
  description:
    "Fixed Deposit is listed under Investments. Product workflows are not implemented in this prototype.",
};

export default function FixedDepositPage() {
  return <ModulePlaceholder path="/investments/fixed-deposit" />;
}
