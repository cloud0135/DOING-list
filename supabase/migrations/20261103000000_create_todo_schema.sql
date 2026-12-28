create table public.todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  is_completed boolean not null default fal  gcloud config get-value projectse,
  deadline date,
  github_repository_id bigint,
  github_repository_name text,
  github_repository_owner text,
  github_repository_url text,
  github_default_branch text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint todos_title_length check (char_length(btrim(title)) between 1 and 200),
  constraint todos_repository_fields_consistent check (
    (
      github_repository_id is null
      and github_repository_name is null
      and github_repository_owner is null
      and github_repository_url is null
      and github_default_branch is null
    )
    or
    (
      github_repository_id is not null
      and nullif(btrim(github_repository_name), '') is not null
      and nullif(btrim(github_repository_owner), '') is not null
      and nullif(btrim(github_repository_url), '') is not null
      and nullif(btrim(github_default_branch), '') is not null
    )
  )
);

create table public.todo_checklist_items (
  id uuid primary key default gen_random_uuid(),
  todo_id uuid not null references public.todos (id) on delete cascade,
  title text not null,
  is_completed boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint todo_checklist_items_title_length check (
    char_length(btrim(title)) between 1 and 500
  ),
  constraint todo_checklist_items_position_nonnegative check (position >= 0),
  constraint todo_checklist_items_todo_position_key unique (todo_id, position)
);

create index todos_user_deadline_idx
  on public.todos (user_id, deadline asc nulls last, created_at asc);

create index todos_user_created_at_idx
  on public.todos (user_id, created_at asc);

create index todos_user_title_idx
  on public.todos (user_id, title asc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;http://192.168.0.112:5173/login

create trigger set_todos_updated_at
before update on public.todos
for each row execute function public.set_updated_at();

create trigger set_todo_checklist_items_updated_at
before update on public.todo_checklist_items
for each row execute function public.set_updated_at();

alter table public.todos enable row level security;
alter table public.todo_checklist_items enable row level security;

create policy "Users can manage their own todos"
on public.todos
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can manage checklist items for their own todos"
on public.todo_checklist_items
for all
to authenticated
using (
  exists (
    select 1
    from public.todos
    where todos.id = todo_checklist_items.todo_id
      and todos.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.todos
    where todos.id = todo_checklist_items.todo_id
      and todos.user_id = (select auth.uid())
  )
);

revoke all on table public.todos from anon;
revoke all on table public.todo_checklist_items from anon;

grant select, insert, update, delete on table public.todos to authenticated;
grant select, insert, update, delete on table public.todo_checklist_items to authenticated;

comment on table public.todos is 'Todo items owned by authenticated users.';
comment on table public.todo_checklist_items is 'Ordered checklist items that belong to a todo.';
