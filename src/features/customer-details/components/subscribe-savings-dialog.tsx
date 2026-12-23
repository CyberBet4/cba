"use client";

import { useMemo, useState } from "react";
import { Check, CheckCircle2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  useAnimatedDialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Field, InlineNotice } from "@/features/customer-details/components/shared";
import {
  formatNaira,
  formatFrequency,
} from "@/features/customer-details/lib/format";
import {
  activeSavingsProducts,
  calculateSuggestedContribution,
  validateSafeboxSubscription,
  validateSpendSaveSubscription,
  validateTargetSubscription,
} from "@/features/customer-details/lib/savings";
import { MOCK_NOW } from "@/features/customer-details/mock-data";
import { formatDate } from "@/features/reporting/lib/format";
import type {
  Customer,
  SafeboxProduct,
  SavingsFrequency,
  SavingsProductType,
  SavingsSubscription,
  SpendSaveProduct,
  TargetSavingsProduct,
} from "@/features/customer-details/types";
import type { CreateSubscriptionPayload } from "@/features/customer-details/components/customer-details-view";

type Step = "type" | "details" | "review" | "success";

const PRODUCT_TYPES: Array<{
  id: SavingsProductType;
  label: string;
  description: string;
}> = [
  {
    id: "target",
    label: "Target Savings",
    description:
      "Goal-based savings with a target amount, duration and optional automatic contribution.",
  },
  {
    id: "safebox",
    label: "Safebox Savings",
    description:
      "Fixed recurring deposits from Main Balance on a weekly or monthly schedule.",
  },
  {
    id: "spend-save",
    label: "Spend & Save",
    description:
      "Save a percentage or fixed amount automatically from eligible spending.",
  },
];

const TODAY = MOCK_NOW.slice(0, 10);

