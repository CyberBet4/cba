"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  SectionCard,
  SideDrawer,
  textareaClass,
} from "@/features/customer-details/components/shared";
import { formatFrequency } from "@/features/customer-details/lib/format";
import type {
  ProductStatus,
  SavingsFrequency,
  SavingsFundingMethod,
  SavingsInterestPayout,
  SavingsProduct,
  SavingsProductReviewStatus,
  SavingsProductType,
} from "@/features/customer-details/types";

const FREQUENCIES: SavingsFrequency[] = ["daily", "weekly", "monthly"];

const TYPE_LABELS: Record<SavingsProductType, string> = {
  target: "Target Savings",
  safebox: "Safebox",
  "spend-save": "Spend & Save",
};

const PAYOUT_OPTIONS: Record<
  SavingsProductType,
  Array<{ value: SavingsInterestPayout; label: string }>
> = {
  target: [
    { value: "at-maturity", label: "At maturity" },
    { value: "monthly", label: "Monthly" },
    { value: "quarterly", label: "Quarterly" },
  ],
  safebox: [
    { value: "monthly", label: "Monthly" },
    { value: "quarterly", label: "Quarterly" },
    { value: "at-maturity", label: "At maturity" },
  ],
  "spend-save": [
    { value: "monthly", label: "Monthly" },
    { value: "quarterly", label: "Quarterly" },
    { value: "none", label: "None" },
  ],
};

const DEFAULT_PAYOUT: Record<SavingsProductType, SavingsInterestPayout> = {
  target: "at-maturity",
  safebox: "monthly",
  "spend-save": "monthly",
};

