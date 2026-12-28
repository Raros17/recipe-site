# Supabase setup

The app remains usable in local-only mode until Supabase is configured. Local-only data stays in this browser and does not sync to other devices.

1. Create a free project at [supabase.com](https://supabase.com/).
2. In the Supabase SQL Editor, run the contents of `supabase-schema.sql`. If you already ran an earlier version, run the updated file again to add private-by-default link sharing and the bookmark, memo, basket, cooking-log, and shopping-check tables.
3. In Project Settings > API, copy the Project URL and the publishable key (or legacy `anon` key) into `supabase-config.js`.
   - These are browser-side public values. Never put a `service_role` or secret key in this file.
4. In Authentication > URL Configuration, set the Site URL to the deployed website URL. Add your local development URL (for example `http://localhost:8000`) to the Redirect URLs list.
5. Serve this folder from a local web server while developing, and deploy the static files to a static host. Opening `index.html` directly as a `file://` URL is not supported by Supabase authentication.
6. Create an account in the app, then sign in on each phone with the same account. If the account has no cloud recipes, existing recipes saved in this browser are imported automatically.
7. To share one recipe, open it and choose **링크 공유**. The app copies a read-only link that can be opened without signing in. Choose **공유 중지** to invalidate that link.

Email confirmation may be enabled by default in Supabase. If enabled, confirm the signup email before signing in. The `recipes` table is protected by row-level security so each account can only read and change its own records. A security-definer database function exposes only a recipe selected by its unguessable share token; shared recipe links are read-only and can be revoked. Recipe images are stored in the public `recipe-images` bucket; uploaded image URLs are public, while unshared recipe text remains private to its account.
