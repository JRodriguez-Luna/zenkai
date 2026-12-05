CREATE TYPE "element" AS ENUM('RED', 'YEL', 'PUR', 'GRN', 'BLU', 'LGT', 'DRK');--> statement-breakpoint
CREATE TYPE "rarity" AS ENUM('HERO', 'EXTREME', 'SPARKING', 'ULTRA');--> statement-breakpoint
CREATE TYPE "scrape_run_status" AS ENUM('running', 'succeeded', 'failed');--> statement-breakpoint
CREATE TYPE "tag_kind" AS ENUM('tag', 'episode', 'element');--> statement-breakpoint
CREATE TABLE "character" (
	"id" text PRIMARY KEY,
	"slug" text NOT NULL UNIQUE,
	"name" text NOT NULL,
	"rarity" "rarity" NOT NULL,
	"is_legends_limited" boolean DEFAULT false NOT NULL,
	"element" "element" NOT NULL,
	"episode" text NOT NULL,
	"z_ability" jsonb NOT NULL,
	"abilities" jsonb NOT NULL,
	"image_url" text,
	"source_url" text NOT NULL,
	"content_hash" text NOT NULL,
	"released_at" date,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "character_tag" (
	"character_id" text,
	"tag_id" integer,
	CONSTRAINT "character_tag_pkey" PRIMARY KEY("character_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "scrape_run" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "scrape_run_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"status" "scrape_run_status" DEFAULT 'running'::"scrape_run_status" NOT NULL,
	"added_count" integer DEFAULT 0 NOT NULL,
	"updated_count" integer DEFAULT 0 NOT NULL,
	"skipped_count" integer DEFAULT 0 NOT NULL,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "tag" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "tag_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"kind" "tag_kind" NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "tag_kind_name_unique" UNIQUE("kind","name")
);
--> statement-breakpoint
ALTER TABLE "character_tag" ADD CONSTRAINT "character_tag_character_id_character_id_fkey" FOREIGN KEY ("character_id") REFERENCES "character"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "character_tag" ADD CONSTRAINT "character_tag_tag_id_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tag"("id") ON DELETE CASCADE;