import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TYPE "public"."enum_contact_submissions_source" AS ENUM('manual', 'bif_follow_up_click');
  ALTER TABLE "contact_submissions" ADD COLUMN "source" "enum_contact_submissions_source" DEFAULT 'manual';
  ALTER TABLE "contact_submissions" ADD COLUMN "buyer_intake_form_submission_id" integer;
  ALTER TABLE "contact_submissions" ADD COLUMN "follow_up_email_index" numeric;
  ALTER TABLE "contact_submissions" ADD CONSTRAINT "contact_submissions_buyer_intake_form_submission_id_buyer_intake_form_submissions_id_fk" FOREIGN KEY ("buyer_intake_form_submission_id") REFERENCES "public"."buyer_intake_form_submissions"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "contact_submissions_source_idx" ON "contact_submissions" USING btree ("source");
  CREATE INDEX "contact_submissions_buyer_intake_form_submission_idx" ON "contact_submissions" USING btree ("buyer_intake_form_submission_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP INDEX "public"."contact_submissions_source_idx";
  DROP INDEX "public"."contact_submissions_buyer_intake_form_submission_idx";
  ALTER TABLE "contact_submissions" DROP CONSTRAINT "contact_submissions_buyer_intake_form_submission_id_buyer_intake_form_submissions_id_fk";
  ALTER TABLE "contact_submissions" DROP COLUMN "source";
  ALTER TABLE "contact_submissions" DROP COLUMN "buyer_intake_form_submission_id";
  ALTER TABLE "contact_submissions" DROP COLUMN "follow_up_email_index";
  DROP TYPE "public"."enum_contact_submissions_source";`)
}
