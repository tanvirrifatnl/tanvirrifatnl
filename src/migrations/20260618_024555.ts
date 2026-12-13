import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_users_role" AS ENUM('superuser', 'admin', 'editor');
  CREATE TYPE "public"."enum__users_v_version_role" AS ENUM('superuser', 'admin', 'editor');
  CREATE TYPE "public"."enum_properties_listing_status" AS ENUM('active', 'pending', 'sold', 'draft');
  CREATE TYPE "public"."enum_properties_listing_type" AS ENUM('for_sale', 'for_rent');
  CREATE TYPE "public"."enum_properties_property_type" AS ENUM('single_family', 'duplex', 'triplex', 'multi_unit', 'condo', 'townhouse', 'recreational', 'land', 'commercial');
  CREATE TYPE "public"."enum_properties_todo_status" AS ENUM('pending', 'done');
  CREATE TYPE "public"."enum_properties_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__properties_v_version_listing_status" AS ENUM('active', 'pending', 'sold', 'draft');
  CREATE TYPE "public"."enum__properties_v_version_listing_type" AS ENUM('for_sale', 'for_rent');
  CREATE TYPE "public"."enum__properties_v_version_property_type" AS ENUM('single_family', 'duplex', 'triplex', 'multi_unit', 'condo', 'townhouse', 'recreational', 'land', 'commercial');
  CREATE TYPE "public"."enum__properties_v_version_todo_status" AS ENUM('pending', 'done');
  CREATE TYPE "public"."enum__properties_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_clients_lead_status" AS ENUM('new', 'bif_submitted', 'contacted', 'nurturing', 'offer_submitted', 'offer_accepted', 'closed', 'archived');
  CREATE TYPE "public"."enum_clients_todo_status" AS ENUM('pending', 'done');
  CREATE TYPE "public"."enum_contact_submissions_contact_type" AS ENUM('general', 'request_information', 'bif_submitted');
  CREATE TYPE "public"."enum_contact_submissions_todo_status" AS ENUM('pending', 'done');
  CREATE TYPE "public"."enum_showing_appointments_status" AS ENUM('requested', 'confirmed', 'cancelled', 'completed');
  CREATE TYPE "public"."enum_showing_appointments_todo_status" AS ENUM('pending', 'done');
  CREATE TYPE "public"."enum_open_houses_todo_status" AS ENUM('pending', 'done');
  CREATE TYPE "public"."enum_blog_posts_category" AS ENUM('buying-guide', 'selling-guide', 'market', 'first-time-buyer', 'local-tip', 'investment', 'neighborhoods');
  CREATE TYPE "public"."enum_blog_posts_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__blog_posts_v_version_category" AS ENUM('buying-guide', 'selling-guide', 'market', 'first-time-buyer', 'local-tip', 'investment', 'neighborhoods');
  CREATE TYPE "public"."enum__blog_posts_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_buyer_intake_form_submissions_submission_status" AS ENUM('submitted', 'reviewed', 'approved', 'rejected');
  CREATE TYPE "public"."enum_buyer_intake_form_submissions_married" AS ENUM('yes', 'no');
  CREATE TYPE "public"."enum_buyer_intake_form_submissions_pre_approved" AS ENUM('yes', 'no');
  CREATE TYPE "public"."enum_buyer_intake_form_submissions_prop_type" AS ENUM('sf', 'du', 'both');
  CREATE TYPE "public"."enum_buyer_intake_form_submissions_area" AS ENUM('sj', 'mp', 'par', 'cbs', 'sjmp', 'all');
  CREATE TYPE "public"."enum_buyer_intake_form_submissions_oil" AS ENUM('yes', 'no');
  CREATE TYPE "public"."enum_buyer_intake_form_submissions_down" AS ENUM('yes', 'no');
  CREATE TYPE "public"."enum_buyer_intake_form_submissions_todo_status" AS ENUM('pending', 'done');
  CREATE TYPE "public"."enum_referrals_status" AS ENUM('invited', 'registered', 'qualified', 'active_client', 'closed', 'reward_pending', 'reward_issued', 'disqualified', 'rejected', 'expired');
  CREATE TYPE "public"."enum_reward_coupons_status" AS ENUM('pending_review', 'approved', 'issued', 'rejected', 'voided');
  CREATE TYPE "public"."enum_munis_city" AS ENUM('stjohns', 'mountpearl', 'paradise', 'cbs', 'cornerbrook');
  CREATE TYPE "public"."enum__munis_v_city" AS ENUM('stjohns', 'mountpearl', 'paradise', 'cbs', 'cornerbrook');
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"role" "enum_users_role" DEFAULT 'editor',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "_users_v_version_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "_users_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_role" "enum__users_v_version_role" DEFAULT 'editor',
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
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"caption" varchar,
  	"credit" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "properties" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"listing_status" "enum_properties_listing_status" DEFAULT 'draft',
  	"listing_type" "enum_properties_listing_type",
  	"is_featured" boolean DEFAULT false,
  	"title" varchar,
  	"property_type" "enum_properties_property_type",
  	"price" numeric,
  	"description" jsonb,
  	"bedrooms" numeric,
  	"bathrooms" numeric,
  	"square_feet" numeric,
  	"lot_size_acres" numeric,
  	"year_built" numeric,
  	"condo_fees" numeric,
  	"pool_yn" boolean,
  	"waterfront_yn" boolean,
  	"address_street_address" varchar,
  	"address_unit_number" varchar,
  	"address_city" varchar,
  	"address_province" varchar DEFAULT 'NL',
  	"address_postal_code" varchar,
  	"address_neighborhood_id" integer,
  	"address_latitude" numeric,
  	"address_longitude" numeric,
  	"details" jsonb,
  	"pid" varchar,
  	"subdivision_name" varchar,
  	"todo_status" "enum_properties_todo_status" DEFAULT 'pending',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_properties_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "properties_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer,
  	"amenities_id" integer
  );
  
  CREATE TABLE "_properties_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_slug" varchar,
  	"version_listing_status" "enum__properties_v_version_listing_status" DEFAULT 'draft',
  	"version_listing_type" "enum__properties_v_version_listing_type",
  	"version_is_featured" boolean DEFAULT false,
  	"version_title" varchar,
  	"version_property_type" "enum__properties_v_version_property_type",
  	"version_price" numeric,
  	"version_description" jsonb,
  	"version_bedrooms" numeric,
  	"version_bathrooms" numeric,
  	"version_square_feet" numeric,
  	"version_lot_size_acres" numeric,
  	"version_year_built" numeric,
  	"version_condo_fees" numeric,
  	"version_pool_yn" boolean,
  	"version_waterfront_yn" boolean,
  	"version_address_street_address" varchar,
  	"version_address_unit_number" varchar,
  	"version_address_city" varchar,
  	"version_address_province" varchar DEFAULT 'NL',
  	"version_address_postal_code" varchar,
  	"version_address_neighborhood_id" integer,
  	"version_address_latitude" numeric,
  	"version_address_longitude" numeric,
  	"version_details" jsonb,
  	"version_pid" varchar,
  	"version_subdivision_name" varchar,
  	"version_todo_status" "enum__properties_v_version_todo_status" DEFAULT 'pending',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__properties_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_properties_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer,
  	"amenities_id" integer
  );
  
  CREATE TABLE "clients_auth_providers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"provider" varchar NOT NULL,
  	"provider_account_id" varchar NOT NULL,
  	"email_verified" boolean DEFAULT false,
  	"linked_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "clients_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "clients" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"phone" varchar,
  	"referral_code" varchar,
  	"referred_by_id" integer,
  	"lead_status" "enum_clients_lead_status" DEFAULT 'new',
  	"avatar_id" integer,
  	"todo_status" "enum_clients_todo_status" DEFAULT 'pending',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "client_avatars" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"client_id" integer NOT NULL,
  	"source_provider" varchar,
  	"source_provider_account_id" varchar,
  	"source_u_r_l" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "amenities" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "neighborhoods" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"city" varchar,
  	"state_province" varchar,
  	"description" jsonb,
  	"featured_image_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "contact_submissions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"full_name" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"phone" varchar,
  	"client_id" integer,
  	"property_id" integer,
  	"contact_type" "enum_contact_submissions_contact_type" DEFAULT 'general',
  	"message" varchar NOT NULL,
  	"todo_status" "enum_contact_submissions_todo_status" DEFAULT 'pending',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "showing_appointments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"visitor_name" varchar NOT NULL,
  	"visitor_email" varchar NOT NULL,
  	"visitor_phone" varchar,
  	"requested_date_time" timestamp(3) with time zone NOT NULL,
  	"property_id" integer NOT NULL,
  	"client_id" integer,
  	"status" "enum_showing_appointments_status" DEFAULT 'requested',
  	"realtor_notes" varchar,
  	"todo_status" "enum_showing_appointments_todo_status" DEFAULT 'pending',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "open_houses" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"property_id" integer NOT NULL,
  	"start" timestamp(3) with time zone NOT NULL,
  	"end" timestamp(3) with time zone NOT NULL,
  	"is_cancelled" boolean DEFAULT false,
  	"description" jsonb,
  	"todo_status" "enum_open_houses_todo_status" DEFAULT 'pending',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "testimonials" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"client_name" varchar NOT NULL,
  	"rating" numeric,
  	"property_id" integer,
  	"review_text" varchar NOT NULL,
  	"is_featured" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "blog_posts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"excerpt" varchar,
  	"category" "enum_blog_posts_category" DEFAULT 'market' NOT NULL,
  	"content" jsonb,
  	"featured_image_id" integer,
  	"author_name" varchar DEFAULT 'Brian Murphy' NOT NULL,
  	"location" varchar DEFAULT 'St. John''s',
  	"slug" varchar NOT NULL,
  	"status" "enum_blog_posts_status" DEFAULT 'draft',
  	"is_featured" boolean DEFAULT false,
  	"read_time_minutes" numeric DEFAULT 1,
  	"total_views" numeric DEFAULT 0,
  	"published_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_blog_posts_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar NOT NULL,
  	"version_excerpt" varchar,
  	"version_category" "enum__blog_posts_v_version_category" DEFAULT 'market' NOT NULL,
  	"version_content" jsonb,
  	"version_featured_image_id" integer,
  	"version_author_name" varchar DEFAULT 'Brian Murphy' NOT NULL,
  	"version_location" varchar DEFAULT 'St. John''s',
  	"version_slug" varchar NOT NULL,
  	"version_status" "enum__blog_posts_v_version_status" DEFAULT 'draft',
  	"version_is_featured" boolean DEFAULT false,
  	"version_read_time_minutes" numeric DEFAULT 1,
  	"version_total_views" numeric DEFAULT 0,
  	"version_published_at" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "buyer_intake_form_submissions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"client_id" integer NOT NULL,
  	"submission_status" "enum_buyer_intake_form_submissions_submission_status" DEFAULT 'submitted',
  	"follow_up_sent_at" timestamp(3) with time zone,
  	"follow_up_count" numeric DEFAULT 0,
  	"full_name" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"phone" varchar NOT NULL,
  	"married" "enum_buyer_intake_form_submissions_married" NOT NULL,
  	"spouse_name" varchar,
  	"spouse_email" varchar,
  	"pre_approved" "enum_buyer_intake_form_submissions_pre_approved" NOT NULL,
  	"sf_amt" numeric,
  	"du_amt" numeric,
  	"prop_type" "enum_buyer_intake_form_submissions_prop_type" NOT NULL,
  	"area" "enum_buyer_intake_form_submissions_area" NOT NULL,
  	"bedrooms" numeric NOT NULL,
  	"washrooms" numeric NOT NULL,
  	"oil" "enum_buyer_intake_form_submissions_oil" NOT NULL,
  	"down" "enum_buyer_intake_form_submissions_down" NOT NULL,
  	"availability_availability_mon" varchar,
  	"availability_availability_tue" varchar,
  	"availability_availability_wed" varchar,
  	"availability_availability_thu" varchar,
  	"availability_availability_fri" varchar,
  	"availability_availability_sat" varchar,
  	"availability_availability_sun" varchar,
  	"description" varchar NOT NULL,
  	"special" varchar,
  	"consent" boolean DEFAULT true,
  	"todo_status" "enum_buyer_intake_form_submissions_todo_status" DEFAULT 'pending',
  	"area_expanded" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "saved_listings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"client_id" integer NOT NULL,
  	"property_id" integer NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "referrals" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"referrer_id" integer NOT NULL,
  	"referred_client_id" integer,
  	"referral_code" varchar NOT NULL,
  	"status" "enum_referrals_status" DEFAULT 'invited',
  	"consent_accepted_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "reward_coupons" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"client_id" integer NOT NULL,
  	"referral_id" integer,
  	"amount" numeric DEFAULT 500 NOT NULL,
  	"currency" varchar DEFAULT 'CAD' NOT NULL,
  	"status" "enum_reward_coupons_status" DEFAULT 'pending_review',
  	"issued_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone,
  	"approved_by_id" integer,
  	"review_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer,
  	"media_id" integer,
  	"properties_id" integer,
  	"clients_id" integer,
  	"client_avatars_id" integer,
  	"amenities_id" integer,
  	"neighborhoods_id" integer,
  	"contact_submissions_id" integer,
  	"showing_appointments_id" integer,
  	"open_houses_id" integer,
  	"testimonials_id" integer,
  	"blog_posts_id" integer,
  	"buyer_intake_form_submissions_id" integer,
  	"saved_listings_id" integer,
  	"referrals_id" integer,
  	"reward_coupons_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer,
  	"clients_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "munis" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"city" "enum_munis_city" NOT NULL,
  	"label" varchar NOT NULL,
  	"source" varchar,
  	"last_verified" timestamp(3) with time zone,
  	"mill_rates_full" numeric NOT NULL,
  	"mill_rates_partial" numeric NOT NULL,
  	"mill_rates_none" numeric NOT NULL,
  	"water_sewer_annual_full" numeric NOT NULL,
  	"water_sewer_annual_partial" numeric NOT NULL,
  	"water_sewer_annual_none" numeric NOT NULL
  );
  
  CREATE TABLE "mort_calc" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"default_mortgage_rate" numeric DEFAULT 4.09 NOT NULL,
  	"default_term_years" numeric DEFAULT 5 NOT NULL,
  	"default_amortization_years" numeric DEFAULT 25 NOT NULL,
  	"scenario_source" varchar DEFAULT 'Default planning assumptions; confirm current mortgage rates with a lender.',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_munis_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"city" "enum__munis_v_city" NOT NULL,
  	"label" varchar NOT NULL,
  	"source" varchar,
  	"last_verified" timestamp(3) with time zone,
  	"mill_rates_full" numeric NOT NULL,
  	"mill_rates_partial" numeric NOT NULL,
  	"mill_rates_none" numeric NOT NULL,
  	"water_sewer_annual_full" numeric NOT NULL,
  	"water_sewer_annual_partial" numeric NOT NULL,
  	"water_sewer_annual_none" numeric NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_mort_calc_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_default_mortgage_rate" numeric DEFAULT 4.09 NOT NULL,
  	"version_default_term_years" numeric DEFAULT 5 NOT NULL,
  	"version_default_amortization_years" numeric DEFAULT 25 NOT NULL,
  	"version_scenario_source" varchar DEFAULT 'Default planning assumptions; confirm current mortgage rates with a lender.',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_users_v_version_sessions" ADD CONSTRAINT "_users_v_version_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_users_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_users_v" ADD CONSTRAINT "_users_v_parent_id_users_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "properties" ADD CONSTRAINT "properties_address_neighborhood_id_neighborhoods_id_fk" FOREIGN KEY ("address_neighborhood_id") REFERENCES "public"."neighborhoods"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "properties_rels" ADD CONSTRAINT "properties_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "properties_rels" ADD CONSTRAINT "properties_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "properties_rels" ADD CONSTRAINT "properties_rels_amenities_fk" FOREIGN KEY ("amenities_id") REFERENCES "public"."amenities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_properties_v" ADD CONSTRAINT "_properties_v_parent_id_properties_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_properties_v" ADD CONSTRAINT "_properties_v_version_address_neighborhood_id_neighborhoods_id_fk" FOREIGN KEY ("version_address_neighborhood_id") REFERENCES "public"."neighborhoods"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_properties_v_rels" ADD CONSTRAINT "_properties_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_properties_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_properties_v_rels" ADD CONSTRAINT "_properties_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_properties_v_rels" ADD CONSTRAINT "_properties_v_rels_amenities_fk" FOREIGN KEY ("amenities_id") REFERENCES "public"."amenities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "clients_auth_providers" ADD CONSTRAINT "clients_auth_providers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "clients_sessions" ADD CONSTRAINT "clients_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "clients" ADD CONSTRAINT "clients_referred_by_id_clients_id_fk" FOREIGN KEY ("referred_by_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "clients" ADD CONSTRAINT "clients_avatar_id_client_avatars_id_fk" FOREIGN KEY ("avatar_id") REFERENCES "public"."client_avatars"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "client_avatars" ADD CONSTRAINT "client_avatars_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "neighborhoods" ADD CONSTRAINT "neighborhoods_featured_image_id_media_id_fk" FOREIGN KEY ("featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "contact_submissions" ADD CONSTRAINT "contact_submissions_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "contact_submissions" ADD CONSTRAINT "contact_submissions_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "showing_appointments" ADD CONSTRAINT "showing_appointments_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "showing_appointments" ADD CONSTRAINT "showing_appointments_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "open_houses" ADD CONSTRAINT "open_houses_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "testimonials" ADD CONSTRAINT "testimonials_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "blog_posts" ADD CONSTRAINT "blog_posts_featured_image_id_media_id_fk" FOREIGN KEY ("featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_blog_posts_v" ADD CONSTRAINT "_blog_posts_v_parent_id_blog_posts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."blog_posts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_blog_posts_v" ADD CONSTRAINT "_blog_posts_v_version_featured_image_id_media_id_fk" FOREIGN KEY ("version_featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "buyer_intake_form_submissions" ADD CONSTRAINT "buyer_intake_form_submissions_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "saved_listings" ADD CONSTRAINT "saved_listings_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "saved_listings" ADD CONSTRAINT "saved_listings_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referrer_id_clients_id_fk" FOREIGN KEY ("referrer_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referred_client_id_clients_id_fk" FOREIGN KEY ("referred_client_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reward_coupons" ADD CONSTRAINT "reward_coupons_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reward_coupons" ADD CONSTRAINT "reward_coupons_referral_id_referrals_id_fk" FOREIGN KEY ("referral_id") REFERENCES "public"."referrals"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reward_coupons" ADD CONSTRAINT "reward_coupons_approved_by_id_users_id_fk" FOREIGN KEY ("approved_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_properties_fk" FOREIGN KEY ("properties_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_clients_fk" FOREIGN KEY ("clients_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_client_avatars_fk" FOREIGN KEY ("client_avatars_id") REFERENCES "public"."client_avatars"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_amenities_fk" FOREIGN KEY ("amenities_id") REFERENCES "public"."amenities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_neighborhoods_fk" FOREIGN KEY ("neighborhoods_id") REFERENCES "public"."neighborhoods"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_contact_submissions_fk" FOREIGN KEY ("contact_submissions_id") REFERENCES "public"."contact_submissions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_showing_appointments_fk" FOREIGN KEY ("showing_appointments_id") REFERENCES "public"."showing_appointments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_open_houses_fk" FOREIGN KEY ("open_houses_id") REFERENCES "public"."open_houses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_testimonials_fk" FOREIGN KEY ("testimonials_id") REFERENCES "public"."testimonials"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_blog_posts_fk" FOREIGN KEY ("blog_posts_id") REFERENCES "public"."blog_posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_buyer_intake_form_submissio_fk" FOREIGN KEY ("buyer_intake_form_submissions_id") REFERENCES "public"."buyer_intake_form_submissions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_saved_listings_fk" FOREIGN KEY ("saved_listings_id") REFERENCES "public"."saved_listings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_referrals_fk" FOREIGN KEY ("referrals_id") REFERENCES "public"."referrals"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reward_coupons_fk" FOREIGN KEY ("reward_coupons_id") REFERENCES "public"."reward_coupons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_clients_fk" FOREIGN KEY ("clients_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "munis" ADD CONSTRAINT "munis_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."mort_calc"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_munis_v" ADD CONSTRAINT "_munis_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_mort_calc_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "_users_v_version_sessions_order_idx" ON "_users_v_version_sessions" USING btree ("_order");
  CREATE INDEX "_users_v_version_sessions_parent_id_idx" ON "_users_v_version_sessions" USING btree ("_parent_id");
  CREATE INDEX "_users_v_parent_idx" ON "_users_v" USING btree ("parent_id");
  CREATE INDEX "_users_v_version_version_updated_at_idx" ON "_users_v" USING btree ("version_updated_at");
  CREATE INDEX "_users_v_version_version_created_at_idx" ON "_users_v" USING btree ("version_created_at");
  CREATE INDEX "_users_v_version_version_email_idx" ON "_users_v" USING btree ("version_email");
  CREATE INDEX "_users_v_created_at_idx" ON "_users_v" USING btree ("created_at");
  CREATE INDEX "_users_v_updated_at_idx" ON "_users_v" USING btree ("updated_at");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE UNIQUE INDEX "properties_slug_idx" ON "properties" USING btree ("slug");
  CREATE INDEX "properties_address_address_neighborhood_idx" ON "properties" USING btree ("address_neighborhood_id");
  CREATE INDEX "properties_updated_at_idx" ON "properties" USING btree ("updated_at");
  CREATE INDEX "properties_created_at_idx" ON "properties" USING btree ("created_at");
  CREATE INDEX "properties__status_idx" ON "properties" USING btree ("_status");
  CREATE INDEX "properties_rels_order_idx" ON "properties_rels" USING btree ("order");
  CREATE INDEX "properties_rels_parent_idx" ON "properties_rels" USING btree ("parent_id");
  CREATE INDEX "properties_rels_path_idx" ON "properties_rels" USING btree ("path");
  CREATE INDEX "properties_rels_media_id_idx" ON "properties_rels" USING btree ("media_id");
  CREATE INDEX "properties_rels_amenities_id_idx" ON "properties_rels" USING btree ("amenities_id");
  CREATE INDEX "_properties_v_parent_idx" ON "_properties_v" USING btree ("parent_id");
  CREATE INDEX "_properties_v_version_version_slug_idx" ON "_properties_v" USING btree ("version_slug");
  CREATE INDEX "_properties_v_version_address_version_address_neighborho_idx" ON "_properties_v" USING btree ("version_address_neighborhood_id");
  CREATE INDEX "_properties_v_version_version_updated_at_idx" ON "_properties_v" USING btree ("version_updated_at");
  CREATE INDEX "_properties_v_version_version_created_at_idx" ON "_properties_v" USING btree ("version_created_at");
  CREATE INDEX "_properties_v_version_version__status_idx" ON "_properties_v" USING btree ("version__status");
  CREATE INDEX "_properties_v_created_at_idx" ON "_properties_v" USING btree ("created_at");
  CREATE INDEX "_properties_v_updated_at_idx" ON "_properties_v" USING btree ("updated_at");
  CREATE INDEX "_properties_v_latest_idx" ON "_properties_v" USING btree ("latest");
  CREATE INDEX "_properties_v_rels_order_idx" ON "_properties_v_rels" USING btree ("order");
  CREATE INDEX "_properties_v_rels_parent_idx" ON "_properties_v_rels" USING btree ("parent_id");
  CREATE INDEX "_properties_v_rels_path_idx" ON "_properties_v_rels" USING btree ("path");
  CREATE INDEX "_properties_v_rels_media_id_idx" ON "_properties_v_rels" USING btree ("media_id");
  CREATE INDEX "_properties_v_rels_amenities_id_idx" ON "_properties_v_rels" USING btree ("amenities_id");
  CREATE INDEX "clients_auth_providers_order_idx" ON "clients_auth_providers" USING btree ("_order");
  CREATE INDEX "clients_auth_providers_parent_id_idx" ON "clients_auth_providers" USING btree ("_parent_id");
  CREATE INDEX "clients_sessions_order_idx" ON "clients_sessions" USING btree ("_order");
  CREATE INDEX "clients_sessions_parent_id_idx" ON "clients_sessions" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "clients_referral_code_idx" ON "clients" USING btree ("referral_code");
  CREATE INDEX "clients_referred_by_idx" ON "clients" USING btree ("referred_by_id");
  CREATE INDEX "clients_avatar_idx" ON "clients" USING btree ("avatar_id");
  CREATE INDEX "clients_updated_at_idx" ON "clients" USING btree ("updated_at");
  CREATE INDEX "clients_created_at_idx" ON "clients" USING btree ("created_at");
  CREATE UNIQUE INDEX "clients_email_idx" ON "clients" USING btree ("email");
  CREATE INDEX "client_avatars_client_idx" ON "client_avatars" USING btree ("client_id");
  CREATE INDEX "client_avatars_updated_at_idx" ON "client_avatars" USING btree ("updated_at");
  CREATE INDEX "client_avatars_created_at_idx" ON "client_avatars" USING btree ("created_at");
  CREATE UNIQUE INDEX "client_avatars_filename_idx" ON "client_avatars" USING btree ("filename");
  CREATE UNIQUE INDEX "amenities_name_idx" ON "amenities" USING btree ("name");
  CREATE INDEX "amenities_updated_at_idx" ON "amenities" USING btree ("updated_at");
  CREATE INDEX "amenities_created_at_idx" ON "amenities" USING btree ("created_at");
  CREATE UNIQUE INDEX "neighborhoods_slug_idx" ON "neighborhoods" USING btree ("slug");
  CREATE INDEX "neighborhoods_featured_image_idx" ON "neighborhoods" USING btree ("featured_image_id");
  CREATE INDEX "neighborhoods_updated_at_idx" ON "neighborhoods" USING btree ("updated_at");
  CREATE INDEX "neighborhoods_created_at_idx" ON "neighborhoods" USING btree ("created_at");
  CREATE INDEX "contact_submissions_client_idx" ON "contact_submissions" USING btree ("client_id");
  CREATE INDEX "contact_submissions_property_idx" ON "contact_submissions" USING btree ("property_id");
  CREATE INDEX "contact_submissions_updated_at_idx" ON "contact_submissions" USING btree ("updated_at");
  CREATE INDEX "contact_submissions_created_at_idx" ON "contact_submissions" USING btree ("created_at");
  CREATE INDEX "showing_appointments_property_idx" ON "showing_appointments" USING btree ("property_id");
  CREATE INDEX "showing_appointments_client_idx" ON "showing_appointments" USING btree ("client_id");
  CREATE INDEX "showing_appointments_updated_at_idx" ON "showing_appointments" USING btree ("updated_at");
  CREATE INDEX "showing_appointments_created_at_idx" ON "showing_appointments" USING btree ("created_at");
  CREATE INDEX "open_houses_property_idx" ON "open_houses" USING btree ("property_id");
  CREATE INDEX "open_houses_updated_at_idx" ON "open_houses" USING btree ("updated_at");
  CREATE INDEX "open_houses_created_at_idx" ON "open_houses" USING btree ("created_at");
  CREATE INDEX "testimonials_property_idx" ON "testimonials" USING btree ("property_id");
  CREATE INDEX "testimonials_updated_at_idx" ON "testimonials" USING btree ("updated_at");
  CREATE INDEX "testimonials_created_at_idx" ON "testimonials" USING btree ("created_at");
  CREATE INDEX "blog_posts_featured_image_idx" ON "blog_posts" USING btree ("featured_image_id");
  CREATE UNIQUE INDEX "blog_posts_slug_idx" ON "blog_posts" USING btree ("slug");
  CREATE INDEX "blog_posts_updated_at_idx" ON "blog_posts" USING btree ("updated_at");
  CREATE INDEX "blog_posts_created_at_idx" ON "blog_posts" USING btree ("created_at");
  CREATE INDEX "_blog_posts_v_parent_idx" ON "_blog_posts_v" USING btree ("parent_id");
  CREATE INDEX "_blog_posts_v_version_version_featured_image_idx" ON "_blog_posts_v" USING btree ("version_featured_image_id");
  CREATE INDEX "_blog_posts_v_version_version_slug_idx" ON "_blog_posts_v" USING btree ("version_slug");
  CREATE INDEX "_blog_posts_v_version_version_updated_at_idx" ON "_blog_posts_v" USING btree ("version_updated_at");
  CREATE INDEX "_blog_posts_v_version_version_created_at_idx" ON "_blog_posts_v" USING btree ("version_created_at");
  CREATE INDEX "_blog_posts_v_created_at_idx" ON "_blog_posts_v" USING btree ("created_at");
  CREATE INDEX "_blog_posts_v_updated_at_idx" ON "_blog_posts_v" USING btree ("updated_at");
  CREATE INDEX "buyer_intake_form_submissions_client_idx" ON "buyer_intake_form_submissions" USING btree ("client_id");
  CREATE INDEX "buyer_intake_form_submissions_updated_at_idx" ON "buyer_intake_form_submissions" USING btree ("updated_at");
  CREATE INDEX "buyer_intake_form_submissions_created_at_idx" ON "buyer_intake_form_submissions" USING btree ("created_at");
  CREATE INDEX "saved_listings_client_idx" ON "saved_listings" USING btree ("client_id");
  CREATE INDEX "saved_listings_property_idx" ON "saved_listings" USING btree ("property_id");
  CREATE INDEX "saved_listings_updated_at_idx" ON "saved_listings" USING btree ("updated_at");
  CREATE INDEX "saved_listings_created_at_idx" ON "saved_listings" USING btree ("created_at");
  CREATE INDEX "referrals_referrer_idx" ON "referrals" USING btree ("referrer_id");
  CREATE INDEX "referrals_referred_client_idx" ON "referrals" USING btree ("referred_client_id");
  CREATE INDEX "referrals_referral_code_idx" ON "referrals" USING btree ("referral_code");
  CREATE INDEX "referrals_updated_at_idx" ON "referrals" USING btree ("updated_at");
  CREATE INDEX "referrals_created_at_idx" ON "referrals" USING btree ("created_at");
  CREATE INDEX "reward_coupons_client_idx" ON "reward_coupons" USING btree ("client_id");
  CREATE INDEX "reward_coupons_referral_idx" ON "reward_coupons" USING btree ("referral_id");
  CREATE INDEX "reward_coupons_approved_by_idx" ON "reward_coupons" USING btree ("approved_by_id");
  CREATE INDEX "reward_coupons_updated_at_idx" ON "reward_coupons" USING btree ("updated_at");
  CREATE INDEX "reward_coupons_created_at_idx" ON "reward_coupons" USING btree ("created_at");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_properties_id_idx" ON "payload_locked_documents_rels" USING btree ("properties_id");
  CREATE INDEX "payload_locked_documents_rels_clients_id_idx" ON "payload_locked_documents_rels" USING btree ("clients_id");
  CREATE INDEX "payload_locked_documents_rels_client_avatars_id_idx" ON "payload_locked_documents_rels" USING btree ("client_avatars_id");
  CREATE INDEX "payload_locked_documents_rels_amenities_id_idx" ON "payload_locked_documents_rels" USING btree ("amenities_id");
  CREATE INDEX "payload_locked_documents_rels_neighborhoods_id_idx" ON "payload_locked_documents_rels" USING btree ("neighborhoods_id");
  CREATE INDEX "payload_locked_documents_rels_contact_submissions_id_idx" ON "payload_locked_documents_rels" USING btree ("contact_submissions_id");
  CREATE INDEX "payload_locked_documents_rels_showing_appointments_id_idx" ON "payload_locked_documents_rels" USING btree ("showing_appointments_id");
  CREATE INDEX "payload_locked_documents_rels_open_houses_id_idx" ON "payload_locked_documents_rels" USING btree ("open_houses_id");
  CREATE INDEX "payload_locked_documents_rels_testimonials_id_idx" ON "payload_locked_documents_rels" USING btree ("testimonials_id");
  CREATE INDEX "payload_locked_documents_rels_blog_posts_id_idx" ON "payload_locked_documents_rels" USING btree ("blog_posts_id");
  CREATE INDEX "payload_locked_documents_rels_buyer_intake_form_submissi_idx" ON "payload_locked_documents_rels" USING btree ("buyer_intake_form_submissions_id");
  CREATE INDEX "payload_locked_documents_rels_saved_listings_id_idx" ON "payload_locked_documents_rels" USING btree ("saved_listings_id");
  CREATE INDEX "payload_locked_documents_rels_referrals_id_idx" ON "payload_locked_documents_rels" USING btree ("referrals_id");
  CREATE INDEX "payload_locked_documents_rels_reward_coupons_id_idx" ON "payload_locked_documents_rels" USING btree ("reward_coupons_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_preferences_rels_clients_id_idx" ON "payload_preferences_rels" USING btree ("clients_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "munis_order_idx" ON "munis" USING btree ("_order");
  CREATE INDEX "munis_parent_id_idx" ON "munis" USING btree ("_parent_id");
  CREATE INDEX "_munis_v_order_idx" ON "_munis_v" USING btree ("_order");
  CREATE INDEX "_munis_v_parent_id_idx" ON "_munis_v" USING btree ("_parent_id");
  CREATE INDEX "_mort_calc_v_created_at_idx" ON "_mort_calc_v" USING btree ("created_at");
  CREATE INDEX "_mort_calc_v_updated_at_idx" ON "_mort_calc_v" USING btree ("updated_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "_users_v_version_sessions" CASCADE;
  DROP TABLE "_users_v" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "properties" CASCADE;
  DROP TABLE "properties_rels" CASCADE;
  DROP TABLE "_properties_v" CASCADE;
  DROP TABLE "_properties_v_rels" CASCADE;
  DROP TABLE "clients_auth_providers" CASCADE;
  DROP TABLE "clients_sessions" CASCADE;
  DROP TABLE "clients" CASCADE;
  DROP TABLE "client_avatars" CASCADE;
  DROP TABLE "amenities" CASCADE;
  DROP TABLE "neighborhoods" CASCADE;
  DROP TABLE "contact_submissions" CASCADE;
  DROP TABLE "showing_appointments" CASCADE;
  DROP TABLE "open_houses" CASCADE;
  DROP TABLE "testimonials" CASCADE;
  DROP TABLE "blog_posts" CASCADE;
  DROP TABLE "_blog_posts_v" CASCADE;
  DROP TABLE "buyer_intake_form_submissions" CASCADE;
  DROP TABLE "saved_listings" CASCADE;
  DROP TABLE "referrals" CASCADE;
  DROP TABLE "reward_coupons" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "munis" CASCADE;
  DROP TABLE "mort_calc" CASCADE;
  DROP TABLE "_munis_v" CASCADE;
  DROP TABLE "_mort_calc_v" CASCADE;
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum__users_v_version_role";
  DROP TYPE "public"."enum_properties_listing_status";
  DROP TYPE "public"."enum_properties_listing_type";
  DROP TYPE "public"."enum_properties_property_type";
  DROP TYPE "public"."enum_properties_todo_status";
  DROP TYPE "public"."enum_properties_status";
  DROP TYPE "public"."enum__properties_v_version_listing_status";
  DROP TYPE "public"."enum__properties_v_version_listing_type";
  DROP TYPE "public"."enum__properties_v_version_property_type";
  DROP TYPE "public"."enum__properties_v_version_todo_status";
  DROP TYPE "public"."enum__properties_v_version_status";
  DROP TYPE "public"."enum_clients_lead_status";
  DROP TYPE "public"."enum_clients_todo_status";
  DROP TYPE "public"."enum_contact_submissions_contact_type";
  DROP TYPE "public"."enum_contact_submissions_todo_status";
  DROP TYPE "public"."enum_showing_appointments_status";
  DROP TYPE "public"."enum_showing_appointments_todo_status";
  DROP TYPE "public"."enum_open_houses_todo_status";
  DROP TYPE "public"."enum_blog_posts_category";
  DROP TYPE "public"."enum_blog_posts_status";
  DROP TYPE "public"."enum__blog_posts_v_version_category";
  DROP TYPE "public"."enum__blog_posts_v_version_status";
  DROP TYPE "public"."enum_buyer_intake_form_submissions_submission_status";
  DROP TYPE "public"."enum_buyer_intake_form_submissions_married";
  DROP TYPE "public"."enum_buyer_intake_form_submissions_pre_approved";
  DROP TYPE "public"."enum_buyer_intake_form_submissions_prop_type";
  DROP TYPE "public"."enum_buyer_intake_form_submissions_area";
  DROP TYPE "public"."enum_buyer_intake_form_submissions_oil";
  DROP TYPE "public"."enum_buyer_intake_form_submissions_down";
  DROP TYPE "public"."enum_buyer_intake_form_submissions_todo_status";
  DROP TYPE "public"."enum_referrals_status";
  DROP TYPE "public"."enum_reward_coupons_status";
  DROP TYPE "public"."enum_munis_city";
  DROP TYPE "public"."enum__munis_v_city";`)
}
