import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_contact_submissions_messages_author_type" AS ENUM('client', 'staff');
  CREATE TABLE "contact_submissions_messages" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"author_type" "enum_contact_submissions_messages_author_type" NOT NULL,
  	"content" jsonb NOT NULL,
  	"author_name" varchar,
  	"created_at" timestamp(3) with time zone
  );

  ALTER TABLE "contact_submissions_messages" ADD CONSTRAINT "contact_submissions_messages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."contact_submissions"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "contact_submissions_messages_order_idx" ON "contact_submissions_messages" USING btree ("_order");
  CREATE INDEX "contact_submissions_messages_parent_id_idx" ON "contact_submissions_messages" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "contact_submissions_messages" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "contact_submissions_messages" CASCADE;
  DROP TYPE "public"."enum_contact_submissions_messages_author_type";`)
}
