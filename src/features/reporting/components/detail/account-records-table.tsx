"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { ACCOUNT_CATEGORIES, TRANSACTION_CHANNELS } from "@/features/reporting/config/categories";
import { accountCategoryLabel } from "@/features/reporting/lib/analytics";
import { formatDate, maskAccount } from "@/features/reporting/lib/format";
import { ReportingRecordsTable } from "@/features/reporting/components/shared/records-table";
import type {
  AccountCategoryId,
  AccountRecord,
  AccountStatus,
  TransactionChannelId,
} from "@/features/reporting/types";

function AccountStatusBadge({ value }: { value: AccountStatus }) {
  return (
    <Badge variant={value === "active" ? "success" : "destructive"}>
      {value.charAt(0).toUpperCase() + value.slice(1)}
    </Badge>
  );
}

function channelLabel(channel: TransactionChannelId) {
  return (
    TRANSACTION_CHANNELS.find((entry) => entry.id === channel)?.shortLabel ??
    channel
  );
}

export function AccountRecordsTable({
  accounts,
  initialCategory = "all",
  initialStatus = "all",
  initialChannel = "all",
  lockedCategory,
  title = "Account records",
  description = "Accounts created within the selected reporting period. Account numbers are masked.",
  testId = "account-records",
}: {
  accounts: AccountRecord[];
  initialCategory?: "all" | AccountCategoryId;
  initialStatus?: "all" | AccountStatus;
  initialChannel?: "all" | TransactionChannelId;
  /** Category pages lock the category filter to their own category. */
  lockedCategory?: AccountCategoryId;
  title?: string;
  description?: string;
  testId?: string;
}) {
  const [status, setStatus] = useState<"all" | AccountStatus>(initialStatus);
  const [channel, setChannel] = useState<"all" | TransactionChannelId>(
    initialChannel,
  );
  const [category, setCategory] = useState<"all" | AccountCategoryId>(
    lockedCategory ?? initialCategory,
  );

  const rows = accounts.filter(
    (row) =>
      (status === "all" || row.status === status) &&
      (channel === "all" || row.openedChannel === channel) &&
      (lockedCategory
        ? row.category === lockedCategory
        : category === "all" || row.category === category),
  );

  return (
    <ReportingRecordsTable<AccountRecord>
      title={title}
      description={description}
      columns={[
        {
          id: "account",
          label: "Account",
          sortValue: (row) => row.accountNumber,
          render: (row) => (
            <span className="font-mono text-[10px]">
              {maskAccount(row.accountNumber)}
            </span>
          ),
        },
        {
          id: "customer",
          label: "Customer",
          sortValue: (row) => row.customerName,
          render: (row) => row.customerName,
        },
        {
          id: "category",
          label: "Category",
          sortValue: (row) => accountCategoryLabel(row.category),
          render: (row) => accountCategoryLabel(row.category),
        },
        {
          id: "product",
          label: "Product",
          render: (row) => row.productName,
        },
        {
          id: "status",
          label: "Status",
          sortValue: (row) => row.status,
          render: (row) => <AccountStatusBadge value={row.status} />,
        },
        {
          id: "currency",
          label: "Currency",
          render: (row) => row.currency,
        },
        {
          id: "created",
          label: "Created",
          sortValue: (row) => new Date(row.createdAt).getTime(),
          render: (row) => formatDate(row.createdAt),
        },
        {
          id: "channel",
          label: "Opened via",
          render: (row) => channelLabel(row.openedChannel),
        },
      ]}
      rows={rows}
      searchText={(row) =>
        [
          row.accountNumber,
          row.customerName,
          row.productName,
          accountCategoryLabel(row.category),
          row.status,
          channelLabel(row.openedChannel),
        ].join(" ")
      }
      filters={
        <>
          <div className="space-y-1.5">
            <Label htmlFor={`${testId}-status-filter`}>Status</Label>
            <Select
              id={`${testId}-status-filter`}
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as typeof status)
              }
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </div>
          {lockedCategory ? null : (
            <div className="space-y-1.5">
              <Label htmlFor={`${testId}-category-filter`}>Category</Label>
              <Select
                id={`${testId}-category-filter`}
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as typeof category)
                }
              >
                <option value="all">All categories</option>
                {ACCOUNT_CATEGORIES.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.label}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor={`${testId}-channel-filter`}>Opening channel</Label>
            <Select
              id={`${testId}-channel-filter`}
              value={channel}
              onChange={(event) =>
                setChannel(event.target.value as typeof channel)
              }
            >
              <option value="all">All channels</option>
              {TRANSACTION_CHANNELS.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.label}
                </option>
              ))}
            </Select>
          </div>
        </>
      }
      detailTitle={(row) => maskAccount(row.accountNumber)}
      detailFields={(row) => [
        { label: "Account number", value: maskAccount(row.accountNumber) },
        { label: "Customer", value: row.customerName },
        { label: "Customer ID", value: row.customerId },
        { label: "Category", value: accountCategoryLabel(row.category) },
        { label: "Product", value: row.productName },
        { label: "Status", value: row.status },
        { label: "Currency", value: row.currency },
        { label: "Created", value: formatDate(row.createdAt) },
        { label: "Opened via", value: channelLabel(row.openedChannel) },
      ]}
      testId={testId}
      caption="Read-only reporting records. No account balances, balances history or operational account actions are shown."
    />
  );
}
