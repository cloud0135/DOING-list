create function public.create_todo_with_checklist(
  p_title text,
  p_deadline date default null,
  p_checklist jsonb default '[]'::jsonb,
  p_github_repository_id bigint default null,
  p_github_repository_name text default null,
  p_github_repository_owner text default null,
  p_github_repository_url text default null,
  p_github_default_branch text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  new_todo_id uuid;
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
    user_id,
    title,
    deadline,
    github_repository_id,
    github_repository_name,
    github_repository_owner,
    github_repository_url,
    github_default_branch
  )
  values (
    current_user_id,
    p_title,
    p_deadline,
    p_github_repository_id,
    p_github_repository_name,
    p_github_repository_owner,
    p_github_repository_url,
    p_github_default_branch
  )
  returning id into new_todo_id;

  for checklist_item, checklist_position in
    select value, ordinality - 1
    from jsonb_array_elements(coalesce(p_checklist, '[]'::jsonb)) with ordinality
  loop
    insert into public.todo_checklist_items (
      id,
      todo_id,
      title,
      is_completed,
      position
    )
    values (
      coalesce(nullif(checklist_item ->> 'id', '')::uuid, gen_random_uuid()),
      new_todo_id,
      checklist_item ->> 'title',
      coalesce((checklist_item ->> 'is_completed')::boolean, false),
      checklist_position::integer
    );
  end loop;

  return new_todo_id;
end;
$$;

create function public.update_todo_with_checklist(
  p_todo_id uuid,
  p_title text,
  p_deadline date,
  p_checklist jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  checklist_item jsonb;
  checklist_position bigint;
begin
  if current_user_id is null then
    raise exception 'Authentication is required.' using errcode = '42501';
  end if;

  if jsonb_typeof(coalesce(p_checklist, '[]'::jsonb)) <> 'array' then
    raise exception 'Checklist must be a JSON array.' using errcode = '22023';
  end if;

  update public.todos
  set title = p_title,
      deadline = p_deadline
  where id = p_todo_id
    and user_id = current_user_id;

  if not found then
    raise exception 'Todo not found.' using errcode = 'P0002';
  end if;

  delete from public.todo_checklist_items
  where todo_id = p_todo_id;

  for checklist_item, checklist_position in
    select value, ordinality - 1
    from jsonb_array_elements(coalesce(p_checklist, '[]'::jsonb)) with ordinality
  loop
    insert into public.todo_checklist_items (
      id,
      todo_id,
      title,
      is_completed,
      position
    )
    values (
      coalesce(nullif(checklist_item ->> 'id', '')::uuid, gen_random_uuid()),
      p_todo_id,
      checklist_item ->> 'title',
      coalesce((checklist_item ->> 'is_completed')::boolean, false),
      checklist_position::integer
    );
  end loop;
end;
$$;

create function public.touch_todo_from_checklist()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.todos
  set updated_at = now()
  where id = new.todo_id;

  return new;
end;
$$;

create trigger touch_todo_after_checklist_change
after insert or update on public.todo_checklist_items
for each row execute function public.touch_todo_from_checklist();

revoke all on function public.create_todo_with_checklist(
  text, date, jsonb, bigint, text, text, text, text
) from public;

revoke all on function public.update_todo_with_checklist(
  uuid, text, date, jsonb
) from public;

revoke all on function public.touch_todo_from_checklist() from public;

grant execute on function public.create_todo_with_checklist(
  text, date, jsonb, bigint, text, text, text, text
) to authenticated;

grant execute on function public.update_todo_with_checklist(
  uuid, text, date, jsonb
) to authenticated;

comment on function public.create_todo_with_checklist(
  text, date, jsonb, bigint, text, text, text, text
) is 'Creates a Todo and its checklist atomically for the authenticated user.';

comment on function public.update_todo_with_checklist(
  uuid, text, date, jsonb
) is 'Updates a Todo and replaces its checklist atomically for the authenticated owner.';

comment on function public.touch_todo_from_checklist()
is 'Keeps the parent Todo timestamp in sync with checklist changes.';
