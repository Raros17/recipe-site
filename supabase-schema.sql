create table if not exists public.recipes (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  category text not null default '기타',
  time text not null default '',
  image text not null default '',
  ingredients text not null default '',
  steps text not null default '',
  created_at timestamptz not null default now()
);

alter table public.recipes
  add column if not exists share_token uuid;

create unique index if not exists recipes_share_token_key
  on public.recipes (share_token)
  where share_token is not null;

alter table public.recipes enable row level security;

drop policy if exists "Users can view their own recipes" on public.recipes;
drop policy if exists "Owners and shared recipes are readable" on public.recipes;
create policy "Users can view their own recipes"
  on public.recipes for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own recipes" on public.recipes;
create policy "Users can insert their own recipes"
  on public.recipes for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own recipes" on public.recipes;
create policy "Users can update their own recipes"
  on public.recipes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own recipes" on public.recipes;
create policy "Users can delete their own recipes"
  on public.recipes for delete
  using (auth.uid() = user_id);

revoke all on public.recipes from anon, public;
grant select on public.recipes to authenticated;
grant insert, update, delete on public.recipes to authenticated;

create or replace function public.get_shared_recipe(p_share_token uuid)
returns table (
  id text,
  name text,
  category text,
  "time" text,
  image text,
  ingredients text,
  steps text,
  share_token uuid
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.name, r.category, r.time as "time", r.image, r.ingredients, r.steps, r.share_token
  from public.recipes as r
  where r.share_token = p_share_token;
$$;

revoke all on function public.get_shared_recipe(uuid) from public;
grant execute on function public.get_shared_recipe(uuid) to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'recipe-images',
  'recipe-images',
  true,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Recipe images are publicly readable" on storage.objects;
create policy "Recipe images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'recipe-images');

drop policy if exists "Users can upload their own recipe images" on storage.objects;
create policy "Users can upload their own recipe images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'recipe-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update their own recipe images" on storage.objects;
create policy "Users can update their own recipe images"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'recipe-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'recipe-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their own recipe images" on storage.objects;
create policy "Users can delete their own recipe images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'recipe-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create table if not exists public.recipe_personal_states (
  recipe_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  bookmarked boolean not null default false,
  in_basket boolean not null default false,
  memo text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

alter table public.recipe_personal_states enable row level security;
drop policy if exists "Users manage their own recipe states" on public.recipe_personal_states;
create policy "Users manage their own recipe states"
  on public.recipe_personal_states for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
grant select, insert, update, delete on public.recipe_personal_states to authenticated;

create table if not exists public.cooking_logs (
  id uuid primary key default gen_random_uuid(),
  recipe_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  cooked_at timestamptz not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists cooking_logs_user_recipe_idx
  on public.cooking_logs (user_id, recipe_id, cooked_at desc);

alter table public.cooking_logs enable row level security;
drop policy if exists "Users manage their own cooking logs" on public.cooking_logs;
create policy "Users manage their own cooking logs"
  on public.cooking_logs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
grant select, insert, update, delete on public.cooking_logs to authenticated;

create table if not exists public.shopping_checks (
  ingredient_key text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  checked boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, ingredient_key)
);

alter table public.shopping_checks enable row level security;
drop policy if exists "Users manage their own shopping checks" on public.shopping_checks;
create policy "Users manage their own shopping checks"
  on public.shopping_checks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
grant select, insert, update, delete on public.shopping_checks to authenticated;
