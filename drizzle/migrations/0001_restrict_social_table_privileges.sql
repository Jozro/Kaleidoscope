revoke all on public.profiles,public.user_roles,public.account_status,public.posts,public.comments,public.likes from public,anon,authenticated;
grant select on public.profiles,public.user_roles,public.account_status to authenticated;
grant update(full_name,username,school_id,avatar_path) on public.profiles to authenticated;
grant select,insert,delete on public.posts,public.comments,public.likes to authenticated;
grant update(image_path) on public.posts to authenticated;
grant all on public.profiles,public.user_roles,public.account_status,public.posts,public.comments,public.likes to service_role;