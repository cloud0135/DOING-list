create function public.import_local_todo_with_checklist(
  p_id uuid,
  p_title text,
  p_is_completed boolean,
  p_deadline date,
  p_created_at timestamptz,
  p_updated_at timestamptz,
  p_checklist jsonb,
  p_github_repository_id bigint,
  p_github_repository_name text,
  p_github_repository_owner text,
  p_github_repository_url text,
  p_github_default_branch text
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  imported_todo_id uuid;
  checklist_item jsonb;
  checklist_position bigint;
begin
  if current_user_id is null then
    raise exception 'Authentication is required.' using errcode = '42501';
  end if;

  if jsonb_typeof(coalesce(p_checklist, '[]'::jsonb)) <> 'array' then
    raise exception 'Checklist must be a JSON array.' using errcode = '22023';
  end if;

  insert into public.todos (
    id,
    user_id,
    title,
    is_completed,
    deadline,
    github_repository_id,
    github_repository_name,
    github_repository_owner,
    github_repository_url,
    github_default_branch,
    created_at,
    updated_at
  )
  values (
    p_id,
    current_user_id,
    p_title,
    p_is_completed,
    p_deadline,
    p_github_repository_id,
    p_github_repository_name,
    p_github_repository_owner,
    p_github_repository_url,
    p_github_default_branch,
    p_created_at,
    p_updated_at
  )
  on conflict (id) do nothing
  returning id into imported_todo_id;

  if imported_todo_id is null then
    if exists (
      select 1
      from public.todos
      where id = p_id
        and user_id = current_user_id
    ) then
      return false;
    end if;

    raise exception 'Todo identifier is unavailable.' using errcode = '23505';
  end if;

  for checklist_item, checklist_position in
    select value, ordinality - 1
    from jsonb_array_elements(coalesce(p_checklist, '[]'::jsonb)) with ordinality
  loop
    insert into public.todo_checklist_items (
      id,
      todo_id,
      title,
      is_completed,
      position,
      created_at,
      updated_at
    )
    values (
      coalesce(nullif(checklist_item ->> 'id', '')::uuid, gen_random_uuid()),
      imported_todo_id,
      checklist_item ->> 'title',
      coalesce((checklist_item ->> 'is_completed')::boolean, false),
      checklist_position::integer,
      p_created_at,
      p_updated_at
    );
  end loop;

  return true;
end;
$$;

revoke all on function public.import_local_todo_with_checklist(
  uuid, text, boolean, date, timestamptz, timestamptz, jsonb,
  bigint, text, text, text, text
) from public;

grant execute on function public.import_local_todo_with_checklist(
  uuid, text, boolean, date, timestamptz, timestamptz, jsonb,
  bigint, text, text, text, text
) to authenticated;

comment on function public.import_local_todo_with_checklist(
  uuid, text, boolean, date, timestamptz, timestamptz, jsonb,
  bigint, text, text, text, text
) is 'Imports one browser Todo atomically and skips an item already imported with the same UUID.';
