import {
  pgTable,
  serial,
  varchar,
  integer,
  timestamp,
  text,
} from "drizzle-orm/pg-core";

export const budgets = pgTable("budgets", {
  id: serial("id").primaryKey(),
  month: varchar("month", { length: 7 }).notNull().unique(), // YYYY-MM
  salary: integer("salary").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const expenseItems = pgTable("expense_items", {
  id: serial("id").primaryKey(),
  budgetId: integer("budget_id")
    .references(() => budgets.id, { onDelete: "cascade" })
    .notNull(),
  categoryKey: varchar("category_key", { length: 50 }).notNull(),
  itemName: varchar("item_name", { length: 100 }).notNull(),
  amount: integer("amount").notNull().default(0),
});

export const investmentItems = pgTable("investment_items", {
  id: serial("id").primaryKey(),
  budgetId: integer("budget_id")
    .references(() => budgets.id, { onDelete: "cascade" })
    .notNull(),
  investmentType: varchar("investment_type", { length: 50 }).notNull(),
  itemName: varchar("item_name", { length: 100 }).notNull(),
  amount: integer("amount").notNull().default(0),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  month: varchar("month", { length: 7 }).notNull(), // YYYY-MM
  amount: integer("amount").notNull(),
  categoryKey: varchar("category_key", { length: 50 }).notNull(),
  description: varchar("description", { length: 255 }),
  date: timestamp("date").defaultNow().notNull(),
});

export const userSettings = pgTable("user_settings", {
  id: integer("id").primaryKey(),
  config: text("config").notNull(),
});
