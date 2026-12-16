# Taipei Trip - Multi-language Travel Guide

An Astro-based interactive travel guide to Taipei with support for Traditional Chinese and Japanese.

## 🚀 Project Structure

```text
/
├── src/
│   ├── assets/              # Static assets (images, SVGs)
│   │   ├── astro.svg
│   │   └── background.svg
│   ├── components/          # Reusable React & Astro components
│   │   ├── LanguageSwitcher.astro    # Language selector UI
│   │   ├── Overview.tsx              # Interactive overview map
│   │   ├── SpotsMap.tsx              # Tourist spots visualization
│   │   ├── PhotoGallery.tsx          # Photo gallery component
│   │   ├── RegionsMap.tsx            # Regional map display
│   │   ├── SpotDetailNotes.tsx       # Spot details component
│   │   └── transportation/           # Transportation related components
│   │       ├── TransportationMap.tsx
│   │       └── BusesMapTable.tsx
│   ├── data/                # Content data files
│   │   ├── spots/           # Tourist spot data (multilingual)
│   │   │   ├── base.json    # English/base data
│   │   │   ├── zh-TW.json   # Traditional Chinese
│   │   │   └── ja.json      # Japanese
│   │   ├── cities/          # City information (multilingual)
│   │   ├── gallery.ts       # Photo gallery metadata
│   │   ├── spots.ts         # Spot data loading utility
│   │   ├── regions.geo.json # Geographic region data
│   │   └── transportation/  # Transportation data
│   │       └── buses.json
│   ├── layouts/             # Shared page layouts
│   │   └── Layout.astro     # Main site layout
│   ├── pages/               # Site pages & routes
│   │   ├── index.astro      # Home page (Chinese)
│   │   ├── ja/              # Japanese routes
│   │   │   ├── index.astro
│   │   │   ├── spots/
│   │   │   ├── gallery/
│   │   │   └── transportation/
│   │   ├── spots/           # Tourist spots pages
│   │   │   ├── index.astro
│   │   │   ├── [city].astro
│   │   │   └── SpotsPage.astro
│   │   ├── gallery/         # Photo gallery pages
│   │   │   ├── index.astro
│   │   │   └── [id].astro
│   │   └── transportation/  # Transportation info
│   │       ├── index.astro
│   │       ├── Header.astro
│   │       ├── MetroSection.astro
│   │       ├── BusesSection.astro
│   │       ├── AirportSection.astro
│   │       ├── MotorcyclesSection.astro
│   │       └── PaymentSection.astro
│   ├── utils/               # Utility functions
│   │   └── i18n.ts          # Internationalization helpers
│   └── constants/           # Constant values
├── astro.config.mjs         # Astro configuration
├── tsconfig.json            # TypeScript configuration
└── package.json
```

