import type { AstroCookies } from 'astro';

export type AuthStoreOptions = {
  cookies: AstroCookies;
  request: Request;
};