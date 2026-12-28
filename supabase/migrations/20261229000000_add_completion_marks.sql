begin;

alter table public.todos
  add column completion_mark text not null default 'none'
  check (completion_mark in ('none', 'check', 'cross'));

alter table public.todo_checklist_items
  add column completion_mark text not null default 'none'
  check (completion_mark in ('none', 'check', 'cross'));

-- Backfill marks without changing the timestamps of existing Todos and checklist items.
alter table public.todos disable trigger set_todos_updated_at;
alter table public.todo_checklist_items disable trigger set_todo_checklist_items_updated_at;
alter table public.todo_checklist_items disable trigger touch_todo_after_checklist_change;

update public.todos set completion_mark = 'check' where is_completed;
update public.todo_checklist_items set completion_mark = 'check' where is_completed;

alter table public.todos enable trigger set_todos_updated_at;
alter table public.todo_checklist_items enable trigger set_todo_checklist_items_updated_at;
alter table public.todo_checklist_items enable trigger touch_todo_after_checklist_change;

create or replace function public.update_todo_with_checklist(
  p_todo_id uuid, p_title text, p_deadline date, p_checklist jsonb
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
  set title = p_title, deadline = p_deadline
  where id = p_todo_id and user_id = current_user_id;

  if not found then
    raise exception 'Todo not found.' using errcode = 'P0002';
  end if;

  delete from public.todo_checklist_items where todo_id = p_todo_id;

  for checklist_item, checklist_position in
    select value, ordinality - 1
    from jsonb_array_elements(coalesce(p_checklist, '[]'::jsonb)) with ordinality
  loop
    insert into public.todo_checklist_items (
      id, todo_id, title, is_completed, completion_mark, position
    ) values (
      coalesce(nullif(checklist_item ->> 'id', '')::uuid, gen_random_uuid()),
      p_todo_id,
      checklist_item ->> 'title',
      coalesce((checklist_item ->> 'is_completed')::boolean, false),
      coalesce(checklist_item ->> 'completion_mark',
        case when coalesce((checklist_item ->> 'is_completed')::boolean, false) then 'check' else 'none' end),
      checklist_position::integer
    );
  end loop;
end;
$$;

commit;