export function NewSavingsProductDrawer({
  administrator,
  existingProducts,
  onClose,
  onSubmit,
}: {
  administrator: string;
  existingProducts: SavingsProduct[];
  onClose: () => void;
  onSubmit: (product: SavingsProduct) => { ok: boolean; error?: string };
}) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [type, setType] = useState<SavingsProductType>("target");
  const [description, setDescription] = useState("");
  const [interestRate, setInterestRate] = useState("10");
  const [interestPayout, setInterestPayout] =
    useState<SavingsInterestPayout>("at-maturity");
  const [minAmount, setMinAmount] = useState("1000");
  const [maxAmount, setMaxAmount] = useState("1000000");
  const [frequencies, setFrequencies] = useState<SavingsFrequency[]>([
    "monthly",
  ]);
  const [minDuration, setMinDuration] = useState("1");
  const [maxDuration, setMaxDuration] = useState("12");
  const [withdrawalConditions, setWithdrawalConditions] = useState("");
  const [fundingModes, setFundingModes] = useState<SavingsFundingMethod[]>([
    "automatic",
    "manual",
  ]);
  const [reviewStatus, setReviewStatus] =
    useState<SavingsProductReviewStatus>("draft");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  function handleTypeChange(nextType: SavingsProductType) {
    setType(nextType);
    setInterestPayout(DEFAULT_PAYOUT[nextType]);
    setErrors({});
    setSubmitError(null);
    if (nextType === "spend-save") {
      setMinAmount("500");
      setMaxAmount("50000");
      setFundingModes(["automatic"]);
    } else {
      setMinAmount("1000");
      setMaxAmount("1000000");
      if (nextType === "safebox") setFundingModes(["automatic"]);
      else setFundingModes(["automatic", "manual"]);
      if (frequencies.length === 0) setFrequencies(["monthly"]);
    }
  }

  function toggleFrequency(value: SavingsFrequency, checked: boolean) {
    setFrequencies((current) =>
      checked
        ? [...new Set([...current, value])]
        : current.filter((entry) => entry !== value),
    );
    setErrors((current) => ({ ...current, frequencies: "" }));
  }

  function toggleFunding(value: SavingsFundingMethod, checked: boolean) {
    setFundingModes((current) =>
      checked
        ? [...new Set([...current, value])]
        : current.filter((entry) => entry !== value),
    );
    setErrors((current) => ({ ...current, fundingModes: "" }));
  }

  function validate() {
    const next: Record<string, string> = {};
    const trimmedName = name.trim();
    const normalizedCode = code.trim().toUpperCase();
    if (!trimmedName) next.name = "Enter a product name.";
    if (!normalizedCode) {
      next.code = "Enter a product code.";
    } else if (!/^[A-Z0-9-]{3,12}$/.test(normalizedCode)) {
      next.code = "Use 3–12 letters, numbers or hyphens.";
    } else if (
      existingProducts.some(
        (product) => product.code.toUpperCase() === normalizedCode,
      )
    ) {
      next.code = "A product with this code already exists.";
    }
    if (!description.trim()) next.description = "Enter a description.";
    const rate = Number(interestRate);
    if (!interestRate || !Number.isFinite(rate) || rate < 0 || rate > 100) {
      next.interestRate = "Enter a rate between 0 and 100.";
    }
    const min = Number(minAmount);
    const max = Number(maxAmount);
    if (!minAmount || !Number.isFinite(min) || min <= 0) {
      next.minAmount = "Enter a valid minimum contribution.";
    }
    if (!maxAmount || !Number.isFinite(max) || max <= 0) {
      next.maxAmount = "Enter a valid maximum contribution.";
    } else if (min > 0 && max < min) {
      next.maxAmount = "Maximum must be at least the minimum.";
    }
    if (type !== "spend-save" && frequencies.length === 0) {
      next.frequencies = "Select at least one contribution frequency.";
    }
    if (type === "target") {
      const minMonths = Number(minDuration);
      const maxMonths = Number(maxDuration);
      if (!minDuration || !Number.isInteger(minMonths) || minMonths < 1) {
        next.minDuration = "Enter at least 1 month.";
      }
      if (!maxDuration || !Number.isInteger(maxMonths) || maxMonths < 1) {
        next.maxDuration = "Enter at least 1 month.";
      } else if (minMonths >= 1 && maxMonths < minMonths) {
        next.maxDuration = "Maximum must be at least the minimum.";
      }
    }
    if (!withdrawalConditions.trim()) {
      next.withdrawalConditions = "Enter the withdrawal policy.";
    }
    if (fundingModes.length === 0) {
      next.fundingModes = "Select at least one funding method.";
    }
    return { errors: next, normalizedCode, rate, min, max };
  }

  function handleSubmit(requestClose: () => void) {
    const result = validate();
    setErrors(result.errors);
    if (Object.keys(result.errors).length > 0) return;
    const normalizedCode = result.normalizedCode;
    const slug = normalizedCode.toLowerCase();
    const now = new Date().toISOString();
    const status: ProductStatus =
      reviewStatus === "approved" ? "active" : "inactive";
    const base = {
      id: `${type}-${slug}`,
      code: normalizedCode,
      name: name.trim(),
      type,
      status,
      reviewStatus,
      currency: "NGN",
      description: description.trim(),
      interestRate: result.rate,
      interestPayout,
      withdrawalConditions: withdrawalConditions.trim(),
      fundingModes,
      updatedAt: now,
      updatedBy: administrator,
    };
    let product: SavingsProduct;
    if (type === "target") {
      product = {
        ...base,
        type: "target",
        minAmount: result.min,
        maxAmount: result.max,
        frequencies,
        minDurationMonths: Number(minDuration),
        maxDurationMonths: Number(maxDuration),
        categories: [
          "Rent",
          "Education",
          "Travel",
          "Emergency",
          "Business",
          "Vehicle",
          "Other",
        ],
        autoContributionSupported: fundingModes.includes("automatic"),
        earlyWithdrawalFeePct: 1,
        forfeitsAccruedInterestOnEarlyWithdrawal: true,
      };
    } else if (type === "safebox") {
      product = {
        ...base,
        type: "safebox",
        minAmount: result.min,
        maxAmount: result.max,
        frequencies,
        breakFeePct: 1,
        forfeitsAccruedInterestOnBreak: true,
      };
    } else {
      product = {
        ...base,
        type: "spend-save",
        methods: ["percentage", "fixed"],
        percentageMin: 5,
        percentageMax: 30,
        fixedMin: result.min,
        fixedMax: result.max,
        appliesTo: "Eligible card purchases, transfers and bill payments",
      };
    }
    const submitResult = onSubmit(product);
    if (!submitResult.ok) {
      setSubmitError(submitResult.error ?? "The product could not be created.");
      return;
    }
    requestClose();
  }

  return (
    <SideDrawer
      title="New product"
      description="Configure a savings product for the illustrative catalogue."
      onClose={onClose}
      testId="new-product-drawer"
      contentTestId="new-product-content"
      footer={(requestClose) => (
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={requestClose}
            data-testid="new-product-cancel"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => handleSubmit(requestClose)}
            data-testid="new-product-submit"
          >
            Create Product
          </Button>
        </div>
      )}
    >
      <div className="space-y-4">
        <SectionCard title="Product details">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="new-product-name">Product name</Label>
              <Input
                id="new-product-name"
                data-testid="new-product-name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setSubmitError(null);
                }}
                placeholder="e.g. Rent Target Plan"
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name ? (
                <p
                  className="text-[10px] font-medium text-destructive"
                  role="alert"
                  data-testid="new-product-name-error"
                >
                  {errors.name}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-product-code">Product code</Label>
              <Input
                id="new-product-code"
                data-testid="new-product-code"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.toUpperCase());
                  setSubmitError(null);
                }}
                placeholder="e.g. TGT-RENT"
                aria-invalid={Boolean(errors.code)}
              />
              {errors.code ? (
                <p
                  className="text-[10px] font-medium text-destructive"
                  role="alert"
                  data-testid="new-product-code-error"
                >
                  {errors.code}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-product-type">Product type</Label>
              <Select
                id="new-product-type"
                data-testid="new-product-type"
                value={type}
                onChange={(event) =>
                  handleTypeChange(event.target.value as SavingsProductType)
                }
              >
                {Object.entries(TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="new-product-description">Description</Label>
              <textarea
                id="new-product-description"
                data-testid="new-product-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe how this product works."
                className={textareaClass}
                aria-invalid={Boolean(errors.description)}
              />
              {errors.description ? (
                <p
                  className="text-[10px] font-medium text-destructive"
                  role="alert"
                  data-testid="new-product-description-error"
                >
                  {errors.description}
                </p>
              ) : null}
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Interest and contributions">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="new-product-rate">Interest rate (%)</Label>
              <Input
                id="new-product-rate"
                data-testid="new-product-rate"
                type="number"
                min={0}
                max={100}
                step="0.1"
                value={interestRate}
                onChange={(event) => setInterestRate(event.target.value)}
                aria-invalid={Boolean(errors.interestRate)}
              />
              {errors.interestRate ? (
                <p
                  className="text-[10px] font-medium text-destructive"
                  role="alert"
                  data-testid="new-product-rate-error"
                >
                  {errors.interestRate}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-product-payout">Interest payout</Label>
              <Select
                id="new-product-payout"
                data-testid="new-product-payout"
                value={interestPayout}
                onChange={(event) =>
                  setInterestPayout(event.target.value as SavingsInterestPayout)
                }
              >
                {PAYOUT_OPTIONS[type].map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-product-min">Minimum contribution (₦)</Label>
              <Input
                id="new-product-min"
                data-testid="new-product-min"
                type="number"
                min={0}
                value={minAmount}
                onChange={(event) => setMinAmount(event.target.value)}
                aria-invalid={Boolean(errors.minAmount)}
              />
              {errors.minAmount ? (
                <p
                  className="text-[10px] font-medium text-destructive"
                  role="alert"
                  data-testid="new-product-min-error"
                >
                  {errors.minAmount}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-product-max">Maximum contribution (₦)</Label>
              <Input
                id="new-product-max"
                data-testid="new-product-max"
                type="number"
                min={0}
                value={maxAmount}
                onChange={(event) => setMaxAmount(event.target.value)}
                aria-invalid={Boolean(errors.maxAmount)}
              />
              {errors.maxAmount ? (
                <p
                  className="text-[10px] font-medium text-destructive"
                  role="alert"
                  data-testid="new-product-max-error"
                >
                  {errors.maxAmount}
                </p>
              ) : null}
            </div>
            {type !== "spend-save" ? (
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Contribution frequency</Label>
                <div className="flex flex-wrap gap-3">
                  {FREQUENCIES.map((frequency) => (
                    <label
                      key={frequency}
                      className="inline-flex items-center gap-2 text-[11px] text-foreground"
                    >
                      <Checkbox
                        data-testid={`new-product-frequency-${frequency}`}
                        checked={frequencies.includes(frequency)}
                        onCheckedChange={(checked) =>
                          toggleFrequency(frequency, checked === true)
                        }
                      />
                      {formatFrequency(frequency)}
                    </label>
                  ))}
                </div>
                {errors.frequencies ? (
                  <p
                    className="text-[10px] font-medium text-destructive"
                    role="alert"
                    data-testid="new-product-frequencies-error"
                  >
                    {errors.frequencies}
                  </p>
                ) : null}
              </div>
            ) : null}
            {type === "target" ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="new-product-min-duration">
                    Minimum lock-in (months)
                  </Label>
                  <Input
                    id="new-product-min-duration"
                    data-testid="new-product-min-duration"
                    type="number"
                    min={1}
                    value={minDuration}
                    onChange={(event) => setMinDuration(event.target.value)}
                    aria-invalid={Boolean(errors.minDuration)}
                  />
                  {errors.minDuration ? (
                    <p
                      className="text-[10px] font-medium text-destructive"
                      role="alert"
                      data-testid="new-product-min-duration-error"
                    >
                      {errors.minDuration}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-product-max-duration">
                    Maximum lock-in (months)
                  </Label>
                  <Input
                    id="new-product-max-duration"
                    data-testid="new-product-max-duration"
                    type="number"
                    min={1}
                    value={maxDuration}
                    onChange={(event) => setMaxDuration(event.target.value)}
                    aria-invalid={Boolean(errors.maxDuration)}
                  />
                  {errors.maxDuration ? (
                    <p
                      className="text-[10px] font-medium text-destructive"
                      role="alert"
                      data-testid="new-product-max-duration-error"
                    >
                      {errors.maxDuration}
                    </p>
                  ) : null}
                </div>
              </>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard title="Rules and availability">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="new-product-withdrawal">Withdrawal policy</Label>
              <textarea
                id="new-product-withdrawal"
                data-testid="new-product-withdrawal"
                value={withdrawalConditions}
                onChange={(event) =>
                  setWithdrawalConditions(event.target.value)
                }
                placeholder="Explain withdrawal terms for this product."
                className={textareaClass}
                aria-invalid={Boolean(errors.withdrawalConditions)}
              />
              {errors.withdrawalConditions ? (
                <p
                  className="text-[10px] font-medium text-destructive"
                  role="alert"
                  data-testid="new-product-withdrawal-error"
                >
                  {errors.withdrawalConditions}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label>Funding support</Label>
              <div className="flex flex-wrap gap-3">
                {(["automatic", "manual"] as SavingsFundingMethod[]).map(
                  (method) => (
                    <label
                      key={method}
                      className="inline-flex items-center gap-2 text-[11px] text-foreground"
                    >
                      <Checkbox
                        data-testid={`new-product-funding-${method}`}
                        checked={fundingModes.includes(method)}
                        onCheckedChange={(checked) =>
                          toggleFunding(method, checked === true)
                        }
                      />
                      {method === "automatic" ? "Automatic" : "Manual"}
                    </label>
                  ),
                )}
              </div>
              {errors.fundingModes ? (
                <p
                  className="text-[10px] font-medium text-destructive"
                  role="alert"
                  data-testid="new-product-funding-error"
                >
                  {errors.fundingModes}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-product-status">Product status</Label>
              <Select
                id="new-product-status"
                data-testid="new-product-status"
                value={reviewStatus}
                onChange={(event) =>
                  setReviewStatus(
                    event.target.value as SavingsProductReviewStatus,
                  )
                }
              >
                <option value="draft">Draft</option>
                <option value="pending-review">Pending Review</option>
                <option value="approved">Approved</option>
              </Select>
            </div>
          </div>
        </SectionCard>

        {submitError ? (
          <p
            className="text-[10px] font-medium text-destructive"
            role="alert"
            data-testid="new-product-error"
          >
            {submitError}
          </p>
        ) : null}
      </div>
    </SideDrawer>
  );
}
