import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum__clients_v_version_lead_status" AS ENUM('new', 'bif_submitted', 'contacted', 'nurturing', 'offer_submitted', 'offer_accepted', 'closed', 'archived');
  CREATE TYPE "public"."enum__clients_v_version_todo_status" AS ENUM('pending', 'done');
  CREATE TYPE "public"."enum__contact_submissions_v_version_messages_author_type" AS ENUM('client', 'staff');
  CREATE TYPE "public"."enum__contact_submissions_v_version_source" AS ENUM('manual', 'bif_follow_up_click');
  CREATE TYPE "public"."enum__contact_submissions_v_version_contact_type" AS ENUM('general', 'request_information', 'bif_submitted');
  CREATE TYPE "public"."enum__contact_submissions_v_version_todo_status" AS ENUM('pending', 'done');
  CREATE TYPE "public"."enum__showing_appointments_v_version_status" AS ENUM('requested', 'confirmed', 'cancelled', 'completed');
  CREATE TYPE "public"."enum__showing_appointments_v_version_todo_status" AS ENUM('pending', 'done');
  CREATE TYPE "public"."enum__buyer_intake_form_submissions_v_version_submission_status" AS ENUM('submitted', 'reviewed', 'approved', 'rejected');
  CREATE TYPE "public"."enum__buyer_intake_form_submissions_v_version_married" AS ENUM('yes', 'no');
  CREATE TYPE "public"."enum__buyer_intake_form_submissions_v_version_pre_approved" AS ENUM('yes', 'no');
  CREATE TYPE "public"."enum__buyer_intake_form_submissions_v_version_prop_type" AS ENUM('sf', 'du', 'both');
  CREATE TYPE "public"."enum__buyer_intake_form_submissions_v_version_area" AS ENUM('sj', 'mp', 'par', 'cbs', 'sjmp', 'all');
  CREATE TYPE "public"."enum__buyer_intake_form_submissions_v_version_oil" AS ENUM('yes', 'no');
  CREATE TYPE "public"."enum__buyer_intake_form_submissions_v_version_down" AS ENUM('yes', 'no');
  CREATE TYPE "public"."enum__buyer_intake_form_submissions_v_version_todo_status" AS ENUM('pending', 'done');
  CREATE TYPE "public"."enum__referrals_v_version_status" AS ENUM('invited', 'registered', 'qualified', 'active_client', 'closed', 'reward_pending', 'reward_issued', 'disqualified', 'rejected', 'expired');
  CREATE TYPE "public"."enum__reward_coupons_v_version_status" AS ENUM('pending_review', 'approved', 'issued', 'rejected', 'voided');
  CREATE TABLE "_clients_v_version_auth_providers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"provider" varchar NOT NULL,
  	"provider_account_id" varchar NOT NULL,
  	"email_verified" boolean DEFAULT false,
  	"linked_at" timestamp(3) with time zone,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_clients_v_version_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "_clients_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar NOT NULL,
  	"version_phone" varchar,
  	"version_referral_code" varchar,
  	"version_referred_by_id" integer,
  	"version_lead_status" "enum__clients_v_version_lead_status" DEFAULT 'new',
  	"version_avatar_id" integer,
  	"version_todo_status" "enum__clients_v_version_todo_status" DEFAULT 'pending',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_email" varchar NOT NULL,
  	"version_reset_password_token" varchar,
  	"version_reset_password_expiration" timestamp(3) with time zone,
  	"version_salt" varchar,
  	"version_hash" varchar,
  	"version_login_attempts" numeric DEFAULT 0,
  	"version_lock_until" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_contact_submissions_v_version_messages" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"author_type" "enum__contact_submissions_v_version_messages_author_type" NOT NULL,
  	"content" jsonb NOT NULL,
  	"author_name" varchar,
  	"created_at" timestamp(3) with time zone,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_contact_submissions_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_full_name" varchar NOT NULL,
  	"version_email" varchar NOT NULL,
  	"version_phone" varchar,
  	"version_client_id" integer,
  	"version_property_id" integer,
  	"version_source" "enum__contact_submissions_v_version_source" DEFAULT 'manual',
  	"version_buyer_intake_form_submission_id" integer,
  	"version_follow_up_email_index" numeric,
  	"version_contact_type" "enum__contact_submissions_v_version_contact_type" DEFAULT 'general',
  	"version_message" varchar NOT NULL,
  	"version_todo_status" "enum__contact_submissions_v_version_todo_status" DEFAULT 'pending',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_showing_appointments_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_visitor_name" varchar NOT NULL,
  	"version_visitor_email" varchar NOT NULL,
  	"version_visitor_phone" varchar,
  	"version_requested_date_time" timestamp(3) with time zone NOT NULL,
  	"version_property_id" integer NOT NULL,
  	"version_client_id" integer,
  	"version_status" "enum__showing_appointments_v_version_status" DEFAULT 'requested',
  	"version_realtor_notes" varchar,
  	"version_todo_status" "enum__showing_appointments_v_version_todo_status" DEFAULT 'pending',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_buyer_intake_form_submissions_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_client_id" integer NOT NULL,
  	"version_submission_status" "enum__buyer_intake_form_submissions_v_version_submission_status" DEFAULT 'submitted',
  	"version_follow_up_sent_at" timestamp(3) with time zone,
  	"version_follow_up_count" numeric DEFAULT 0,
  	"version_full_name" varchar NOT NULL,
  	"version_email" varchar NOT NULL,
  	"version_phone" varchar NOT NULL,
  	"version_married" "enum__buyer_intake_form_submissions_v_version_married" NOT NULL,
  	"version_spouse_name" varchar,
  	"version_spouse_email" varchar,
  	"version_pre_approved" "enum__buyer_intake_form_submissions_v_version_pre_approved" NOT NULL,
  	"version_sf_amt" numeric,
  	"version_du_amt" numeric,
  	"version_prop_type" "enum__buyer_intake_form_submissions_v_version_prop_type" NOT NULL,
  	"version_area" "enum__buyer_intake_form_submissions_v_version_area" NOT NULL,
  	"version_bedrooms" numeric NOT NULL,
  	"version_washrooms" numeric NOT NULL,
  	"version_oil" "enum__buyer_intake_form_submissions_v_version_oil" NOT NULL,
  	"version_down" "enum__buyer_intake_form_submissions_v_version_down" NOT NULL,
  	"version_availability_availability_mon" varchar,
  	"version_availability_availability_tue" varchar,
  	"version_availability_availability_wed" varchar,
  	"version_availability_availability_thu" varchar,
  	"version_availability_availability_fri" varchar,
  	"version_availability_availability_sat" varchar,
  	"version_availability_availability_sun" varchar,
  	"version_description" varchar NOT NULL,
  	"version_special" varchar,
  	"version_consent" boolean DEFAULT true,
  	"version_todo_status" "enum__buyer_intake_form_submissions_v_version_todo_status" DEFAULT 'pending',
  	"version_area_expanded" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_referrals_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_referrer_id" integer NOT NULL,
  	"version_referred_client_id" integer,
  	"version_referral_code" varchar NOT NULL,
  	"version_status" "enum__referrals_v_version_status" DEFAULT 'invited',
  	"version_consent_accepted_at" timestamp(3) with time zone,
  	"version_expires_at" timestamp(3) with time zone,
  	"version_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_reward_coupons_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_client_id" integer NOT NULL,
  	"version_referral_id" integer,
  	"version_amount" numeric DEFAULT 500 NOT NULL,
  	"version_currency" varchar DEFAULT 'CAD' NOT NULL,
  	"version_status" "enum__reward_coupons_v_version_status" DEFAULT 'pending_review',
  	"version_issued_at" timestamp(3) with time zone,
  	"version_expires_at" timestamp(3) with time zone,
  	"version_approved_by_id" integer,
  	"version_review_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "_clients_v_version_auth_providers" ADD CONSTRAINT "_clients_v_version_auth_providers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_clients_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_clients_v_version_sessions" ADD CONSTRAINT "_clients_v_version_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_clients_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_clients_v" ADD CONSTRAINT "_clients_v_parent_id_clients_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_clients_v" ADD CONSTRAINT "_clients_v_version_referred_by_id_clients_id_fk" FOREIGN KEY ("version_referred_by_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_clients_v" ADD CONSTRAINT "_clients_v_version_avatar_id_client_avatars_id_fk" FOREIGN KEY ("version_avatar_id") REFERENCES "public"."client_avatars"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_contact_submissions_v_version_messages" ADD CONSTRAINT "_contact_submissions_v_version_messages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_contact_submissions_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_contact_submissions_v" ADD CONSTRAINT "_contact_submissions_v_parent_id_contact_submissions_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."contact_submissions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_contact_submissions_v" ADD CONSTRAINT "_contact_submissions_v_version_client_id_clients_id_fk" FOREIGN KEY ("version_client_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_contact_submissions_v" ADD CONSTRAINT "_contact_submissions_v_version_property_id_properties_id_fk" FOREIGN KEY ("version_property_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_contact_submissions_v" ADD CONSTRAINT "_contact_submissions_v_version_buyer_intake_form_submission_id_buyer_intake_form_submissions_id_fk" FOREIGN KEY ("version_buyer_intake_form_submission_id") REFERENCES "public"."buyer_intake_form_submissions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_showing_appointments_v" ADD CONSTRAINT "_showing_appointments_v_parent_id_showing_appointments_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."showing_appointments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_showing_appointments_v" ADD CONSTRAINT "_showing_appointments_v_version_property_id_properties_id_fk" FOREIGN KEY ("version_property_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_showing_appointments_v" ADD CONSTRAINT "_showing_appointments_v_version_client_id_clients_id_fk" FOREIGN KEY ("version_client_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_buyer_intake_form_submissions_v" ADD CONSTRAINT "_buyer_intake_form_submissions_v_parent_id_buyer_intake_form_submissions_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."buyer_intake_form_submissions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_buyer_intake_form_submissions_v" ADD CONSTRAINT "_buyer_intake_form_submissions_v_version_client_id_clients_id_fk" FOREIGN KEY ("version_client_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_referrals_v" ADD CONSTRAINT "_referrals_v_parent_id_referrals_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."referrals"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_referrals_v" ADD CONSTRAINT "_referrals_v_version_referrer_id_clients_id_fk" FOREIGN KEY ("version_referrer_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_referrals_v" ADD CONSTRAINT "_referrals_v_version_referred_client_id_clients_id_fk" FOREIGN KEY ("version_referred_client_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reward_coupons_v" ADD CONSTRAINT "_reward_coupons_v_parent_id_reward_coupons_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."reward_coupons"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reward_coupons_v" ADD CONSTRAINT "_reward_coupons_v_version_client_id_clients_id_fk" FOREIGN KEY ("version_client_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reward_coupons_v" ADD CONSTRAINT "_reward_coupons_v_version_referral_id_referrals_id_fk" FOREIGN KEY ("version_referral_id") REFERENCES "public"."referrals"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reward_coupons_v" ADD CONSTRAINT "_reward_coupons_v_version_approved_by_id_users_id_fk" FOREIGN KEY ("version_approved_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "_clients_v_version_auth_providers_order_idx" ON "_clients_v_version_auth_providers" USING btree ("_order");
  CREATE INDEX "_clients_v_version_auth_providers_parent_id_idx" ON "_clients_v_version_auth_providers" USING btree ("_parent_id");
  CREATE INDEX "_clients_v_version_sessions_order_idx" ON "_clients_v_version_sessions" USING btree ("_order");
  CREATE INDEX "_clients_v_version_sessions_parent_id_idx" ON "_clients_v_version_sessions" USING btree ("_parent_id");
  CREATE INDEX "_clients_v_parent_idx" ON "_clients_v" USING btree ("parent_id");
  CREATE INDEX "_clients_v_version_version_referral_code_idx" ON "_clients_v" USING btree ("version_referral_code");
  CREATE INDEX "_clients_v_version_version_referred_by_idx" ON "_clients_v" USING btree ("version_referred_by_id");
  CREATE INDEX "_clients_v_version_version_avatar_idx" ON "_clients_v" USING btree ("version_avatar_id");
  CREATE INDEX "_clients_v_version_version_updated_at_idx" ON "_clients_v" USING btree ("version_updated_at");
  CREATE INDEX "_clients_v_version_version_created_at_idx" ON "_clients_v" USING btree ("version_created_at");
  CREATE INDEX "_clients_v_version_version_email_idx" ON "_clients_v" USING btree ("version_email");
  CREATE INDEX "_clients_v_created_at_idx" ON "_clients_v" USING btree ("created_at");
  CREATE INDEX "_clients_v_updated_at_idx" ON "_clients_v" USING btree ("updated_at");
  CREATE INDEX "_contact_submissions_v_version_messages_order_idx" ON "_contact_submissions_v_version_messages" USING btree ("_order");
  CREATE INDEX "_contact_submissions_v_version_messages_parent_id_idx" ON "_contact_submissions_v_version_messages" USING btree ("_parent_id");
  CREATE INDEX "_contact_submissions_v_parent_idx" ON "_contact_submissions_v" USING btree ("parent_id");
  CREATE INDEX "_contact_submissions_v_version_version_client_idx" ON "_contact_submissions_v" USING btree ("version_client_id");
  CREATE INDEX "_contact_submissions_v_version_version_property_idx" ON "_contact_submissions_v" USING btree ("version_property_id");
  CREATE INDEX "_contact_submissions_v_version_version_source_idx" ON "_contact_submissions_v" USING btree ("version_source");
  CREATE INDEX "_contact_submissions_v_version_version_buyer_intake_form_idx" ON "_contact_submissions_v" USING btree ("version_buyer_intake_form_submission_id");
  CREATE INDEX "_contact_submissions_v_version_version_updated_at_idx" ON "_contact_submissions_v" USING btree ("version_updated_at");
  CREATE INDEX "_contact_submissions_v_version_version_created_at_idx" ON "_contact_submissions_v" USING btree ("version_created_at");
  CREATE INDEX "_contact_submissions_v_created_at_idx" ON "_contact_submissions_v" USING btree ("created_at");
  CREATE INDEX "_contact_submissions_v_updated_at_idx" ON "_contact_submissions_v" USING btree ("updated_at");
  CREATE INDEX "_showing_appointments_v_parent_idx" ON "_showing_appointments_v" USING btree ("parent_id");
  CREATE INDEX "_showing_appointments_v_version_version_property_idx" ON "_showing_appointments_v" USING btree ("version_property_id");
  CREATE INDEX "_showing_appointments_v_version_version_client_idx" ON "_showing_appointments_v" USING btree ("version_client_id");
  CREATE INDEX "_showing_appointments_v_version_version_updated_at_idx" ON "_showing_appointments_v" USING btree ("version_updated_at");
  CREATE INDEX "_showing_appointments_v_version_version_created_at_idx" ON "_showing_appointments_v" USING btree ("version_created_at");
  CREATE INDEX "_showing_appointments_v_created_at_idx" ON "_showing_appointments_v" USING btree ("created_at");
  CREATE INDEX "_showing_appointments_v_updated_at_idx" ON "_showing_appointments_v" USING btree ("updated_at");
  CREATE INDEX "_buyer_intake_form_submissions_v_parent_idx" ON "_buyer_intake_form_submissions_v" USING btree ("parent_id");
  CREATE INDEX "_buyer_intake_form_submissions_v_version_version_client_idx" ON "_buyer_intake_form_submissions_v" USING btree ("version_client_id");
  CREATE INDEX "_buyer_intake_form_submissions_v_version_version_updated_idx" ON "_buyer_intake_form_submissions_v" USING btree ("version_updated_at");
  CREATE INDEX "_buyer_intake_form_submissions_v_version_version_created_idx" ON "_buyer_intake_form_submissions_v" USING btree ("version_created_at");
  CREATE INDEX "_buyer_intake_form_submissions_v_created_at_idx" ON "_buyer_intake_form_submissions_v" USING btree ("created_at");
  CREATE INDEX "_buyer_intake_form_submissions_v_updated_at_idx" ON "_buyer_intake_form_submissions_v" USING btree ("updated_at");
  CREATE INDEX "_referrals_v_parent_idx" ON "_referrals_v" USING btree ("parent_id");
  CREATE INDEX "_referrals_v_version_version_referrer_idx" ON "_referrals_v" USING btree ("version_referrer_id");
  CREATE INDEX "_referrals_v_version_version_referred_client_idx" ON "_referrals_v" USING btree ("version_referred_client_id");
  CREATE INDEX "_referrals_v_version_version_referral_code_idx" ON "_referrals_v" USING btree ("version_referral_code");
  CREATE INDEX "_referrals_v_version_version_updated_at_idx" ON "_referrals_v" USING btree ("version_updated_at");
  CREATE INDEX "_referrals_v_version_version_created_at_idx" ON "_referrals_v" USING btree ("version_created_at");
  CREATE INDEX "_referrals_v_created_at_idx" ON "_referrals_v" USING btree ("created_at");
  CREATE INDEX "_referrals_v_updated_at_idx" ON "_referrals_v" USING btree ("updated_at");
  CREATE INDEX "_reward_coupons_v_parent_idx" ON "_reward_coupons_v" USING btree ("parent_id");
  CREATE INDEX "_reward_coupons_v_version_version_client_idx" ON "_reward_coupons_v" USING btree ("version_client_id");
  CREATE INDEX "_reward_coupons_v_version_version_referral_idx" ON "_reward_coupons_v" USING btree ("version_referral_id");
  CREATE INDEX "_reward_coupons_v_version_version_approved_by_idx" ON "_reward_coupons_v" USING btree ("version_approved_by_id");
  CREATE INDEX "_reward_coupons_v_version_version_updated_at_idx" ON "_reward_coupons_v" USING btree ("version_updated_at");
  CREATE INDEX "_reward_coupons_v_version_version_created_at_idx" ON "_reward_coupons_v" USING btree ("version_created_at");
  CREATE INDEX "_reward_coupons_v_created_at_idx" ON "_reward_coupons_v" USING btree ("created_at");
  CREATE INDEX "_reward_coupons_v_updated_at_idx" ON "_reward_coupons_v" USING btree ("updated_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "_clients_v_version_auth_providers" CASCADE;
  DROP TABLE "_clients_v_version_sessions" CASCADE;
  DROP TABLE "_clients_v" CASCADE;
  DROP TABLE "_contact_submissions_v_version_messages" CASCADE;
  DROP TABLE "_contact_submissions_v" CASCADE;
  DROP TABLE "_showing_appointments_v" CASCADE;
  DROP TABLE "_buyer_intake_form_submissions_v" CASCADE;
  DROP TABLE "_referrals_v" CASCADE;
  DROP TABLE "_reward_coupons_v" CASCADE;
  DROP TYPE "public"."enum__clients_v_version_lead_status";
  DROP TYPE "public"."enum__clients_v_version_todo_status";
  DROP TYPE "public"."enum__contact_submissions_v_version_messages_author_type";
  DROP TYPE "public"."enum__contact_submissions_v_version_source";
  DROP TYPE "public"."enum__contact_submissions_v_version_contact_type";
  DROP TYPE "public"."enum__contact_submissions_v_version_todo_status";
  DROP TYPE "public"."enum__showing_appointments_v_version_status";
  DROP TYPE "public"."enum__showing_appointments_v_version_todo_status";
  DROP TYPE "public"."enum__buyer_intake_form_submissions_v_version_submission_status";
  DROP TYPE "public"."enum__buyer_intake_form_submissions_v_version_married";
  DROP TYPE "public"."enum__buyer_intake_form_submissions_v_version_pre_approved";
  DROP TYPE "public"."enum__buyer_intake_form_submissions_v_version_prop_type";
  DROP TYPE "public"."enum__buyer_intake_form_submissions_v_version_area";
  DROP TYPE "public"."enum__buyer_intake_form_submissions_v_version_oil";
  DROP TYPE "public"."enum__buyer_intake_form_submissions_v_version_down";
  DROP TYPE "public"."enum__buyer_intake_form_submissions_v_version_todo_status";
  DROP TYPE "public"."enum__referrals_v_version_status";
  DROP TYPE "public"."enum__reward_coupons_v_version_status";`)
}
