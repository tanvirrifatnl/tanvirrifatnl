import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "ddf_saved_properties" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"client_id" integer NOT NULL,
  	"listing_key" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "ddf_saved_properties_id" integer;
  ALTER TABLE "ddf_saved_properties" ADD CONSTRAINT "ddf_saved_properties_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "ddf_saved_properties_client_idx" ON "ddf_saved_properties" USING btree ("client_id");
  CREATE INDEX "ddf_saved_properties_listing_key_idx" ON "ddf_saved_properties" USING btree ("listing_key");
  CREATE INDEX "ddf_saved_properties_updated_at_idx" ON "ddf_saved_properties" USING btree ("updated_at");
  CREATE INDEX "ddf_saved_properties_created_at_idx" ON "ddf_saved_properties" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ddf_saved_properties_fk" FOREIGN KEY ("ddf_saved_properties_id") REFERENCES "public"."ddf_saved_properties"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_ddf_saved_properties_id_idx" ON "payload_locked_documents_rels" USING btree ("ddf_saved_properties_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ddf_saved_properties" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "ddf_saved_properties" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_ddf_saved_properties_fk";
  
  DROP INDEX "payload_locked_documents_rels_ddf_saved_properties_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "ddf_saved_properties_id";`)
}
