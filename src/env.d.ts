/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    user?: {
      id: string;
      email?: string;
      name?: string;
      app_metadata?: {
        roles?: string[];
        [key: string]: unknown;
      };
    };
  }
}

interface ImportMetaEnv {
  readonly PUBLIC_SUPABASE_URL: string;
  readonly PUBLIC_SUPABASE_PUBLISHABLE_KEY: string;
  /** @deprecated Use PUBLIC_SUPABASE_PUBLISHABLE_KEY */
  readonly PUBLIC_SUPABASE_KEY?: string;
  readonly SUPABASE_ADMIN_ROLE: string;
  readonly SITE_URL?: string;
  readonly VERCEL_URL?: string;
  readonly BLOB_READ_WRITE_TOKEN: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}