export function SubscribeSavingsDialog({
  customer,
  onCancel,
  onSubmit,
}: {
  customer: Customer;
  onCancel: () => void;
  onSubmit: (payload: CreateSubscriptionPayload) => {
    subscription?: SavingsSubscription;
    error?: string;
  };
}) {
  const [step, setStep] = useState<Step>("type");
  const [productType, setProductType] = useState<SavingsProductType | null>(null);
  const [productId, setProductId] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdSubscription, setCreatedSubscription] =
    useState<SavingsSubscription | null>(null);
  const dialog = useAnimatedDialogClose(onCancel);

  // Target fields
  const [targetName, setTargetName] = useState("");
  const [targetCategory, setTargetCategory] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [frequency, setFrequency] = useState<SavingsFrequency | "">("");
  const [startDate, setStartDate] = useState(TODAY);
  const [maturityDate, setMaturityDate] = useState("");
  const [autoContribution, setAutoContribution] = useState(true);

  // Safebox fields
  const [safeboxAmount, setSafeboxAmount] = useState("");
  const [autoDepositTime, setAutoDepositTime] = useState("08:00");

  // Spend & Save fields
  const [method, setMethod] = useState<"percentage" | "fixed" | "">("");
  const [percentage, setPercentage] = useState("");
  const [fixedAmount, setFixedAmount] = useState("");

  const product = useMemo(() => {
    if (!productType || !productId) return undefined;
    return activeSavingsProducts(productType).find(
      (entry) => entry.id === productId,
    );
  }, [productType, productId]);

  function chooseType(type: SavingsProductType) {
    setProductType(type);
    setErrors({});
    setSubmitError(null);
    const first = activeSavingsProducts(type)[0];
    setProductId(first?.id ?? "");
    setFrequency("");
    if (type === "target") {
      setStartDate(TODAY);
      setMaturityDate("");
      setTargetName("");
      setTargetCategory("");
      setTargetAmount("");
      setAutoContribution(true);
      if (first && first.type === "target" && first.frequencies[0]) {
        setFrequency(first.frequencies[0]);
        setTargetCategory(first.categories[0] ?? "");
      }
    } else if (type === "safebox") {
      setSafeboxAmount("");
      setAutoDepositTime("08:00");
      if (first && first.type === "safebox" && first.frequencies[0]) {
        setFrequency(first.frequencies[0]);
      }
    } else {
      setMethod(first && first.type === "spend-save" ? first.methods[0] ?? "" : "");
      setPercentage("");
      setFixedAmount("");
    }
    setStep("details");
  }

  function handleProductChange(nextProductId: string) {
    setProductId(nextProductId);
    setErrors({});
    const next = activeSavingsProducts(productType ?? undefined).find(
      (entry) => entry.id === nextProductId,
    );
    if (!next) return;
    if (next.type === "target") {
      if (frequency && !next.frequencies.includes(frequency)) {
        setFrequency(next.frequencies[0] ?? "");
      }
      if (targetCategory && !next.categories.includes(targetCategory)) {
        setTargetCategory(next.categories[0] ?? "");
      }
    }
    if (next.type === "safebox") {
      if (frequency && !next.frequencies.includes(frequency)) {
        setFrequency(next.frequencies[0] ?? "");
      }
    }
    if (next.type === "spend-save") {
      if (method && !next.methods.includes(method)) {
        setMethod(next.methods[0] ?? "");
      }
    }
  }

  const suggestedContribution =
    productType === "target" &&
    product &&
    product.type === "target" &&
    targetAmount &&
    startDate &&
    maturityDate &&
    frequency
      ? calculateSuggestedContribution(
          Number(targetAmount),
          startDate,
          maturityDate,
          frequency,
        )
      : 0;

  function buildPayload(): CreateSubscriptionPayload | null {
    if (!product) return null;
    if (productType === "target") {
      return {
        productType: "target",
        productId: product.id,
        targetName: targetName.trim(),
        targetCategory,
        targetAmount: Number(targetAmount),
        frequency: frequency as SavingsFrequency,
        startDate,
        maturityDate,
        autoContribution,
      };
    }
    if (productType === "safebox") {
      return {
        productType: "safebox",
        productId: product.id,
        savingsAmount: Number(safeboxAmount),
        frequency: frequency as SavingsFrequency,
        autoDepositTime,
      };
    }
    return {
      productType: "spend-save",
      productId: product.id,
      method: method as "percentage" | "fixed",
      percentage: method === "percentage" ? Number(percentage) : undefined,
      fixedAmount: method === "fixed" ? Number(fixedAmount) : undefined,
    };
  }

  function continueToReview() {
    if (!product) return;
    let nextErrors: Record<string, string> = {};
    if (product.type === "target") {
      nextErrors = validateTargetSubscription(product, {
        productId: product.id,
        targetName,
        targetCategory,
        targetAmount,
        frequency,
        startDate,
        maturityDate,
        autoContribution,
      }).errors;
    } else if (product.type === "safebox") {
      nextErrors = validateSafeboxSubscription(product, {
        productId: product.id,
        savingsAmount: safeboxAmount,
        frequency,
        autoDepositTime,
      }).errors;
    } else {
      nextErrors = validateSpendSaveSubscription(product, {
        productId: product.id,
        method,
        percentage,
        fixedAmount,
      }).errors;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setSubmitError(null);
    setStep("review");
  }

  function confirm() {
    const payload = buildPayload();
    if (!payload) {
      setSubmitError("The selected product is unavailable.");
      return;
    }
    const result = onSubmit(payload);
    if (result.error || !result.subscription) {
      setSubmitError(result.error ?? "The prototype could not create the subscription.");
      return;
    }
    setCreatedSubscription(result.subscription);
    setStep("success");
  }

  return (
    <Dialog open={dialog.open} onOpenChange={dialog.onOpenChange}>
      <DialogContent
        className="max-h-[88vh] w-[calc(100%-1.5rem)] max-w-3xl overflow-y-auto p-5 sm:p-6"
        data-testid="subscribe-dialog"
      >
        <DialogTitle>Subscribe to Savings</DialogTitle>
        <DialogDescription>
          Guided prototype flow. Subscription configuration is read from the
          mock savings product catalogue; no production records are changed.
        </DialogDescription>

        <div className="mt-4 flex items-center gap-1.5" aria-label="Subscription steps">
          {(
            [
              ["type", "Product type"],
              ["details", "Configuration"],
              ["review", "Review"],
              ["success", "Done"],
            ] as Array<[Step, string]>
          ).map(([stepId, label], index) => {
            const order = ["type", "details", "review", "success"];
            const currentIndex = order.indexOf(step);
            const stepIndex = order.indexOf(stepId);
            const active = step === stepId;
            const completed = stepIndex < currentIndex;
            return (
              <div key={stepId} className="flex flex-1 items-center gap-1.5">
                <span
                  className={
                    active
                      ? "flex size-5 shrink-0 items-center justify-center rounded-full bg-foreground text-[9px] font-semibold text-background"
                      : completed
                        ? "flex size-5 shrink-0 items-center justify-center rounded-full bg-success-soft text-success"
                        : "flex size-5 shrink-0 items-center justify-center rounded-full border border-border text-[9px] text-muted-foreground"
                  }
                >
                  {completed ? (
                    <Check className="size-3" aria-hidden="true" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span
                  className={
                    active
                      ? "text-[10px] font-medium text-foreground"
                      : "text-[10px] text-muted-foreground"
                  }
                >
                  {label}
                </span>
                {stepId !== "success" ? (
                  <span className="h-px flex-1 bg-border" aria-hidden="true" />
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="mt-5">
          {step === "type" ? (
            <div className="space-y-3">
              <p className="text-[11px] text-muted-foreground">
                Select the savings product type for{" "}
                <span className="font-medium text-foreground">
                  {customer.name}
                </span>
                .
              </p>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {PRODUCT_TYPES.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => chooseType(type.id)}
                    data-testid={`product-type-${type.id}`}
                    className="rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-foreground/30 hover:bg-surface-sunken focus-visible:ring-[2px] focus-visible:ring-ring/20 focus-visible:outline-none"
                  >
                    <p className="text-[12px] font-semibold text-foreground">
                      {type.label}
                    </p>
                    <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
                      {type.description}
                    </p>
                    <p className="mt-2 text-[9px] font-medium text-muted-foreground">
                      {activeSavingsProducts(type.id).length} active product
                      {activeSavingsProducts(type.id).length === 1 ? "" : "s"}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {step === "details" && productType ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-border bg-surface-sunken px-3 py-2.5">
                <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                  Customer
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
                  <span className="font-medium text-foreground">
                    {customer.name}
                  </span>
                  <span className="text-muted-foreground">{customer.id}</span>
                  <span className="text-muted-foreground">
                    Account {customer.accountNumber}
                  </span>
                  <Badge variant="outline">{customer.accountType}</Badge>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="subscribe-product">Savings product</Label>
                <Select
                  id="subscribe-product"
                  data-testid="subscribe-product-select"
                  value={productId}
                  onChange={(event) => handleProductChange(event.target.value)}
                >
                  {activeSavingsProducts(productType).map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name}
                    </option>
                  ))}
                </Select>
                <p className="text-[9px] text-muted-foreground">
                  Only active products of this type are listed. Limits,
                  frequencies, interest and withdrawal terms come from the
                  mock product configuration.
                </p>
              </div>

              {product?.type === "target" ? (
                <TargetFields
                  product={product}
                  targetName={targetName}
                  setTargetName={setTargetName}
                  targetCategory={targetCategory}
                  setTargetCategory={setTargetCategory}
                  targetAmount={targetAmount}
                  setTargetAmount={setTargetAmount}
                  frequency={frequency}
                  setFrequency={setFrequency}
                  startDate={startDate}
                  setStartDate={setStartDate}
                  maturityDate={maturityDate}
                  setMaturityDate={setMaturityDate}
                  autoContribution={autoContribution}
                  setAutoContribution={setAutoContribution}
                  errors={errors}
                  suggestedContribution={suggestedContribution}
                />
              ) : null}

              {product?.type === "safebox" ? (
                <SafeboxFields
                  product={product}
                  savingsAmount={safeboxAmount}
                  setSavingsAmount={setSafeboxAmount}
                  frequency={frequency}
                  setFrequency={setFrequency}
                  autoDepositTime={autoDepositTime}
                  setAutoDepositTime={setAutoDepositTime}
                  errors={errors}
                  customer={customer}
                />
              ) : null}

              {product?.type === "spend-save" ? (
                <SpendSaveFields
                  product={product}
                  method={method}
                  setMethod={setMethod}
                  percentage={percentage}
                  setPercentage={setPercentage}
                  fixedAmount={fixedAmount}
                  setFixedAmount={setFixedAmount}
                  errors={errors}
                  customer={customer}
                />
              ) : null}

              {product?.type === "target" ? (
                <InlineNotice>
                  <p>
                    <span className="font-medium">Interest:</span>{" "}
                    {product.interestRate}% p.a. (illustrative product rate).{" "}
                    <span className="font-medium">Withdrawal terms:</span>{" "}
                    {product.withdrawalConditions}
                  </p>
                </InlineNotice>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setErrors({});
                    setStep("type");
                  }}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  onClick={continueToReview}
                  data-testid="subscribe-continue"
                >
                  Review subscription
                </Button>
              </div>
            </div>
          ) : null}

          {step === "review" && product && productType ? (
            <div className="space-y-4" data-testid="subscribe-review">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border px-3 py-2.5">
                  <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                    Customer
                  </p>
                  <dl className="mt-2 space-y-1.5">
                    <Field label="Name">{customer.name}</Field>
                    <Field label="Customer ID">{customer.id}</Field>
                    <Field label="Account number">
                      {customer.accountNumber}
                    </Field>
                    <Field label="Account type">{customer.accountType}</Field>
                  </dl>
                </div>
                <div className="rounded-lg border border-border px-3 py-2.5">
                  <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                    Selected savings product
                  </p>
                  <dl className="mt-2 space-y-1.5">
                    <Field label="Product">{product.name}</Field>
                    <Field label="Product type">
                      {PRODUCT_TYPES.find((entry) => entry.id === productType)
                        ?.label ?? productType}
                    </Field>
                    <Field label="Currency">{product.currency}</Field>
                    <Field label="Interest rate">
                      {product.interestRate}% p.a. (illustrative)
                    </Field>
                  </dl>
                </div>
              </div>

              <div className="rounded-lg border border-border px-3 py-2.5">
                <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                  Subscription configuration
                </p>
                <dl className="mt-2 grid gap-2.5 sm:grid-cols-2">
                  {product.type === "target" ? (
                    <>
                      <Field label="Target name">{targetName}</Field>
                      <Field label="Target category">{targetCategory}</Field>
                      <Field label="Target amount">
                        {formatNaira(Number(targetAmount), product.currency)}
                      </Field>
                      <Field label="Savings frequency">
                        {formatFrequency(frequency)}
                      </Field>
                      <Field label="Start date">
                        {formatDate(`${startDate}T00:00:00`)}
                      </Field>
                      <Field label="Maturity date">
                        {formatDate(`${maturityDate}T00:00:00`)}
                      </Field>
                      <Field label="Suggested contribution">
                        {formatNaira(suggestedContribution, product.currency)}{" "}
                        per {formatFrequency(frequency).toLowerCase()}
                      </Field>
                      <Field label="Automatic contribution">
                        {autoContribution ? "Enabled" : "Disabled"}
                      </Field>
                    </>
                  ) : null}
                  {product.type === "safebox" ? (
                    <>
                      <Field label="Savings amount">
                        {formatNaira(Number(safeboxAmount), product.currency)}
                      </Field>
                      <Field label="Savings frequency">
                        {formatFrequency(frequency)}
                      </Field>
                      <Field label="Auto-deposit time">{autoDepositTime}</Field>
                      <Field label="Next deposit date">
                        The next scheduled cycle date after the first
                        auto-deposit
                      </Field>
                    </>
                  ) : null}
                  {product.type === "spend-save" ? (
                    <>
                      <Field label="Savings method">
                        {method === "percentage"
                          ? "Percentage-Based"
                          : "Fixed Amount"}
                      </Field>
                      <Field
                        label={
                          method === "percentage"
                            ? "Savings percentage"
                            : "Savings amount"
                        }
                      >
                        {method === "percentage"
                          ? `${percentage}%`
                          : formatNaira(Number(fixedAmount), product.currency)}
                      </Field>
                      <Field label="Applies to">{product.appliesTo}</Field>
                    </>
                  ) : null}
                </dl>
              </div>

              <div className="rounded-lg border border-border px-3 py-2.5">
                <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
                  Funding and financial terms
                </p>
                <dl className="mt-2 grid gap-2.5 sm:grid-cols-2">
                  <Field label="Funding source">
                    Main Balance · {customer.accountNumber}
                  </Field>
                  <Field label="Destination">
                    {product.type === "target"
                      ? "Target Savings account"
                      : product.type === "safebox"
                        ? "Safebox account"
                        : "Spend & Save Wallet"}
                  </Field>
                  <Field label="Withdrawal conditions">
                    {product.withdrawalConditions}
                  </Field>
                  <Field label="Initial debit">
                    None. Creating this subscription does not debit the
                    customer&apos;s Main Balance.
                  </Field>
                </dl>
              </div>

              {submitError ? (
                <InlineNotice tone="destructive">{submitError}</InlineNotice>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setStep("details")}
                  data-testid="subscribe-back"
                >
                  Back
                </Button>
                <Button
                  type="button"
                  onClick={confirm}
                  data-testid="confirm-subscription"
                >
                  Confirm Subscription
                </Button>
              </div>
            </div>
          ) : null}

          {step === "success" && createdSubscription ? (
            <div
              className="rounded-lg border border-success-border bg-success-soft px-4 py-6 text-center"
              data-testid="subscribe-success"
            >
              <CheckCircle2
                className="mx-auto size-6 text-success"
                aria-hidden="true"
              />
              <h3 className="mt-2 text-[14px] font-semibold text-foreground">
                Subscription created
              </h3>
              <p className="mx-auto mt-1 max-w-md text-[11px] leading-5 text-foreground/80">
                {createdSubscription.productName} has been added to{" "}
                {customer.name}&apos;s Savings tab in this prototype.
              </p>
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-success-border bg-card px-3 py-1.5 text-[11px] font-medium text-foreground">
                Generated account / subscription ID:{" "}
                <span
                  className="tabular-nums"
                  data-testid="subscribe-success-id"
                >
                  {createdSubscription.accountId}
                </span>
              </p>
              <p className="mx-auto mt-3 max-w-md text-[10px] leading-4 text-muted-foreground">
                No Main Balance debit was performed and no backend record was
                created. This identifier is an illustrative prototype value.
              </p>
              <Button
                type="button"
                className="mt-4"
                onClick={() => dialog.requestClose()}
                data-testid="subscribe-close"
              >
                Done
              </Button>
            </div>
          ) : null}
        </div>

        {step === "type" ? (
          <div className="mt-4 flex justify-end border-t border-border pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => dialog.requestClose()}
            >
              Cancel
            </Button>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="text-[10px] font-medium text-destructive" role="alert">
      {message}
    </p>
  );
}

function TargetFields({
  product,
  targetName,
  setTargetName,
  targetCategory,
  setTargetCategory,
  targetAmount,
  setTargetAmount,
  frequency,
  setFrequency,
  startDate,
  setStartDate,
  maturityDate,
  setMaturityDate,
  autoContribution,
  setAutoContribution,
  errors,
  suggestedContribution,
}: {
  product: TargetSavingsProduct;
  targetName: string;
  setTargetName: (value: string) => void;
  targetCategory: string;
  setTargetCategory: (value: string) => void;
  targetAmount: string;
  setTargetAmount: (value: string) => void;
  frequency: SavingsFrequency | "";
  setFrequency: (value: SavingsFrequency) => void;
  startDate: string;
  setStartDate: (value: string) => void;
  maturityDate: string;
  setMaturityDate: (value: string) => void;
  autoContribution: boolean;
  setAutoContribution: (value: boolean) => void;
  errors: Record<string, string>;
  suggestedContribution: number;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor="subscribe-target-name">Target name</Label>
        <Input
          id="subscribe-target-name"
          data-testid="subscribe-target-name"
          value={targetName}
          onChange={(event) => setTargetName(event.target.value)}
          placeholder="e.g. Rent for 2027"
          aria-invalid={Boolean(errors.targetName)}
        />
        <ErrorText message={errors.targetName} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="subscribe-target-category">Target category</Label>
        <Select
          id="subscribe-target-category"
          data-testid="subscribe-target-category"
          value={targetCategory}
          onChange={(event) => setTargetCategory(event.target.value)}
          aria-invalid={Boolean(errors.targetCategory)}
        >
          <option value="">Select category</option>
          {product.categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </Select>
        <ErrorText message={errors.targetCategory} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="subscribe-target-amount">Target amount (₦)</Label>
        <Input
          id="subscribe-target-amount"
          data-testid="subscribe-target-amount"
          type="number"
          min={product.minAmount}
          max={product.maxAmount}
          value={targetAmount}
          onChange={(event) => setTargetAmount(event.target.value)}
          placeholder={`${product.minAmount.toLocaleString("en-NG")} – ${product.maxAmount.toLocaleString("en-NG")}`}
          aria-invalid={Boolean(errors.targetAmount)}
        />
        <p className="text-[9px] text-muted-foreground">
          Product limits: ₦{product.minAmount.toLocaleString("en-NG")} – ₦
          {product.maxAmount.toLocaleString("en-NG")}
        </p>
        <ErrorText message={errors.targetAmount} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="subscribe-frequency">Savings frequency</Label>
        <Select
          id="subscribe-frequency"
          data-testid="subscribe-frequency"
          value={frequency}
          onChange={(event) =>
            setFrequency(event.target.value as SavingsFrequency)
          }
          aria-invalid={Boolean(errors.frequency)}
        >
          {product.frequencies.map((option) => (
            <option key={option} value={option}>
              {formatFrequency(option)}
            </option>
          ))}
        </Select>
        <p className="text-[9px] text-muted-foreground">
          Only frequencies enabled on {product.name} are shown.
        </p>
        <ErrorText message={errors.frequency} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="subscribe-start-date">Start date</Label>
        <Input
          id="subscribe-start-date"
          data-testid="subscribe-start-date"
          type="date"
          value={startDate}
          onChange={(event) => setStartDate(event.target.value)}
          aria-invalid={Boolean(errors.startDate)}
        />
        <ErrorText message={errors.startDate} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="subscribe-maturity-date">Maturity date</Label>
        <Input
          id="subscribe-maturity-date"
          data-testid="subscribe-maturity-date"
          type="date"
          value={maturityDate}
          onChange={(event) => setMaturityDate(event.target.value)}
          aria-invalid={Boolean(errors.maturityDate)}
        />
        <p className="text-[9px] text-muted-foreground">
          Duration limits: {product.minDurationMonths}–
          {product.maxDurationMonths} months. Maturity must be later than start
          date.
        </p>
        <ErrorText message={errors.maturityDate} />
      </div>
      <div className="sm:col-span-2">
        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border px-3 py-2.5">
          <Checkbox
            checked={autoContribution}
            onCheckedChange={(checked) => setAutoContribution(checked === true)}
            data-testid="subscribe-auto-contribution"
            className="mt-0.5"
            disabled={!product.autoContributionSupported}
          />
          <span className="text-[11px] leading-4 text-foreground">
            Enable automatic contribution from Main Balance on the selected
            schedule.
            {!product.autoContributionSupported ? (
              <span className="block text-[9px] text-muted-foreground">
                Not supported by this product.
              </span>
            ) : null}
          </span>
        </label>
        <ErrorText message={errors.autoContribution} />
      </div>
      <div className="rounded-lg border border-border bg-surface-sunken px-3 py-2.5 sm:col-span-2">
        <p className="text-[9px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
          Suggested contribution
        </p>
        <p className="mt-0.5 text-[12px] font-semibold tabular-nums text-foreground">
          {suggestedContribution > 0
            ? `${formatNaira(suggestedContribution, product.currency)} per ${formatFrequency(frequency || "monthly").toLowerCase()}`
            : "Enter a valid target amount, frequency and dates to calculate"}
        </p>
        <p className="mt-0.5 text-[9px] text-muted-foreground">
          Calculated automatically as target amount ÷ scheduled contributions
          between start and maturity, rounded up to the nearest ₦100. No debit
          occurs when this subscription is created.
        </p>
      </div>
    </div>
  );
}

function SafeboxFields({
  product,
  savingsAmount,
  setSavingsAmount,
  frequency,
  setFrequency,
  autoDepositTime,
  setAutoDepositTime,
  errors,
  customer,
}: {
  product: SafeboxProduct;
  savingsAmount: string;
  setSavingsAmount: (value: string) => void;
  frequency: SavingsFrequency | "";
  setFrequency: (value: SavingsFrequency) => void;
  autoDepositTime: string;
  setAutoDepositTime: (value: string) => void;
  errors: Record<string, string>;
  customer: Customer;
}) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="subscribe-safebox-amount">Savings amount (₦)</Label>
          <Input
            id="subscribe-safebox-amount"
            data-testid="subscribe-safebox-amount"
            type="number"
            min={product.minAmount}
            max={product.maxAmount}
            value={savingsAmount}
            onChange={(event) => setSavingsAmount(event.target.value)}
            placeholder={`${product.minAmount.toLocaleString("en-NG")} – ${product.maxAmount.toLocaleString("en-NG")}`}
            aria-invalid={Boolean(errors.savingsAmount)}
          />
          <p className="text-[9px] text-muted-foreground">
            Product limits: ₦{product.minAmount.toLocaleString("en-NG")} – ₦
            {product.maxAmount.toLocaleString("en-NG")}
          </p>
          <ErrorText message={errors.savingsAmount} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="subscribe-safebox-frequency">
            Savings frequency
          </Label>
          <Select
            id="subscribe-safebox-frequency"
            data-testid="subscribe-frequency"
            value={frequency}
            onChange={(event) =>
              setFrequency(event.target.value as SavingsFrequency)
            }
            aria-invalid={Boolean(errors.frequency)}
          >
            {product.frequencies.map((option) => (
              <option key={option} value={option}>
                {formatFrequency(option)}
              </option>
            ))}
          </Select>
          <p className="text-[9px] text-muted-foreground">
            Supported frequencies for {product.name} only.
          </p>
          <ErrorText message={errors.frequency} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="subscribe-auto-deposit-time">
            Auto deposit time (WAT)
          </Label>
          <Input
            id="subscribe-auto-deposit-time"
            data-testid="subscribe-auto-deposit-time"
            type="time"
            value={autoDepositTime}
            onChange={(event) => setAutoDepositTime(event.target.value)}
            aria-invalid={Boolean(errors.autoDepositTime)}
          />
          <ErrorText message={errors.autoDepositTime} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="subscribe-safebox-product">Safebox product</Label>
          <Input
            id="subscribe-safebox-product"
            value={product.name}
            readOnly
            disabled
          />
          <p className="text-[9px] text-muted-foreground">
            Interest: {product.interestRate}% p.a. · Breaking fee:{" "}
            {product.breakFeePct}%
          </p>
        </div>
      </div>
      <InlineNotice>
        <p>
          <span className="font-medium">Recurring deductions:</span> recurring
          deductions of the configured amount will be made from the customer&apos;s
          Main Balance ({customer.accountNumber}) at the selected frequency and
          auto-deposit time.{" "}
          <span className="font-medium">Withdrawal terms:</span>{" "}
          {product.withdrawalConditions}
        </p>
      </InlineNotice>
    </div>
  );
}

function SpendSaveFields({
  product,
  method,
  setMethod,
  percentage,
  setPercentage,
  fixedAmount,
  setFixedAmount,
  errors,
  customer,
}: {
  product: SpendSaveProduct;
  method: "percentage" | "fixed" | "";
  setMethod: (value: "percentage" | "fixed") => void;
  percentage: string;
  setPercentage: (value: string) => void;
  fixedAmount: string;
  setFixedAmount: (value: string) => void;
  errors: Record<string, string>;
  customer: Customer;
}) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="subscribe-method">Savings method</Label>
          <Select
            id="subscribe-method"
            data-testid="subscribe-method"
            value={method}
            onChange={(event) =>
              setMethod(event.target.value as "percentage" | "fixed")
            }
            aria-invalid={Boolean(errors.method)}
          >
            <option value="">Select method</option>
            {product.methods.includes("percentage") ? (
              <option value="percentage">Percentage-Based</option>
            ) : null}
            {product.methods.includes("fixed") ? (
              <option value="fixed">Fixed Amount</option>
            ) : null}
          </Select>
          <ErrorText message={errors.method} />
        </div>
        {method === "percentage" ? (
          <div className="space-y-1.5">
            <Label htmlFor="subscribe-percentage">Savings percentage (%)</Label>
            <Input
              id="subscribe-percentage"
              data-testid="subscribe-percentage"
              type="number"
              min={product.percentageMin}
              max={product.percentageMax}
              value={percentage}
              onChange={(event) => setPercentage(event.target.value)}
              placeholder={`${product.percentageMin} – ${product.percentageMax}`}
              aria-invalid={Boolean(errors.percentage)}
            />
            <p className="text-[9px] text-muted-foreground">
              Allowed range: {product.percentageMin}% – {product.percentageMax}%
            </p>
            <ErrorText message={errors.percentage} />
          </div>
        ) : null}
        {method === "fixed" ? (
          <div className="space-y-1.5">
            <Label htmlFor="subscribe-fixed-amount">Savings amount (₦)</Label>
            <Input
              id="subscribe-fixed-amount"
              data-testid="subscribe-fixed-amount"
              type="number"
              min={product.fixedMin}
              max={product.fixedMax}
              value={fixedAmount}
              onChange={(event) => setFixedAmount(event.target.value)}
              placeholder={`${product.fixedMin.toLocaleString("en-NG")} – ${product.fixedMax.toLocaleString("en-NG")}`}
              aria-invalid={Boolean(errors.fixedAmount)}
            />
            <p className="text-[9px] text-muted-foreground">
              Allowed range: ₦{product.fixedMin.toLocaleString("en-NG")} – ₦
              {product.fixedMax.toLocaleString("en-NG")}
            </p>
            <ErrorText message={errors.fixedAmount} />
          </div>
        ) : null}
      </div>
      <dl className="grid gap-2.5 rounded-lg border border-border bg-surface-sunken px-3 py-2.5 sm:grid-cols-2">
        <Field label="Funding source">
          Main Balance · {customer.accountNumber}
        </Field>
        <Field label="Destination">Spend & Save Wallet</Field>
        <Field label="Applies to">{product.appliesTo}</Field>
        <Field label="Withdrawal conditions">
          {product.withdrawalConditions}
        </Field>
      </dl>
      <InlineNotice>
        Savings are set aside automatically from eligible spending. Failed
        deductions do not reverse the original transaction and never increase
        savings. No debit occurs when this subscription is created.
      </InlineNotice>
    </div>
  );
}
