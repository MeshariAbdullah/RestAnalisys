DO $$ BEGIN
  CREATE TYPE "notification_channel" AS ENUM ('in_app', 'email', 'sms');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "notifications" (
  "id" bigserial PRIMARY KEY NOT NULL,
  "user_id" integer NOT NULL REFERENCES "users"("id"),
  "type" text NOT NULL,
  "title" text NOT NULL,
  "body" text NOT NULL,
  "channel" "notification_channel" NOT NULL DEFAULT 'in_app',
  "entity_type" text,
  "entity_id" integer,
  "is_read" boolean NOT NULL DEFAULT false,
  "read_at" timestamp,
  "metadata_json" jsonb,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "notifications_user_idx" ON "notifications" ("user_id");
CREATE INDEX IF NOT EXISTS "notifications_user_unread_idx" ON "notifications" ("user_id", "is_read");
