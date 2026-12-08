/**
 * Onan talks to PostgreSQL with hand-written SQL (see the migration for the schema), so TypeORM is
 * only used for its connection pool, transactions and migrations. This file holds the shared enums.
 */
export enum Role {
  BUYER = "BUYER",
  ADMIN = "ADMIN",
}

export enum OrderStatus {
  AWAITING_PAYMENT = "AWAITING_PAYMENT",
  PAID = "PAID",
  PROCESSING = "PROCESSING",
  SHIPPED = "SHIPPED",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

export enum PaymentStatus {
  PENDING = "PENDING",
  PAID = "PAID",
  EXPIRED = "EXPIRED",
  FAILED = "FAILED",
  CANCELLED = "CANCELLED",
}

export const ENTITIES: Function[] = [];
