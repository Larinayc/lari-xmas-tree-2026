# lari-xmas-tree-2026

A Vite + React + TypeScript + Tailwind CSS web app with Supabase and Vercel setup.

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your local environment file:

   ```bash
   cp .env.example .env.local
   ```

   Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from your Supabase project (**Project Settings → API**).

3. Run the Vite dev server:

   ```bash
   npm run dev
   ```

## Vercel Setup (Frontend + Optional Serverless Functions)

Vercel auto-detects Vite and builds `dist/`. Any serverless endpoints (for example, calling an AI model with a secret API key) live in `api/*.ts` (see `api/health.ts`).

To run both Vite and `api/` serverless functions locally:

```bash
npm run vercel:dev
```

For deployment, import the GitHub repo on [vercel.com](https://vercel.com), add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (plus any server-only keys without `VITE_`) in **Project Settings → Environment Variables**, and deploy.

## Local Supabase CLI (Optional)

If you ever want to run Supabase locally via Docker instead of the cloud project:

```bash
npm run supabase:start
npm run supabase:status
```
