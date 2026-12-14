import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "spaces" ADD COLUMN IF NOT EXISTS "cover_image_id" integer;
    DO $$ BEGIN
      ALTER TABLE "spaces" ADD CONSTRAINT "spaces_cover_image_id_media_id_fk"
        FOREIGN KEY ("cover_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN null;
    END $$;
    CREATE INDEX IF NOT EXISTS "spaces_cover_image_idx" ON "spaces" USING btree ("cover_image_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "spaces" DROP CONSTRAINT IF EXISTS "spaces_cover_image_id_media_id_fk";
    DROP INDEX IF EXISTS "spaces_cover_image_idx";
    ALTER TABLE "spaces" DROP COLUMN IF EXISTS "cover_image_id";
  `)
}
