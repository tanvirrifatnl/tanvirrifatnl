import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE "ddf_saved_properties" (
      "id" serial PRIMARY KEY NOT NULL,
      "client_id" integer NOT NULL,
      "listing_key" varchar NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "ddf_saved_properties_client_id_clients_id_fk"
        FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action
    );
    CREATE INDEX "ddf_saved_properties_client_idx" ON "ddf_saved_properties" USING btree ("client_id");
    CREATE INDEX "ddf_saved_properties_listing_key_idx" ON "ddf_saved_properties" USING btree ("listing_key");
    CREATE UNIQUE INDEX "ddf_saved_properties_client_listing_key_idx"
      ON "ddf_saved_properties" USING btree ("client_id", "listing_key");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP TABLE "ddf_saved_properties" CASCADE;`)
}
