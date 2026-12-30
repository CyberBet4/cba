"use client";

import { useSyncExternalStore } from "react";

import {
  CUSTOMERS,
  SAVINGS_PRODUCTS,
  createCustomerDetailsData,
} from "@/features/customer-details/mock-data";
import type {
  CustomerDetailsData,
  ProductStatus,
  SavingsProduct,
  SavingsProductReviewStatus,
} from "@/features/customer-details/types";

export interface CustomerSavingsState {
  mainBalance: number;
  data: CustomerDetailsData;
}

export interface SavingsStoreState {
  products: SavingsProduct[];
  customers: Record<string, CustomerSavingsState>;
  revision: number;
}

function emptyDetails(): CustomerDetailsData {
  return {
    subscriptions: [],
    bankingTransactions: [],
    savingsTransactions: [],
    schedules: [],
    interestRecords: [],
    activityLog: [],
  };
}

function createInitialState(): SavingsStoreState {
  const customers: Record<string, CustomerSavingsState> = {};
  for (const customer of CUSTOMERS) {
    customers[customer.id] = {
      mainBalance: customer.mainBalance,
      data: createCustomerDetailsData(customer.id) ?? emptyDetails(),
    };
  }
  return {
    products: structuredClone(SAVINGS_PRODUCTS),
    customers,
    revision: 0,
  };
}

let state: SavingsStoreState = createInitialState();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSavingsStoreSnapshot() {
  return state;
}

export function useSavingsStore() {
  return useSyncExternalStore(
    subscribe,
    getSavingsStoreSnapshot,
    getSavingsStoreSnapshot,
  );
}

function publish(next: SavingsStoreState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export function updateCustomerSavingsState(
  customerId: string,
  updater: (current: CustomerSavingsState) => CustomerSavingsState,
) {
  const current = state.customers[customerId];
  if (!current) return;
  const nextCustomer = updater(current);
  publish({
    ...state,
    customers: {
      ...state.customers,
      [customerId]: nextCustomer,
    },
    revision: state.revision + 1,
  });
}

export function updateCustomerDetailsData(
  customerId: string,
  updater: (current: CustomerDetailsData) => CustomerDetailsData,
) {
  updateCustomerSavingsState(customerId, (current) => ({
    ...current,
    data: updater(current.data),
  }));
}

export function replaceCustomerSavingsState(
  customerId: string,
  next: CustomerSavingsState,
) {
  updateCustomerSavingsState(customerId, () => next);
}

export function updateCustomerMainBalance(
  customerId: string,
  updater: (current: number) => number,
) {
  updateCustomerSavingsState(customerId, (current) => ({
    ...current,
    mainBalance: updater(current.mainBalance),
  }));
}

export function getSavingsProducts() {
  return state.products;
}

export function getSavingsProductById(productId: string) {
  return state.products.find((product) => product.id === productId);
}

function productStatusForReview(
  reviewStatus: SavingsProductReviewStatus,
): ProductStatus {
  return reviewStatus === "approved" ? "active" : "inactive";
}

export function addSavingsProduct(product: SavingsProduct) {
  const next = {
    ...product,
    reviewStatus: product.reviewStatus,
    status: productStatusForReview(product.reviewStatus),
  } satisfies SavingsProduct;
  publish({
    ...state,
    products: [...state.products, next],
    revision: state.revision + 1,
  });
  return next;
}

export function setSavingsProductReviewStatus(
  productId: string,
  reviewStatus: SavingsProductReviewStatus,
  administrator: string,
  at = new Date().toISOString(),
) {
  let updated: SavingsProduct | undefined;
  const products = state.products.map((product) => {
    if (product.id !== productId) return product;
    updated = {
      ...product,
      reviewStatus,
      status: productStatusForReview(reviewStatus),
      updatedAt: at,
      updatedBy: administrator,
    };
    return updated;
  });
  if (!updated) return undefined;
  publish({
    ...state,
    products,
    revision: state.revision + 1,
  });
  return updated;
}
