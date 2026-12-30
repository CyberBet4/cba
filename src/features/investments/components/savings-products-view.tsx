"use client";

import { useMemo, useState } from "react";
import { MoreHorizontal, Plus, Search } from "lucide-react";

import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  useAnimatedDialogClose,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { usePrototypeSession } from "@/features/auth/hooks/use-prototype-session";
import {
  EmptyState,
  Field,
  StatusBadge,
} from "@/features/customer-details/components/shared";
import { formatFrequency, formatNaira } from "@/features/customer-details/lib/format";
import {
  addSavingsProduct,
  setSavingsProductReviewStatus,
  useSavingsStore,
} from "@/features/customer-details/lib/savings-store";
import {
  fundingMethodLabel,
  interestPayoutLabel,
  productLockInLabel,
  reviewStatusLabel,
  reviewStatusTone,
} from "@/features/customer-details/lib/savings";
import { PROTOTYPE_ADMINISTRATOR } from "@/features/customer-details/mock-data";
import type {
  SavingsProduct,
  SavingsProductReviewStatus,
} from "@/features/customer-details/types";
import { formatDateTime } from "@/features/reporting/lib/format";
import { cn } from "@/lib/utils";
import { NewSavingsProductDrawer } from "@/features/investments/components/new-savings-product-drawer";
import { TablePagination } from "@/features/investments/components/table-controls";

type ProductFilter =
  | "all"
  | SavingsProductReviewStatus;

const FILTERS: Array<{ id: ProductFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "draft", label: "Draft" },
  { id: "pending-review", label: "Pending Review" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
];

const PAGE_SIZE = 8;

function productTypeLabel(type: SavingsProduct["type"]) {
  if (type === "target") return "Target Savings";
  if (type === "safebox") return "Safebox";
  return "Spend & Save";
}

