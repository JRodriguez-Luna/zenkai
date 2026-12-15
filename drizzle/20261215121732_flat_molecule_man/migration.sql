CREATE TYPE "team_position" AS ENUM('battle', 'support');--> statement-breakpoint
CREATE TYPE "team_side" AS ENUM('ally', 'enemy');--> statement-breakpoint
CREATE TABLE "team" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "team_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"leader_character_id" text NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "team_member" (
	"team_id" integer,
	"side" "team_side" DEFAULT 'ally'::"team_side",
	"slot" integer,
	"position" "team_position" NOT NULL,
	"character_id" text NOT NULL,
	"z_ability_level" integer NOT NULL,
	CONSTRAINT "team_member_pkey" PRIMARY KEY("team_id","side","slot")
);
--> statement-breakpoint
CREATE INDEX "team_user_id_idx" ON "team" ("user_id");--> statement-breakpoint
ALTER TABLE "team" ADD CONSTRAINT "team_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "team" ADD CONSTRAINT "team_leader_character_id_character_id_fkey" FOREIGN KEY ("leader_character_id") REFERENCES "character"("id");--> statement-breakpoint
ALTER TABLE "team_member" ADD CONSTRAINT "team_member_team_id_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "team"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "team_member" ADD CONSTRAINT "team_member_character_id_character_id_fkey" FOREIGN KEY ("character_id") REFERENCES "character"("id");