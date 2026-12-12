# Klasic Workflow — starter project

A responsive Next.js application scaffold for Klasic Uniwear. It is designed to become an installable Progressive Web App (PWA) for phones and computers.

## What is included

- Responsive dashboard and navigation
- Order creation, search, filtering and status updates (starter UI state)
- Catalogue editor (starter UI state)
- Team, messages and order-detail screens (starter UI)
- PWA manifest
- Initial Supabase database schema for profiles, roles, orders, assignments, messages, mentions, notifications and audit activity

## Important status

This is a **starter codebase**, not a live multi-user production system yet. The visible sample orders and UI edits are currently held in browser memory. Authentication, secure row-level access policies, database CRUD, live chat, push notifications and staff invitations still need to be implemented and tested before real business use.

## Run locally

Requirements: Node.js 20.9+ and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

The Supabase values can be left blank while reviewing the UI. To connect a real database, create a Supabase project, copy its project URL and publishable key into `.env.local`, then apply `supabase/schema.sql` in the Supabase SQL editor. Do not put a Supabase secret/service-role key in browser code.

## Recommended production setup

- App hosting: Vercel
- Database, authentication, storage and realtime: Supabase
- Source control: a private GitHub repository

Before launch:
1. Implement Supabase sign-in and staff invitation flow.
2. Add role-based Row Level Security policies for every table.
3. Replace local UI state with authenticated database operations.
4. Add assignment notifications and per-order/team realtime messaging.
5. Add audit history, backups and due-date alert jobs.
6. Test on Android, iPhone, laptop and desktop.
7. Deploy to a domain controlled by Klasic Uniwear and enable HTTPS.

## PWA installation

After deployment over HTTPS, open the app URL on your phone. On Android/Chrome, use the browser menu and choose **Install app** or **Add to Home screen**. On iPhone/Safari, use **Share → Add to Home Screen**. On desktop Chrome/Edge, use the install icon in the address bar when available.

A service worker and app icons should be added and tested before calling the PWA fully installable/offline-capable.
