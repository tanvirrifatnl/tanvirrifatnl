import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_personal_info_social_links_platform" AS ENUM('facebook', 'x', 'instagram', 'linkedin', 'youtube', 'tiktok');
  CREATE TYPE "public"."enum__personal_info_v_version_social_links_platform" AS ENUM('facebook', 'x', 'instagram', 'linkedin', 'youtube', 'tiktok');
  CREATE TABLE "personal_info_social_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"platform" "enum_personal_info_social_links_platform" NOT NULL,
  	"url" varchar NOT NULL,
  	"label" varchar
  );
  
  CREATE TABLE "personal_info" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"email" varchar DEFAULT 'info@tanvirrifatnl.ca' NOT NULL,
  	"phone" varchar DEFAULT '+1 (709) 986-1132' NOT NULL,
  	"address" varchar DEFAULT 'St. John''s, Newfoundland & Labrador Canada' NOT NULL,
  	"service_area" varchar DEFAULT 'St. John''s, Mount Pearl, Paradise, CBS',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_personal_info_v_version_social_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"platform" "enum__personal_info_v_version_social_links_platform" NOT NULL,
  	"url" varchar NOT NULL,
  	"label" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_personal_info_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_email" varchar DEFAULT 'info@tanvirrifatnl.ca' NOT NULL,
  	"version_phone" varchar DEFAULT '+1 (709) 986-1132' NOT NULL,
  	"version_address" varchar DEFAULT 'St. John''s, Newfoundland & Labrador Canada' NOT NULL,
  	"version_service_area" varchar DEFAULT 'St. John''s, Mount Pearl, Paradise, CBS',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "personal_info_social_links" ADD CONSTRAINT "personal_info_social_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."personal_info"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_personal_info_v_version_social_links" ADD CONSTRAINT "_personal_info_v_version_social_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_personal_info_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "personal_info_social_links_order_idx" ON "personal_info_social_links" USING btree ("_order");
  CREATE INDEX "personal_info_social_links_parent_id_idx" ON "personal_info_social_links" USING btree ("_parent_id");
  CREATE INDEX "_personal_info_v_version_social_links_order_idx" ON "_personal_info_v_version_social_links" USING btree ("_order");
  CREATE INDEX "_personal_info_v_version_social_links_parent_id_idx" ON "_personal_info_v_version_social_links" USING btree ("_parent_id");
  CREATE INDEX "_personal_info_v_created_at_idx" ON "_personal_info_v" USING btree ("created_at");
  CREATE INDEX "_personal_info_v_updated_at_idx" ON "_personal_info_v" USING btree ("updated_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "personal_info_social_links" CASCADE;
  DROP TABLE "personal_info" CASCADE;
  DROP TABLE "_personal_info_v_version_social_links" CASCADE;
  DROP TABLE "_personal_info_v" CASCADE;
  DROP TYPE "public"."enum_personal_info_social_links_platform";
  DROP TYPE "public"."enum__personal_info_v_version_social_links_platform";`)
}