function ProductDetailsDialog({
  product,
  onClose,
}: {
  product: SavingsProduct;
  onClose: () => void;
}) {
  const dialog = useAnimatedDialogClose(onClose);
  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent
        className="max-h-[88vh] max-w-xl overflow-y-auto"
        data-testid="savings-product-details-dialog"
      >
        <DialogTitle>{product.name}</DialogTitle>
        <DialogDescription>
          {product.code} · {productTypeLabel(product.type)}
        </DialogDescription>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Product status">
            <StatusBadge tone={reviewStatusTone(product.reviewStatus)}>
              {reviewStatusLabel(product.reviewStatus)}
            </StatusBadge>
          </Field>
          <Field label="Interest rate">
            {product.interestRate}% p.a.
          </Field>
          <Field label="Interest payout">
            {interestPayoutLabel(product.interestPayout)}
          </Field>
          <Field label="Lock-in">{productLockInLabel(product)}</Field>
          {product.type !== "spend-save" ? (
            <>
              <Field label="Minimum contribution">
                {formatNaira(product.minAmount, product.currency)}
              </Field>
              <Field label="Maximum contribution">
                {formatNaira(product.maxAmount, product.currency)}
              </Field>
              <Field label="Contribution frequency">
                {product.frequencies.map(formatFrequency).join(", ")}
              </Field>
            </>
          ) : (
            <>
              <Field label="Fixed contribution range">
                {formatNaira(product.fixedMin, product.currency)} –{" "}
                {formatNaira(product.fixedMax, product.currency)}
              </Field>
              <Field label="Percentage range">
                {product.percentageMin}% – {product.percentageMax}%
              </Field>
              <Field label="Applies to">{product.appliesTo}</Field>
            </>
          )}
          <Field label="Funding support">
            {product.fundingModes
              .map((method) => fundingMethodLabel(method))
              .join(", ")}
          </Field>
          <Field label="Last updated">
            {formatDateTime(product.updatedAt)} · {product.updatedBy}
          </Field>
          <Field label="Description" className="sm:col-span-2">
            {product.description}
          </Field>
          <Field label="Withdrawal policy" className="sm:col-span-2">
            {product.withdrawalConditions}
          </Field>
        </dl>
        <div className="mt-5 flex justify-end border-t border-border pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={() => dialog.requestClose()}
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function SavingsProductsView() {
  const session = usePrototypeSession();
  const administrator = session?.user.displayName ?? PROTOTYPE_ADMINISTRATOR;
  const store = useSavingsStore();
  const [filter, setFilter] = useState<ProductFilter>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const products = store.products;

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 4000);
  }

  function handleCreate(product: SavingsProduct) {
    if (
      products.some(
        (entry) =>
          entry.code.toUpperCase() === product.code.toUpperCase() ||
          entry.id === product.id,
      )
    ) {
      return { ok: false, error: "A product with this code already exists." };
    }
    addSavingsProduct(product);
    notify(`${product.name} created.`);
    return { ok: true };
  }

  function moveProduct(product: SavingsProduct, status: SavingsProductReviewStatus) {
    setSavingsProductReviewStatus(product.id, status, administrator);
    notify(
      `${product.name} ${status === "approved" ? "approved" : status === "rejected" ? "rejected" : status === "pending-review" ? "submitted for review" : "moved to draft"}.`,
    );
  }

  const counts = useMemo(() => {
    const result: Record<ProductFilter, number> = {
      all: products.length,
      draft: 0,
      "pending-review": 0,
      approved: 0,
      rejected: 0,
    };
    for (const product of products) result[product.reviewStatus] += 1;
    return result;
  }, [products]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products
      .filter((product) => {
        if (filter !== "all" && product.reviewStatus !== filter) return false;
        if (
          query &&
          !`${product.name} ${product.code}`.toLowerCase().includes(query)
        ) {
          return false;
        }
        return true;
      })
      .sort(
        (left, right) =>
          new Date(right.updatedAt).getTime() -
          new Date(left.updatedAt).getTime(),
      );
  }, [products, filter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(startIndex, startIndex + PAGE_SIZE);
  const selectedProduct = detailsId
    ? products.find((product) => product.id === detailsId) ?? null
    : null;

  return (
    <div className="space-y-5" data-testid="savings-products-view">
      <PageHeader
        title="Savings Products"
        description="Configure savings products, funding rules, interest and withdrawal policies."
        actions={
          <>
            <Badge variant="warning">Illustrative data</Badge>
            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              data-testid="new-savings-product"
            >
              <Plus className="size-4" aria-hidden="true" />
              New product
            </Button>
          </>
        }
      />

      <div className="rounded-xl border border-border bg-card shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <div
            role="tablist"
            aria-label="Savings product status"
            className="flex flex-wrap gap-1"
          >
            {FILTERS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={filter === entry.id}
                onClick={() => {
                  setFilter(entry.id);
                  setPage(1);
                }}
                data-testid={`savings-products-tab-${entry.id}`}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none",
                  filter === entry.id
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:bg-surface-sunken hover:text-foreground",
                )}
              >
                {entry.label}
                <span
                  className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] tabular-nums text-muted-foreground"
                  data-testid={`savings-products-count-${entry.id}`}
                >
                  {counts[entry.id]}
                </span>
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search by product name or code"
              aria-label="Search savings products"
              data-testid="savings-products-search"
              className="pl-8"
            />
          </div>
        </div>

        {pageRows.length === 0 ? (
          <div className="p-4 sm:p-5">
            <EmptyState
              title="No savings products found"
              description={
                search.trim()
                  ? "No product matches this search in the selected status."
                  : "No savings products are in this status yet."
              }
              testId="savings-products-empty"
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-[10px]">
              <thead>
                <tr className="border-b border-border text-[9px] tracking-[0.05em] text-muted-foreground uppercase">
                  <th className="px-4 py-2 font-medium sm:pl-5">Product</th>
                  <th className="px-3 py-2 font-medium">Type</th>
                  <th className="px-3 py-2 font-medium">Rate</th>
                  <th className="px-3 py-2 font-medium">Lock-in</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Updated</th>
                  <th className="px-4 py-2 text-right font-medium sm:pr-5">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pageRows.map((product) => (
                  <tr
                    key={product.id}
                    data-testid={`savings-product-row-${product.id}`}
                    className="hover:bg-surface-sunken/60"
                  >
                    <td className="px-4 py-2.5 align-top sm:pl-5">
                      <p className="font-medium text-foreground">
                        {product.name}
                      </p>
                      <p className="mt-0.5 text-[9px] tabular-nums text-muted-foreground">
                        {product.code}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 align-top text-muted-foreground">
                      {productTypeLabel(product.type)}
                    </td>
                    <td className="px-3 py-2.5 align-top tabular-nums text-foreground">
                      {product.interestRate}% p.a.
                    </td>
                    <td className="px-3 py-2.5 align-top text-muted-foreground">
                      {productLockInLabel(product)}
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      <StatusBadge tone={reviewStatusTone(product.reviewStatus)}>
                        {reviewStatusLabel(product.reviewStatus)}
                      </StatusBadge>
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      <p className="whitespace-nowrap text-muted-foreground">
                        {formatDateTime(product.updatedAt)}
                      </p>
                      <p className="mt-0.5 text-[9px] text-muted-foreground">
                        {product.updatedBy}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-right align-top sm:pr-5">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`More options for ${product.name}`}
                            data-testid={`savings-product-actions-${product.id}`}
                          >
                            <MoreHorizontal className="size-4" aria-hidden="true" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onSelect={() => setDetailsId(product.id)}
                          >
                            View details
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {product.reviewStatus === "draft" ? (
                            <DropdownMenuItem
                              onSelect={() =>
                                moveProduct(product, "pending-review")
                              }
                            >
                              Submit for review
                            </DropdownMenuItem>
                          ) : null}
                          {product.reviewStatus === "pending-review" ? (
                            <>
                              <DropdownMenuItem
                                onSelect={() =>
                                  moveProduct(product, "approved")
                                }
                              >
                                Approve product
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() =>
                                  moveProduct(product, "rejected")
                                }
                              >
                                Reject product
                              </DropdownMenuItem>
                            </>
                          ) : null}
                          {product.reviewStatus === "approved" ||
                          product.reviewStatus === "rejected" ? (
                            <DropdownMenuItem
                              onSelect={() => moveProduct(product, "draft")}
                            >
                              Return to draft
                            </DropdownMenuItem>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <TablePagination
          page={currentPage}
          totalPages={totalPages}
          startIndex={startIndex}
          pageSize={PAGE_SIZE}
          totalCount={filtered.length}
          onPageChange={setPage}
          itemLabel="products"
          testId="savings-products-pagination"
        />
      </div>

      <p className="text-[10px] leading-4 text-muted-foreground">
        Illustrative product configuration only. Approved products are available
        in the Customer Details subscription flow; no backend catalogue is
        connected.
      </p>

      {createOpen ? (
        <NewSavingsProductDrawer
          administrator={administrator}
          existingProducts={products}
          onClose={() => setCreateOpen(false)}
          onSubmit={handleCreate}
        />
      ) : null}

      {selectedProduct ? (
        <ProductDetailsDialog
          product={selectedProduct}
          onClose={() => setDetailsId(null)}
        />
      ) : null}

      {toast ? (
        <div
          role="status"
          data-testid="savings-products-toast"
          className="fixed right-4 bottom-4 z-[70] max-w-sm rounded-lg border border-border bg-card px-4 py-3 text-[11px] text-foreground shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
