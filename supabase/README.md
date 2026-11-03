# Supabase database

The migrations in `migrations/` define the remote database schema for DOING-list.

## Current schema

- `public.todos`: authenticated users' Todo items and optional GitHub repository metadata
- `public.todo_checklist_items`: ordered checklist entries that are deleted with their parent Todo
- Row Level Security: authenticated users can only access their own Todo data
- Atomic RPC functions: create and update a Todo together with its checklist
- Idempotent local Todo import: browser UUIDs are preserved and already imported items are skipped

Apply migrations in filename order through the Supabase SQL Editor or a linked Supabase CLI project.

## GitHub authentication setup

1. Create a GitHub OAuth App.
2. Set its callback URL to `https://<project-ref>.supabase.co/auth/v1/callback`.
3. Enable GitHub in Supabase Authentication Providers and enter the OAuth client credentials.
4. Add `http://localhost:5173/login` and the production `/login` URL to Supabase Authentication URL Configuration.

The app uses one GitHub OAuth flow for both first-time registration and returning-user login.
