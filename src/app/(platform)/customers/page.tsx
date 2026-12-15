import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { ModulePlaceholder } from "@/components/shell/module-placeholder";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { routeMeta } from "@/config/navigation";
import { formatNaira } from "@/features/customer-details/lib/format";
import { CUSTOMERS } from "@/features/customer-details/mock-data";

const meta = routeMeta["/customers"];

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default function CustomersPage() {
  return (
    <div className="space-y-6">
      <ModulePlaceholder path="/customers" />

      <Card data-testid="customer-directory">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Customer directory prototype</CardTitle>
              <CardDescription>
                Proposed Customer Details experience with Overview, Accounts,
                Transactions, Savings and Activity Log tabs. All records below
                are fictional illustrative data.
              </CardDescription>
            </div>
            <Badge variant="warning">Illustrative data</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[11px]">
              <thead>
                <tr className="border-b border-border text-[9px] tracking-[0.06em] text-muted-foreground uppercase">
                  <th className="py-2 pr-3 font-medium">Customer</th>
                  <th className="py-2 pr-3 font-medium">Customer ID</th>
                  <th className="py-2 pr-3 font-medium">Account number</th>
                  <th className="py-2 pr-3 font-medium">Type</th>
                  <th className="py-2 pr-3 text-right font-medium">
                    Main balance
                  </th>
                  <th className="py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {CUSTOMERS.map((customer) => (
                  <tr key={customer.id} data-testid={`customer-row-${customer.id}`}>
                    <td className="py-2.5 pr-3 align-top">
                      <p className="font-medium text-foreground">
                        {customer.name}
                      </p>
                      <p className="mt-0.5 text-[9px] text-muted-foreground">
                        {customer.email}
                      </p>
                    </td>
                    <td className="py-2.5 pr-3 align-top text-muted-foreground">
                      {customer.id}
                    </td>
                    <td className="py-2.5 pr-3 align-top tabular-nums text-muted-foreground">
                      {customer.accountNumber}
                    </td>
                    <td className="py-2.5 pr-3 align-top">
                      <Badge variant="outline">{customer.accountType}</Badge>
                    </td>
                    <td className="py-2.5 pr-3 text-right align-top tabular-nums text-foreground">
                      {formatNaira(customer.mainBalance, customer.currency)}
                    </td>
                    <td className="py-2.5 text-right align-top">
                      <Link
                        href={`/customers/${customer.id}`}
                        className="inline-flex items-center gap-1 text-[10px] font-medium text-foreground underline-offset-2 hover:underline"
                        data-testid={`open-customer-${customer.id}`}
                      >
                        Open details
                        <ArrowRight className="size-3" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
