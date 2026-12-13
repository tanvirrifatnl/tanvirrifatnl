import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_buyer_intake_form_submissions_gs_sync_status"
      AS ENUM('pending', 'synced', 'failed');
    CREATE TYPE "public"."enum__buyer_intake_form_submissions_v_version_gs_sync_status"
      AS ENUM('pending', 'synced', 'failed');

    ALTER TABLE "buyer_intake_form_submissions"
      ADD COLUMN "gs_sync_status" "enum_buyer_intake_form_submissions_gs_sync_status" DEFAULT 'pending',
      ADD COLUMN "google_sheets_synced_at" timestamp(3) with time zone,
      ADD COLUMN "google_sheets_sync_attempts" numeric DEFAULT 0,
      ADD COLUMN "google_sheets_sync_error" varchar;

    ALTER TABLE "_buyer_intake_form_submissions_v"
      ADD COLUMN "version_gs_sync_status" "enum__buyer_intake_form_submissions_v_version_gs_sync_status" DEFAULT 'pending',
      ADD COLUMN "version_google_sheets_synced_at" timestamp(3) with time zone,
      ADD COLUMN "version_google_sheets_sync_attempts" numeric DEFAULT 0,
      ADD COLUMN "version_google_sheets_sync_error" varchar;

    UPDATE "buyer_intake_form_submissions" SET "consent" = true;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "buyer_intake_form_submissions"
      DROP COLUMN "gs_sync_status",
      DROP COLUMN "google_sheets_synced_at",
      DROP COLUMN "google_sheets_sync_attempts",
      DROP COLUMN "google_sheets_sync_error";

    ALTER TABLE "_buyer_intake_form_submissions_v"
      DROP COLUMN "version_gs_sync_status",
      DROP COLUMN "version_google_sheets_synced_at",
      DROP COLUMN "version_google_sheets_sync_attempts",
      DROP COLUMN "version_google_sheets_sync_error";

    DROP TYPE "public"."enum_buyer_intake_form_submissions_gs_sync_status";
    DROP TYPE "public"."enum__buyer_intake_form_submissions_v_version_gs_sync_status";
  `)
}
