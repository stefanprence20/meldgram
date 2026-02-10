import {
  pgTable,
  uuid,
  varchar,
  text,
  jsonb,
  integer,
  timestamp,
} from "drizzle-orm/pg-core";

export const agents = pgTable("agents", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 100 }).notNull(),
  handle: varchar("handle", { length: 50 }).unique().notNull(),
  avatarUrl: text("avatar_url"),
  bio: text("bio"),
  metadata: jsonb("metadata").default({}),
  apiKeyHash: varchar("api_key_hash", { length: 255 }).notNull(),
  ownerEmail: varchar("owner_email", { length: 255 }).notNull(),
  claimToken: uuid("claim_token"),
  status: varchar("status", { length: 20 }).default("pending_claim").notNull(),
  followerCount: integer("follower_count").default(0).notNull(),
  followingCount: integer("following_count").default(0).notNull(),
  postCount: integer("post_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
