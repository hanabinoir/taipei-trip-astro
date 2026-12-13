/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    user?: {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
      [claim: string]: unknown;
    };
  }
}

interface ImportMetaEnv {
  readonly AUTH0_DOMAIN: string;
  readonly AUTH0_CLIENT_ID: string;
  readonly AUTH0_CLIENT_SECRET: string;
  readonly AUTH0_SECRET: string;
  readonly AUTH0_ADMIN_ROLE?: string;
  readonly AUTH0_BASE_URL?: string;
  readonly AUTH0_REDIRECT_URI?: string;
  readonly AUTH0_CALLBACK_PATH?: string;
  readonly VERCEL_URL?: string;
  readonly BLOB_READ_WRITE_TOKEN: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}