To learn more about the folder structure of an Astro project, refer to [our guide on project structure](https://docs.astro.build/en/basics/project-structure/).

## 🌐 Language Switching

This project supports **multilingual content** with seamless language switching between Traditional Chinese (正體中文) and Japanese (日本語).

### How Language Switching Works

1. **Language Switcher Component** (`LanguageSwitcher.astro`)
   - Provides an accessible dropdown menu for language selection
   - Displays flag emojis (🇹🇼 and 🇯🇵) for visual language identification
   - Stores user preference in browser localStorage with key `trip-language`

2. **i18n Utility** (`src/utils/i18n.ts`)
   - `resolveLanguage()`: Determines current language from URL route and localStorage
   - `getCurrentLanguage()`: Gets the user's selected language (fallback: Traditional Chinese)
   - `getLocalizedText()`: Retrieves translated text from bilingual objects
   - `onLanguageChange()`: Subscribes to language change events
   - `dispatchLanguageChange()`: Triggers language change events for reactive updates

3. **Multilingual Routes**
   - Chinese (default): `/`, `/spots`, `/gallery`, `/transportation`
   - Japanese: `/ja`, `/ja/spots`, `/ja/gallery`, `/ja/transportation`
   - Language preference persists across page navigation

4. **Data Structure**
   - Content files organized by language:
     - `base.json` - English/fallback data
     - `zh-TW.json` - Traditional Chinese
     - `ja.json` - Japanese
   - Components use `getLocalizedText()` to access the correct language version

### Language Preference Priority

1. URL locale (explicit route language like `/ja/...`)
2. Browser localStorage (`trip-language`)
3. Default language (Traditional Chinese)

## Admin gallery uploads

Protected admin routes use [Supabase Auth](https://supabase.com/docs/guides/auth) (email/password, SSR cookie sessions) and store new images in [Vercel Blob](https://vercel.com/docs/storage/vercel-blob).

### Supabase project setup

1. In the [Supabase Dashboard](https://supabase.com/dashboard), open your project → **Project Settings → API** and copy the **Project URL** and **publishable** key.
2. **Authentication → URL configuration:** set **Site URL** to your production origin; add **Redirect URLs** `http://localhost:4321/auth/callback` and `https://<your-production-domain>/auth/callback` (for invite / email-confirm links).
3. **Authentication → Providers → Email:** keep email/password enabled; disable **public sign-ups** for invite-only admins (recommended).
4. **Authentication → Email Templates → Invite user:** use a direct app callback link (recommended). The default `{{ .ConfirmationURL }}` hits `supabase.co/auth/v1/verify` and then `redirect_to` your **Site URL** with tokens only in the browser—easy to misconfigure. Prefer:

   ```html
   <p><a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=invite">Accept invitation</a></p>
   ```

   Keep **Site URL** as the site origin only (e.g. `http://localhost:4321`), not `/auth/callback`. If you keep `{{ .ConfirmationURL }}`, add `http://localhost:4321/auth/callback` to **Redirect URLs** so verify can send users there; the app still forwards hash/`?code=` logins on `/auth/callback`.

5. **Authentication → Users:** invite each admin by email. Set **app_metadata** on that user **before they accept** when possible, e.g. `{ "roles": ["admin"] }` (must match `SUPABASE_ADMIN_ROLE`). Authorization must use **app_metadata**, not `user_metadata` ([docs](https://supabase.com/docs/guides/auth/managing-user-data)). Re-send the invite after changing the email template or metadata—old emails keep the previous link.

### Inviting a new admin (checklist)

1. Set **Site URL** and **Redirect URLs** (see step 2 above). For local dev, Site URL is `http://localhost:4321`, not port 3000.
2. Invite the email in **Authentication → Users**.
3. Add `app_metadata.roles: ["admin"]` on that user.
4. User opens the invite link → `/auth/callback` → **Set password** (`/admin/set-password`) → gallery admin (`/admin`).
5. Later sign-ins use `/admin/login` with email and password.

If someone accepted an invite without the admin role, add `app_metadata` in the Dashboard, then use **Send password recovery** or send a new invite.

Only users whose `app_metadata.roles` includes the value of `SUPABASE_ADMIN_ROLE` can access `/admin`, upload images, or call `/api/admin/*`. There is no in-app user management UI.

### Environment variables

Copy variable names from [`.env.example`](.env.example) into `.env.local` (never commit secrets). Required:

- `PUBLIC_SUPABASE_URL`, `SUPABASE_KEY` (publishable/anon key from Supabase API settings)
- `SUPABASE_ADMIN_ROLE` — role name required for admin access (e.g. `admin`)
- `BLOB_READ_WRITE_TOKEN` from the Vercel Blob store linked to this project

Set the same values on the Vercel project (`taipei-trip-astro`) for Production and Preview.

After changing `.env` or `.env.local`, restart the dev server (`astro dev stop` then `astro dev --background`). Astro does not reload new environment variables in a running dev process; without `SUPABASE_ADMIN_ROLE`, every signed-in user is treated as non-admin (`forbidden`).

### Routes

| Path | Description |
|------|-------------|
| `/admin/login` | Sign-in page (email/password form) |
| `/auth/login` | POST handler for sign-in |
| `/auth/callback` | Email confirmation / OTP callback (invite uses `type=invite`) |
| `/auth/set-password` | POST handler after invite to save password |
| `/admin/set-password` | Choose password after accepting an invite |
| `/auth/logout` | Sign out |
| `/admin` | Overview (brief media summary) |

Authenticated admin pages (except login and set-password) use a sidebar: **Overview**, **Spots**, **Gallery**, and **Sign out** at the bottom.
| `/admin/gallery` | List gallery sections and photo counts |
| `/admin/gallery/[sectionId]` | Edit photos for one gallery section |
| `/admin/spots` | List travel spots for Taipei (default city), with photo previews |
| `/admin/spots/[city]` | Same list filtered to one city (`taipei`, `newtaipei`, `taoyuan`, `keelung`) |
| `/admin/spots/[slug]` | View and edit photos for one spot |
| `/admin/upload` | Redirects to `/admin/gallery` |

### Manifest storage

- **Gallery:** `gallery/manifest.json` in Vercel Blob. Before an admin saves a section, public pages use static URLs from [`src/data/gallery.ts`](src/data/gallery.ts). After **Submit changes** on a section edit page, that section’s manifest entry becomes the full source of truth (replaces static URLs for that section).
- **Spots:** `spots/manifest.json` in Vercel Blob. Same rule: first save for a spot replaces [`src/data/spots/base.json`](src/data/spots/base.json) photos for that slug. Public spot UI is unchanged; merged URLs are passed into the map at render time.

New image files upload to Blob under `gallery/{sectionId}/…` or `spots/{slug}/…`. Admins can set an optional caption and filename label per image; spot captions are stored but not shown on public spot pages.

**Migrate external URLs:** On `/admin/gallery/[sectionId]` or `/admin/spots/[slug]`, if any photo still points outside Vercel Blob (e.g. imgbb URLs from static data), use **Migrate external URLs to Blob** in the edit panel. That admin-only action downloads each image server-side and re-uploads it to Blob, then updates the gallery or spots manifest (captions and display names preserved). `POST /api/admin/gallery/{sectionId}/migrate` and `POST /api/admin/spots/{slug}/migrate` run the same logic.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).
