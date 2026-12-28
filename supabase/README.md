# Supabase database

The migrations in `migrations/` define the remote database schema for DOING-list.

## Current schema

- `public.todos`: authenticated users' Todo items and optional GitHub repository metadata
- `public.todo_checklist_items`: ordered checklist entries that are deleted with their parent Todo
- Row Level Security: authenticated users can only access their own Todo data
- Atomic RPC functions: create and update a Todo together with its checklist
- Idempotent local Todo import: browser UUIDs are preserved and already imported items are skipped

Apply migrations in filename order through the Supabase SQL Editor or a linked Supabase CLI project.

## Where are the SQL files?

They are in this repository:

1. [`20261103000000_create_todo_schema.sql`](./migrations/20261103000000_create_todo_schema.sql)
2. [`20261103010000_add_todo_crud_functions.sql`](./migrations/20261103010000_add_todo_crud_functions.sql)
3. [`20261103020000_import_local_todos.sql`](./migrations/20261103020000_import_local_todos.sql)
4. [`20261229000000_add_completion_marks.sql`](./migrations/20261229000000_add_completion_marks.sql)

If you do not see them in your editor, open the project folder `supabase/migrations` directly. They are plain `.sql` files and are not executed automatically by the web app.

## Apply the SQL through the Supabase Dashboard

For the first production setup, the simplest method is:

1. Open the Supabase Dashboard and select the project used by DOING-list.
2. In the left menu, open **SQL Editor** and choose **New query**.
3. Open the first migration file above, copy its entire contents, paste it into the editor, and click **Run**.
4. Repeat in filename order for each remaining file.
5. Open **Table Editor** and confirm that `todos` and `todo_checklist_items` both have a `completion_mark` column.

Run each file once, in order. If a migration has already been applied, do not run it again blindly. Check the existing tables/functions first or use the Supabase CLI migration history.

For a project that already has the first three migrations, run only the completion marks migration before using an app build that reads `completion_mark`.

## Configure the production URL

After Cloud Run deployment, copy the service URL, for example `https://doing-list-xxxxx-an.a.run.app`.

In the Supabase Dashboard, open **Authentication → URL Configuration**.

Set:

- **Site URL**: `https://doing-list-xxxxx-an.a.run.app`
- **Redirect URLs**: add `https://doing-list-xxxxx-an.a.run.app/login`

Keep `http://localhost:5173/login` in Redirect URLs for local testing. The production URL must use `https` and must match the Cloud Run URL exactly.

## GitHub authentication setup

1. Create a GitHub OAuth App.
2. Set its callback URL to `https://<project-ref>.supabase.co/auth/v1/callback`.
3. Enable GitHub in Supabase Authentication Providers and enter the OAuth client credentials.
4. Add `http://localhost:5173/login` and the production `/login` URL to Supabase Authentication URL Configuration.

The app uses one GitHub OAuth flow for both first-time registration and returning-user login.
