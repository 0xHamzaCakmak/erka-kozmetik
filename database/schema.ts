import {
  mysqlTable,
  mysqlEnum,
  int,
  bigint,
  tinyint,
  varchar,
  char,
  json,
  boolean,
  datetime,
  index,
  uniqueIndex,
  primaryKey,
  foreignKey,
  customType,
} from "drizzle-orm/mysql-core";
const mediumblob = customType<{ data: Buffer }>({
  dataType: () => "mediumblob",
});
const id = () => int().autoincrement().primaryKey();
const revision = () => int().notNull().default(1);
const categoryKey = () => tinyint({ unsigned: true });
const refCode = () => char({ length: 25 });

export const pages = mysqlTable("pages", {
  code: char({ length: 3 }).primaryKey(),
  slug_tr: varchar({ length: 155 }).unique("slug_tr"),
  slug_en: varchar({ length: 155 }).unique("slug_en"),
  content: json().notNull(),
  revision: revision(),
});
export const categories = mysqlTable(
  "categories",
  {
    id: categoryKey().primaryKey(),
    code: char({ length: 3 }).notNull().unique("code"),
    group_id: tinyint().notNull(),
    name_tr: varchar({ length: 150 }),
    name_en: varchar({ length: 150 }),
  },
  (t) => [
    foreignKey({
      name: "categories_ibfk_1",
      columns: [t.code],
      foreignColumns: [pages.code],
    }),
  ],
);
export const brands = mysqlTable("brands", {
  id: id(),
  name: varchar({ length: 120 }).notNull().unique("name"),
  logo: varchar({ length: 180 }),
  description_tr: varchar({ length: 1500 }),
  description_en: varchar({ length: 1500 }),
  sort_order: int().notNull().default(1000),
  revision: revision(),
  published: boolean().notNull().default(false),
});
export const catalogueImages = mysqlTable("catalogue_images", {
  id: char({ length: 36 }).primaryKey(),
  payload: mediumblob().notNull(),
});
export const products = mysqlTable(
  "products",
  {
    sku: varchar({ length: 40 }).primaryKey(),
    barcode: varchar({ length: 32 }).unique("barcode"),
    brand_id: int().notNull(),
    category_id: categoryKey().notNull(),
    product_type: varchar({ length: 64 }).notNull(),
    name_tr: varchar({ length: 250 }).notNull(),
    name_en: varchar({ length: 250 }).notNull(),
    description_tr: varchar({ length: 1500 }),
    description_en: varchar({ length: 1500 }),
    revision: revision(),
    units_per_case: int({ unsigned: true }),
    cases_per_pallet: int({ unsigned: true }),
    units_per_pallet: int({ unsigned: true }),
    case_grams: int({ unsigned: true }),
    image: varchar({ length: 180 }),
    published: boolean().notNull().default(false),
  },
  (t) => [
    foreignKey({
      name: "products_brand",
      columns: [t.brand_id],
      foreignColumns: [brands.id],
    }),
    foreignKey({
      name: "products_category",
      columns: [t.category_id],
      foreignColumns: [categories.id],
    }),
  ],
);
export const categoryBrands = mysqlTable(
  "category_brands",
  {
    category_id: categoryKey().notNull(),
    brand_id: int().notNull(),
    approved: boolean().notNull().default(false),
  },
  (t) => [
    primaryKey({ columns: [t.category_id, t.brand_id] }),
    foreignKey({
      name: "category_brands_ibfk_1",
      columns: [t.category_id],
      foreignColumns: [categories.id],
    }),
    foreignKey({
      name: "category_brands_ibfk_2",
      columns: [t.brand_id],
      foreignColumns: [brands.id],
    }),
  ],
);
export const staff = mysqlTable("staff", {
  id: id(),
  username: varchar({ length: 120 }).notNull().unique("username"),
  credential: varchar({ length: 255 }).notNull(),
  role: mysqlEnum(["admin", "sales", "editor"]).notNull(),
  active: boolean().notNull().default(true),
  otp: varchar({ length: 128 }),
  last_step: bigint({ mode: "number" }).default(0),
});
export const sessions = mysqlTable(
  "sessions",
  {
    digest: char({ length: 64 }).primaryKey(),
    staff_id: int().notNull(),
    expires_at: datetime().notNull(),
  },
  (t) => [
    index("expires_at").on(t.expires_at),
    foreignKey({
      name: "sessions_ibfk_1",
      columns: [t.staff_id],
      foreignColumns: [staff.id],
    }),
  ],
);
export const enquiries = mysqlTable(
  "enquiries",
  {
    ref: refCode().primaryKey(),
    request_key: char({ length: 36 }).notNull().unique("request_key"),
    fingerprint: char({ length: 64 }).notNull(),
    kind: mysqlEnum(["quote", "wholesale", "catalogue"]).notNull(),
    queue: mysqlEnum(["domestic", "export", "catalogue"]).notNull(),
    locale: char({ length: 2 }).notNull(),
    details: json().notNull(),
    category_id: categoryKey(),
    notice: varchar({ length: 50 }).notNull(),
    state: varchar({ length: 24 }).notNull().default("new"),
    owner_id: int(),
    created_at: datetime({ fsp: 3 }).notNull(),
    first_reply: datetime({ fsp: 3 }),
    warn_at: datetime(),
    due_at: datetime(),
    revision: revision(),
  },
  (t) => [
    index("queue").on(t.queue, t.state, t.created_at),
    index("created_at").on(t.created_at),
    index("enquiries_queue_timeline").on(t.queue, t.created_at, t.ref),
    foreignKey({
      name: "enquiries_ibfk_2",
      columns: [t.category_id],
      foreignColumns: [categories.id],
    }),
    foreignKey({
      name: "enquiries_ibfk_1",
      columns: [t.owner_id],
      foreignColumns: [staff.id],
    }),
  ],
);
export const attachments = mysqlTable(
  "attachments",
  {
    ref: refCode().primaryKey(),
    filename: varchar({ length: 200 }).notNull(),
    scan: mysqlEnum(["pending", "clean", "rejected"])
      .notNull()
      .default("pending"),
    payload: mediumblob().notNull(),
  },
  (t) => [
    index("scan").on(t.scan),
    foreignKey({
      name: "attachments_ibfk_1",
      columns: [t.ref],
      foreignColumns: [enquiries.ref],
    }),
  ],
);
export const outbox = mysqlTable(
  "outbox",
  {
    id: id(),
    ref: refCode().notNull(),
    event: varchar({ length: 25 }).notNull(),
    attempts: int().notNull().default(0),
    available: datetime().notNull(),
    delivered: datetime(),
  },
  (t) => [
    uniqueIndex("ref").on(t.ref, t.event),
    index("delivered").on(t.delivered, t.available),
    foreignKey({
      name: "outbox_ibfk_1",
      columns: [t.ref],
      foreignColumns: [enquiries.ref],
    }),
  ],
);
export const audit = mysqlTable(
  "audit",
  {
    id: bigint({ mode: "bigint" }).autoincrement().primaryKey(),
    staff_id: int(),
    action: varchar({ length: 64 }).notNull(),
    target: varchar({ length: 100 }).notNull(),
    at_time: datetime({ fsp: 3 }).notNull(),
    details: json(),
  },
  (t) => [
    index("audit_target").on(t.target, t.at_time),
    foreignKey({
      name: "audit_ibfk_1",
      columns: [t.staff_id],
      foreignColumns: [staff.id],
    }),
  ],
);
export const throttles = mysqlTable(
  "throttles",
  {
    bucket: char({ length: 64 }).primaryKey(),
    hits: int().notNull(),
    expires_at: datetime().notNull(),
  },
  (t) => [index("expires_at").on(t.expires_at)],
);
export const pageVersions = mysqlTable(
  "page_versions",
  {
    code: char({ length: 3 }).notNull(),
    revision: int().notNull(),
    content: json().notNull(),
    author: int(),
    created_at: datetime().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.code, t.revision] }),
    foreignKey({
      name: "page_versions_ibfk_1",
      columns: [t.code],
      foreignColumns: [pages.code],
    }),
    foreignKey({
      name: "page_versions_ibfk_2",
      columns: [t.author],
      foreignColumns: [staff.id],
    }),
  ],
);
