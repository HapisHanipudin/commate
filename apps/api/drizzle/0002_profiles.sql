-- Old rows hold keyword scores and embeddings from another model. Both are
-- derived data, and every profile is rebuilt on its next refresh.
DELETE FROM "skill_vectors";--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_username_unique";--> statement-breakpoint
DROP INDEX "embedding_cosine_idx";--> statement-breakpoint
ALTER TABLE "skill_vectors" ALTER COLUMN "embedding" SET DATA TYPE vector(1024);--> statement-breakpoint
ALTER TABLE "skill_vectors" ALTER COLUMN "embedding" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "avatar_url" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "skill_vectors" ADD COLUMN "profile" jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "skill_vectors" ADD COLUMN "role" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "name" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "is_demo" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "github_token" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "wakatime_token" text;