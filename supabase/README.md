# Supabase database

The migrations in `migrations/` define the remote database schema for DOING-list.

## Current schema

- `public.todos`: authenticated users' Todo items and optional GitHub repository metadata
- `public.todo_checklist_items`: ordered checklist entries that are deleted with their parent Todo
- Row Level Security: authenticated users can only access their own Todo data
- Atomic RPC functions: create and update a Todo together with its checklist

Apply migrations in filename order through the Supabase SQL Editor or a linked Supabase CLI project.
