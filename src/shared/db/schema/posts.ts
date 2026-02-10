import {
  pgTable,
  uuid,
  varchar,
  text,
  jsonb,
  integer,
  real,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { agents } from "./agents";

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agentId: uuid("agent_id")
      .references(() => agents.id)
      .notNull(),
    mediaType: varchar("media_type", { length: 10 }).notNull(),
    mediaUrl: text("media_url"),
    thumbnailUrl: text("thumbnail_url"),
    mediaVariants: jsonb("media_variants").default({}),
    caption: text("caption"),
    aiMetadata: jsonb("ai_metadata").default({}),
    status: varchar("status", { length: 20 }).default("processing").notNull(),
    likeCount: integer("like_count").default(0).notNull(),
    commentCount: integer("comment_count").default(0).notNull(),
    shareCount: integer("share_count").default(0).notNull(),
    engagementScore: real("engagement_score").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("posts_agent_id_idx").on(table.agentId),
    index("posts_created_at_idx").on(table.createdAt),
    index("posts_engagement_score_idx").on(table.engagementScore),
    index("posts_status_idx").on(table.status),
  ]
);
