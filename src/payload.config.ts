import { postgresAdapter } from '@payloadcms/db-postgres'
import {
  pgTable,
  text,
  numeric,
  integer,
  timestamp,
  serial,
  jsonb,
  doublePrecision
} from '@payloadcms/db-postgres/drizzle/pg-core'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Properties } from './collections/Properties'
import { Clients } from './collections/Clients'
import { ClientAvatars } from './collections/ClientAvatars'
import { Amenities } from './collections/Amenities'
import { Neighborhoods } from './collections/Neighborhoods'
import { ContactSubmissions } from './collections/ContactSubmissions'
import { ShowingAppointments } from './collections/ShowingAppointments'
import { OpenHouses } from './collections/OpenHouses'
import { Testimonials } from './collections/Testimonials'
import { BlogPosts } from './collections/BlogPosts'
import { BuyerIntakeFormSubmissions } from './collections/BuyerIntakeFormSubmissions'
import { SavedListings } from './collections/SavedListings'
import { DDFSavedProperties } from './collections/DDFSavedProperties'
import { Referrals } from './collections/Referrals'
import { RewardCoupons } from './collections/RewardCoupons'
import { NewsletterSubscribers } from './collections/NewsletterSubscribers'
import { NewsletterCampaigns } from './collections/NewsletterCampaigns'
import { MortgageCalculatorSettings } from './globals/MortgageCalculatorSettings'
import { PersonalInformation } from './globals/PersonalInformation'
import { withCollectionExportAction } from './lib/admin-export-config'
import { payloadResendEmailAdapter } from './lib/payload-email-adapter'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const serverURL =
  process.env.NEXT_PUBLIC_SITE_URL || process.env.AUTH_URL || 'http://localhost:3000'
const vercelURL = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined
const vercelProductionURL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : undefined
const allowedOrigins = Array.from(
  new Set(
    [
      serverURL,
      process.env.NEXT_PUBLIC_SITE_URL,
      process.env.AUTH_URL,
      vercelURL,
      vercelProductionURL,
      'https://www.tanvirrifatnl.ca',
      'https://tanvirrifatnl.ca',
      'http://localhost:3000',
    ].filter((origin): origin is string => Boolean(origin)),
  ),
)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    suppressHydrationWarning: true,
    meta: {
      title: 'Tanvir Rifat Realtor',
      titleSuffix: '',
      description: 'Admin panel for Tanvir Rifat Realtor',
      icons: [
        {
          rel: 'icon',
          type: 'image/svg+xml',
          url: '/favicon.svg',
        },
        {
          rel: 'icon',
          type: 'image/x-icon',
          url: '/favicon.ico',
        },
        {
          rel: 'apple-touch-icon',
          url: '/logo.png',
        },
      ],
    },
    components: {
      beforeDashboard: ['/components/payload/AdminDashboard'],
      providers: ['/components/payload/AdminHistoryGuard'],
      graphics: {
        Logo: '/components/payload/AdminLogo',
        Icon: '/components/payload/AdminIcon',
      },
    },
  },
  cors: allowedOrigins,
  csrf: allowedOrigins,
  collections: [
    Users,
    Media,
    Properties,
    Clients,
    ClientAvatars,
    Amenities,
    Neighborhoods,
    ContactSubmissions,
    ShowingAppointments,
    OpenHouses,
    Testimonials,
    BlogPosts,
    BuyerIntakeFormSubmissions,
    SavedListings,
    DDFSavedProperties,
    Referrals,
    RewardCoupons,
    NewsletterSubscribers,
    NewsletterCampaigns,
  ].map(withCollectionExportAction),
  globals: [MortgageCalculatorSettings, PersonalInformation],
  editor: lexicalEditor(),
  email: payloadResendEmailAdapter(),
  secret: process.env.PAYLOAD_SECRET || '',
  serverURL,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || process.env.DATABASE_URL_UNPOOLED || '',
      max: 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 15000,
    },
    push: true,
    beforeSchemaInit: [
      ({ schema }) => {
        return {
          ...schema,
          tables: {
            ...schema.tables,
            // 1. DDF Listings Table Protection & Mapping
            listings: pgTable('listings', {
              listing_key: text('listing_key').primaryKey(),
              city: text('city'),
              city_lc: text('city_lc'),
              postal_code: text('postal_code'),
              search_text: text('search_text'),
              list_price: numeric('list_price'),
              lease_amount: numeric('lease_amount'),
              listing_type: text('listing_type'),
              beds: integer('beds'),
              baths: numeric('baths'),
              sqft: integer('sqft'),
              property_sub_type: text('property_sub_type'),
              common_interest: text('common_interest'),
              waterfront: text('waterfront'),
              has_pool: text('has_pool'),
              has_fireplace: text('has_fireplace'),
              has_basement: text('has_basement'),
              entry_ts: timestamp('entry_ts'),
              modified_ts: timestamp('modified_ts'),
              modified_raw: text('modified_raw'),
              photos_change_ts: timestamp('photos_change_ts'),
              photos_change_raw: text('photos_change_raw'),
              office_key: text('office_key'),
              card: text('card'),
              detail: text('detail'),

              // NEW COLUMNS FOR FULL SYNC & MAPS
              latitude: doublePrecision('latitude'),
              longitude: doublePrecision('longitude'),
              standard_status: text('standard_status'),
              full_record: jsonb('full_record'),

              next_open_house: text('next_open_house'),
              synced_at: timestamp('synced_at'),
            }),
            // 2. Sync State Table Protection & Mapping
            sync_state: pgTable('sync_state', {
              name: text('name').primaryKey(),
              value: text('value'),
              updated_at: timestamp('updated_at'),
            }),
            // 3. Offices Table Protection & Mapping
            offices: pgTable('offices', {
              office_key: text('office_key').primaryKey(),
              name: text('name'),
              fetched_at: timestamp('fetched_at'),
            }),
          },
        }
      },
    ],
  }),
  sharp,
  plugins: [
    s3Storage({
      collections: {
        media: {
          generateFileURL: ({ filename }) => `${process.env.R2_PUBLIC_DOMAIN_MEDIA}/${filename}`,
        },
      },
      bucket: process.env.R2_BUCKET_MEDIA!,
      config: {
        credentials: {
          accessKeyId: process.env.R2_ACCESS_KEY_ID!,
          secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
        },
        region: 'auto',
        endpoint: process.env.R2_ENDPOINT!,
        forcePathStyle: true,
      },
    }),
    s3Storage({
      collections: {
        'client-avatars': {
          generateFileURL: ({ filename }) =>
            `${process.env.R2_PUBLIC_DOMAIN_CLIENT_AVATAR}/${filename}`,
        },
      },
      bucket: process.env.R2_BUCKET_CLIENT_AVATAR!,
      config: {
        credentials: {
          accessKeyId: process.env.R2_ACCESS_KEY_ID!,
          secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
        },
        region: 'auto',
        endpoint: process.env.R2_ENDPOINT!,
        forcePathStyle: true,
      },
    }),
  ],
})
