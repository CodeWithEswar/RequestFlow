# Supabase Google OAuth Setup Guide

Follow these steps to enable real Google sign-in (`AUTH_MODE=supabase`). You do **not** need this setup for local demonstration mode (`npm run demo:dev`).

## 1. Create a Supabase Project

1. Open the [Supabase Dashboard](https://supabase.com/dashboard) and create a project (e.g. `RequestFlow`).
2. Under **Project Settings → API** (or **API Keys**), copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** (`sb_publishable_...`, or legacy `anon` key) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Do **not** use the `service_role` / secret key for ordinary authentication, and never prefix secrets with `NEXT_PUBLIC_`.

## 2. Create a Google Cloud OAuth Client

1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a project.
3. Configure **OAuth consent screen** (External or Internal, add app name `RequestFlow`, support email, and test users if in Testing mode).
4. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID** and choose **Web application**.
5. Add the **Google-to-Supabase** authorized redirect URI (NOT the Next.js callback):
   ```text
   https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback
   ```
   Copy the exact callback URL shown in your Supabase Google provider settings.
6. Copy the generated **Client ID** and **Client Secret**.

## 3. Enable Google in Supabase Authentication

1. In Supabase Dashboard, go to **Authentication → Providers → Google**.
2. Enable Google and paste your Google **Client ID** and **Client Secret**.
3. Save changes.

## 4. Configure Supabase URLs

In **Authentication → URL Configuration**:

- **Site URL** (local dev):
  ```text
  http://localhost:3000
  ```
- **Additional Redirect URLs** (Supabase-to-application callback URL):
  ```text
  http://localhost:3000/auth/callback
  ```
  For a future production deployment, add:
  ```text
  https://<your-production-domain>/auth/callback
  ```

### Callback URL Distinction

- **Google → Supabase:** `https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback` (registered in Google Cloud Console)
- **Supabase → RequestFlow:** `http://localhost:3000/auth/callback` (registered in Supabase URL Configuration)

## 5. Configure Local Environment Variables

In `.env.local` (never commit this file):

```env
AUTH_MODE=supabase
ENABLE_LOCAL_DEMO_AUTH=false
APP_ORIGIN=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://<YOUR_PROJECT_REF>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<YOUR_PUBLISHABLE_KEY>
```

Keep `DATABASE_URL="file:./requestflow.db"` in `.env`.

## 6. Initialize the App Database & Test

```bash
npm run db:generate
npm run db:deploy
npm run dev
```

Visit `http://localhost:3000/login`, click **Continue with Google**, complete consent, and verify:
- Redirect lands on `/dashboard` with your Google name, email, avatar, and `Creator` role.
- Refreshing preserves the session.
- Signing out returns to `/login` and clears session cookies.

To grant `Reviewer` access to your verified Google user:

```bash
npm run auth:assign-role -- --email your-email@gmail.com --role Reviewer
```
