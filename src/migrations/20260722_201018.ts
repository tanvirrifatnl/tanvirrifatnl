import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_properties_property_type" ADD VALUE IF NOT EXISTS '2_apartment_detached';
  ALTER TYPE "public"."enum_properties_property_type" ADD VALUE IF NOT EXISTS '2_apartment';
  ALTER TYPE "public"."enum_properties_property_type" ADD VALUE IF NOT EXISTS 'custom';
  ALTER TYPE "public"."enum__properties_v_version_property_type" ADD VALUE IF NOT EXISTS '2_apartment_detached';
  ALTER TYPE "public"."enum__properties_v_version_property_type" ADD VALUE IF NOT EXISTS '2_apartment';
  ALTER TYPE "public"."enum__properties_v_version_property_type" ADD VALUE IF NOT EXISTS 'custom';
  ALTER TABLE "properties" ADD COLUMN IF NOT EXISTS "custom_property_type" varchar;
  ALTER TABLE "properties" ADD COLUMN IF NOT EXISTS "property_style" varchar;
  ALTER TABLE "_properties_v" ADD COLUMN IF NOT EXISTS "version_custom_property_type" varchar;
  ALTER TABLE "_properties_v" ADD COLUMN IF NOT EXISTS "version_property_style" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "properties" ALTER COLUMN "property_type" SET DATA TYPE text;
  DROP TYPE IF EXISTS "public"."enum_properties_property_type";
  CREATE TYPE "public"."enum_properties_property_type" AS ENUM('single_family', 'duplex', 'triplex', 'multi_unit', 'condo', 'townhouse', 'recreational', 'land', 'commercial');
  ALTER TABLE "properties" ALTER COLUMN "property_type" SET DATA TYPE "public"."enum_properties_property_type" USING "property_type"::"public"."enum_properties_property_type";
  ALTER TABLE "_properties_v" ALTER COLUMN "version_property_type" SET DATA TYPE text;
  DROP TYPE IF EXISTS "public"."enum__properties_v_version_property_type";
  CREATE TYPE "public"."enum__properties_v_version_property_type" AS ENUM('single_family', 'duplex', 'triplex', 'multi_unit', 'condo', 'townhouse', 'recreational', 'land', 'commercial');
  ALTER TABLE "_properties_v" ALTER COLUMN "version_property_type" SET DATA TYPE "public"."enum__properties_v_version_property_type" USING "version_property_type"::"public"."enum__properties_v_version_property_type";
  ALTER TABLE "properties" DROP COLUMN IF EXISTS "custom_property_type";
  ALTER TABLE "properties" DROP COLUMN IF EXISTS "property_style";
  ALTER TABLE "_properties_v" DROP COLUMN IF EXISTS "version_custom_property_type";
  ALTER TABLE "_properties_v" DROP COLUMN IF EXISTS "version_property_style";`)
}
