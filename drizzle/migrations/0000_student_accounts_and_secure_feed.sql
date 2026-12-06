create type public.app_role as enum ('STUDENT','ADMIN');
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null check (char_length(trim(full_name)) between 2 and 100),
 username text not null unique check (username ~ '^[a-z0-9_.]{3,30}$'),
 school_id text not null unique check (char_length(trim(school_id)) between 2 and 40),
 avatar_path text,
 created_at timestamptz not null default now()
);
grant select on public.profiles to authenticated;
grant update(full_name,username,school_id,avatar_path) on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create table public.user_roles (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 role public.app_role not null default 'STUDENT',
 unique(user_id,role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create table public.account_status (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 blocked boolean not null default false,
 changed_at timestamptz not null default now(),
 changed_by uuid references public.profiles(id)
);
grant select on public.account_status to authenticated;
grant all on public.account_status to service_role;
alter table public.account_status enable row level security;
create index account_status_changed_by_idx on public.account_status(changed_by);
create function public.has_role(_user_id uuid,_role public.app_role) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.user_roles where user_id=_user_id and role=_role); $$;
create function public.is_active(_user_id uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.account_status where user_id=_user_id and not blocked); $$;
create function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$ select public.is_active(auth.uid()) and public.has_role(auth.uid(),'ADMIN'); $$;
revoke all on function public.has_role(uuid,public.app_role),public.is_active(uuid),public.is_admin() from public,anon;
grant execute on function public.has_role(uuid,public.app_role),public.is_active(uuid),public.is_admin() to authenticated,service_role;
create policy profiles_read on public.profiles for select to authenticated using (id=auth.uid() or public.is_admin() or (public.is_active(auth.uid()) and public.is_active(id)));
create policy profiles_edit on public.profiles for update to authenticated using (id=auth.uid() and public.is_active(auth.uid())) with check(id=auth.uid() and public.is_active(auth.uid()));
create policy roles_read on public.user_roles for select to authenticated using(user_id=auth.uid() or public.is_admin());
create policy status_read on public.account_status for select to authenticated using(user_id=auth.uid() or public.is_admin());
create function public.create_student_profile() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.profiles(id,full_name,username,school_id) values(new.id,trim(new.raw_user_meta_data->>'full_name'),lower(trim(new.raw_user_meta_data->>'username')),upper(trim(new.raw_user_meta_data->>'school_id')));
 insert into public.user_roles(user_id,role) values(new.id,'STUDENT');
 insert into public.account_status(user_id) values(new.id);
 return new;
end; $$;
revoke all on function public.create_student_profile() from public,anon,authenticated;
create trigger create_student_profile after insert on auth.users for each row execute function public.create_student_profile();
create table public.posts (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null references public.profiles(id) on delete cascade,
 content text not null default '' check(char_length(content)<=5000),
 image_path text,
 created_at timestamptz not null default now(),
 check(char_length(trim(content))>0 or image_path is not null)
);
grant select,insert,delete on public.posts to authenticated;
grant update(image_path) on public.posts to authenticated;
grant all on public.posts to service_role;
alter table public.posts enable row level security;
create index posts_author_idx on public.posts(author_id);
create index posts_recent_idx on public.posts(created_at desc,id desc);
create policy posts_read on public.posts for select to authenticated using(public.is_admin() or (public.is_active(auth.uid()) and public.is_active(author_id)));
create policy posts_create on public.posts for insert to authenticated with check(author_id=auth.uid() and public.is_active(auth.uid()) and (image_path is null or image_path like auth.uid()::text||'/%'));
create policy posts_delete on public.posts for delete to authenticated using(public.is_admin() or (author_id=auth.uid() and public.is_active(auth.uid())));
create policy posts_remove_image on public.posts for update to authenticated using(public.is_admin()) with check(public.is_admin() and image_path is null);
create table public.comments (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.posts(id) on delete cascade,
 author_id uuid not null references public.profiles(id) on delete cascade,
 content text not null check(char_length(trim(content)) between 1 and 1000),
 created_at timestamptz not null default now()
);
grant select,insert,delete on public.comments to authenticated;
grant all on public.comments to service_role;
alter table public.comments enable row level security;
create index comments_post_idx on public.comments(post_id,created_at);
create index comments_author_idx on public.comments(author_id);
create policy comments_read on public.comments for select to authenticated using(public.is_admin() or (public.is_active(auth.uid()) and public.is_active(author_id) and exists(select 1 from public.posts p where p.id=post_id and public.is_active(p.author_id))));
create policy comments_create on public.comments for insert to authenticated with check(author_id=auth.uid() and public.is_active(auth.uid()) and exists(select 1 from public.posts p where p.id=post_id and public.is_active(p.author_id)));
create policy comments_delete on public.comments for delete to authenticated using(public.is_admin() or (author_id=auth.uid() and public.is_active(auth.uid())));
create table public.likes (
 post_id uuid not null references public.posts(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 primary key(post_id,user_id)
);
grant select,insert,delete on public.likes to authenticated;
grant all on public.likes to service_role;
alter table public.likes enable row level security;
create index likes_user_idx on public.likes(user_id);
create policy likes_read on public.likes for select to authenticated using(public.is_admin() or (public.is_active(auth.uid()) and public.is_active(user_id) and exists(select 1 from public.posts p where p.id=post_id and public.is_active(p.author_id))));
create policy likes_create on public.likes for insert to authenticated with check(user_id=auth.uid() and public.is_active(auth.uid()) and exists(select 1 from public.posts p where p.id=post_id and public.is_active(p.author_id)));
create policy likes_delete on public.likes for delete to authenticated using(user_id=auth.uid() and public.is_active(auth.uid()));
create function public.validate_avatar_path() returns trigger language plpgsql set search_path=public as $$ begin if new.avatar_path is not null and new.avatar_path not like new.id::text||'/%' then raise exception 'Invalid avatar path'; end if; return new; end; $$;
create trigger validate_avatar_path before insert or update on public.profiles for each row execute function public.validate_avatar_path();
revoke all on function public.validate_avatar_path() from public,anon,authenticated;
create policy media_upload on storage.objects for insert to authenticated with check(bucket_id='student-media' and public.is_active(auth.uid()) and (storage.foldername(name))[1]=auth.uid()::text);
create policy media_read on storage.objects for select to authenticated using(bucket_id='student-media' and (public.is_admin() or (public.is_active(auth.uid()) and ((storage.foldername(name))[1]=auth.uid()::text or exists(select 1 from public.posts p where p.image_path=name and public.is_active(p.author_id)) or exists(select 1 from public.profiles p where p.avatar_path=name and public.is_active(p.id))))));
create policy media_delete on storage.objects for delete to authenticated using(bucket_id='student-media' and (public.is_admin() or (public.is_active(auth.uid()) and (storage.foldername(name))[1]=auth.uid()::text)));
