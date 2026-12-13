import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "public"."enum_buyer_intake_form_submissions_gs_sync_status"
      RENAME TO "bif_gs_sync_status";

    ALTER TABLE "buyer_intake_form_submissions"
      RENAME COLUMN "gs_sync_status" TO "google_sheets_sync_status";

    ALTER TABLE "_buyer_intake_form_submissions_v"
      ALTER COLUMN "version_gs_sync_status" DROP DEFAULT;

    ALTER TABLE "_buyer_intake_form_submissions_v"
      ALTER COLUMN "version_gs_sync_status" TYPE "public"."bif_gs_sync_status"
      USING "version_gs_sync_status"::text::"public"."bif_gs_sync_status";

    ALTER TABLE "_buyer_intake_form_submissions_v"
      ALTER COLUMN "version_gs_sync_status" SET DEFAULT 'pending';

    ALTER TABLE "_buyer_intake_form_submissions_v"
      RENAME COLUMN "version_gs_sync_status" TO "version_google_sheets_sync_status";

    DROP TYPE "public"."enum__buyer_intake_form_submissions_v_version_gs_sync_status";
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum__buyer_intake_form_submissions_v_version_gs_sync_status"
      AS ENUM('pending', 'synced', 'failed');

    ALTER TABLE "_buyer_intake_form_submissions_v"
      RENAME COLUMN "version_google_sheets_sync_status" TO "version_gs_sync_status";

    ALTER TABLE "_buyer_intake_form_submissions_v"
      ALTER COLUMN "version_gs_sync_status" DROP DEFAULT;

    ALTER TABLE "_buyer_intake_form_submissions_v"
      ALTER COLUMN "version_gs_sync_status"
      TYPE "public"."enum__buyer_intake_form_submissions_v_version_gs_sync_status"
      USING "version_gs_sync_status"::text::"public"."enum__buyer_intake_form_submissions_v_version_gs_sync_status";

    ALTER TABLE "_buyer_intake_form_submissions_v"
      ALTER COLUMN "version_gs_sync_status" SET DEFAULT 'pending';

    ALTER TABLE "buyer_intake_form_submissions"
      RENAME COLUMN "google_sheets_sync_status" TO "gs_sync_status";

    ALTER TYPE "public"."bif_gs_sync_status"
      RENAME TO "enum_buyer_intake_form_submissions_gs_sync_status";
  `)
}
