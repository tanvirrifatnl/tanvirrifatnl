import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users" ADD COLUMN "reset_password_requested_at" timestamp(3) with time zone;
  ALTER TABLE "_users_v" ADD COLUMN "version_reset_password_requested_at" timestamp(3) with time zone;
  ALTER TABLE "media" ADD COLUMN "_objectkey" varchar;
  ALTER TABLE "clients" ADD COLUMN "reset_password_requested_at" timestamp(3) with time zone;
  ALTER TABLE "_clients_v" ADD COLUMN "version_reset_password_requested_at" timestamp(3) with time zone;
  ALTER TABLE "client_avatars" ADD COLUMN "_objectkey" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users" DROP COLUMN "reset_password_requested_at";
  ALTER TABLE "_users_v" DROP COLUMN "version_reset_password_requested_at";
  ALTER TABLE "media" DROP COLUMN "_objectkey";
  ALTER TABLE "clients" DROP COLUMN "reset_password_requested_at";
  ALTER TABLE "_clients_v" DROP COLUMN "version_reset_password_requested_at";
  ALTER TABLE "client_avatars" DROP COLUMN "_objectkey";`)
}
