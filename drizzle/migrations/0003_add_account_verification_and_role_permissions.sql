ALTER TABLE public.profiles
  ADD COLUMN institution text NOT NULL DEFAULT 'Institución Educativa Normal Superior Montes de María',
  ADD COLUMN relation_with_student text;
ALTER TABLE public.profiles DROP CONSTRAINT profiles_school_id_key;
ALTER TABLE public.profiles DROP CONSTRAINT profiles_school_id_check;
ALTER TABLE public.profiles ALTER COLUMN school_id SET DEFAULT '';
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_school_id_check CHECK (school_id = '' OR char_length(trim(school_id)) BETWEEN 2 AND 40),
  ADD CONSTRAINT profiles_institution_check CHECK (char_length(trim(institution)) BETWEEN 2 AND 150),
  ADD CONSTRAINT profiles_relation_check CHECK (relation_with_student IS NULL OR relation_with_student IN ('father','mother','grandparent','sibling','aunt_uncle','legal_representative','other'));
CREATE UNIQUE INDEX profiles_student_school_id_key ON public.profiles(school_id) WHERE school_id <> '';
CREATE UNIQUE INDEX user_roles_one_per_account ON public.user_roles(user_id);
ALTER TABLE public.user_roles ALTER COLUMN role SET DEFAULT 'student';
ALTER TABLE public.account_status
  ADD COLUMN verification_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN reviewed_at timestamptz;
UPDATE public.account_status SET verification_status = 'approved', reviewed_at = now();
ALTER TABLE public.account_status
  ADD CONSTRAINT account_status_verification_check CHECK (verification_status IN ('pending','approved','rejected','suspended'));
CREATE INDEX account_status_verification_idx ON public.account_status(verification_status);
CREATE INDEX account_status_reviewed_by_idx ON public.account_status(reviewed_by);

CREATE OR REPLACE FUNCTION public.is_active(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.account_status
    WHERE user_id = _user_id AND NOT blocked AND verification_status = 'approved'
  )
$$;
CREATE OR REPLACE FUNCTION public.can_moderate(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_active(_user_id) AND EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role IN ('teacher','admin')
  )
$$;
CREATE OR REPLACE FUNCTION public.can_publish(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_active(_user_id) AND EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role IN ('student','teacher','admin')
  )
$$;
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.can_moderate(auth.uid())
$$;
REVOKE ALL ON FUNCTION public.is_active(uuid), public.can_moderate(uuid), public.can_publish(uuid), public.is_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_active(uuid), public.can_moderate(uuid), public.can_publish(uuid), public.is_admin() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.create_student_profile()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  requested_role text := lower(trim(coalesce(new.raw_user_meta_data->>'profile_type','student')));
  student_school_id text := upper(trim(coalesce(new.raw_user_meta_data->>'school_id','')));
  student_relation text := lower(trim(coalesce(new.raw_user_meta_data->>'relation_with_student','')));
BEGIN
  IF requested_role NOT IN ('student','teacher','admin','father','mother','legal_representative','family_member','other') THEN
    RAISE EXCEPTION 'Tipo de perfil no válido';
  END IF;
  IF requested_role = 'student' THEN
    IF char_length(student_school_id) NOT BETWEEN 2 AND 40 THEN
      RAISE EXCEPTION 'School ID no válido';
    END IF;
    student_relation := NULL;
  ELSE
    student_school_id := '';
    IF requested_role IN ('father','mother','legal_representative','family_member','other') THEN
      IF student_relation NOT IN ('father','mother','grandparent','sibling','aunt_uncle','legal_representative','other') THEN
        RAISE EXCEPTION 'Relación con el estudiante no válida';
      END IF;
    ELSE
      student_relation := NULL;
    END IF;
  END IF;
  INSERT INTO public.profiles(id,full_name,username,school_id,institution,relation_with_student)
  VALUES(
    new.id,
    trim(new.raw_user_meta_data->>'full_name'),
    lower(trim(new.raw_user_meta_data->>'username')),
    student_school_id,
    'Institución Educativa Normal Superior Montes de María',
    student_relation
  );
  INSERT INTO public.user_roles(user_id,role) VALUES(new.id,requested_role::public.app_role);
  INSERT INTO public.account_status(user_id,verification_status) VALUES(new.id,'pending');
  RETURN new;
END
$$;
REVOKE ALL ON FUNCTION public.create_student_profile() FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.validate_profile_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE account_role public.app_role;
BEGIN
  SELECT role INTO account_role FROM public.user_roles WHERE user_id = new.id;
  IF account_role = 'student' THEN
    IF char_length(trim(new.school_id)) NOT BETWEEN 2 AND 40 OR new.relation_with_student IS NOT NULL THEN
      RAISE EXCEPTION 'Datos de estudiante no válidos';
    END IF;
  ELSE
    IF new.school_id IS DISTINCT FROM old.school_id THEN
      RAISE EXCEPTION 'El School ID solo es editable para estudiantes';
    END IF;
    IF account_role IN ('father','mother','legal_representative','family_member','other') THEN
      IF new.relation_with_student NOT IN ('father','mother','grandparent','sibling','aunt_uncle','legal_representative','other') THEN
        RAISE EXCEPTION 'Relación con el estudiante no válida';
      END IF;
    ELSIF new.relation_with_student IS NOT NULL THEN
      RAISE EXCEPTION 'La relación familiar solo corresponde a acudientes';
    END IF;
  END IF;
  RETURN new;
END
$$;
REVOKE ALL ON FUNCTION public.validate_profile_fields() FROM public, anon, authenticated;
CREATE TRIGGER validate_profile_fields BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.validate_profile_fields();

DROP POLICY IF EXISTS profiles_read ON public.profiles;
CREATE POLICY profiles_read ON public.profiles FOR SELECT TO authenticated
USING (id = auth.uid() OR public.is_admin() OR (public.is_active(auth.uid()) AND public.is_active(id)));
DROP POLICY IF EXISTS profiles_edit ON public.profiles;
CREATE POLICY profiles_edit ON public.profiles FOR UPDATE TO authenticated
USING (id = auth.uid() AND public.is_active(auth.uid()))
WITH CHECK (id = auth.uid() AND public.is_active(auth.uid()));
DROP POLICY IF EXISTS roles_read ON public.user_roles;
CREATE POLICY roles_read ON public.user_roles FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS status_read ON public.account_status;
CREATE POLICY status_read ON public.account_status FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS posts_read ON public.posts;
CREATE POLICY posts_read ON public.posts FOR SELECT TO authenticated
USING (public.is_admin() OR (public.is_active(auth.uid()) AND public.is_active(author_id)));
DROP POLICY IF EXISTS posts_create ON public.posts;
CREATE POLICY posts_create ON public.posts FOR INSERT TO authenticated
WITH CHECK (author_id = auth.uid() AND public.can_publish(auth.uid()) AND (image_path IS NULL OR image_path LIKE auth.uid()::text || '/%'));
DROP POLICY IF EXISTS posts_delete ON public.posts;
CREATE POLICY posts_delete ON public.posts FOR DELETE TO authenticated
USING (public.is_admin() OR (author_id = auth.uid() AND public.can_publish(auth.uid())));
DROP POLICY IF EXISTS posts_remove_image ON public.posts;
CREATE POLICY posts_remove_image ON public.posts FOR UPDATE TO authenticated
USING (public.is_admin()) WITH CHECK (public.is_admin() AND image_path IS NULL);
DROP POLICY IF EXISTS comments_read ON public.comments;
CREATE POLICY comments_read ON public.comments FOR SELECT TO authenticated
USING (public.is_admin() OR (public.is_active(auth.uid()) AND public.is_active(author_id) AND EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND public.is_active(p.author_id))));
DROP POLICY IF EXISTS comments_create ON public.comments;
CREATE POLICY comments_create ON public.comments FOR INSERT TO authenticated
WITH CHECK (author_id = auth.uid() AND public.is_active(auth.uid()) AND EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND public.is_active(p.author_id)));
DROP POLICY IF EXISTS comments_delete ON public.comments;
CREATE POLICY comments_delete ON public.comments FOR DELETE TO authenticated
USING (public.is_admin() OR (author_id = auth.uid() AND public.is_active(auth.uid())));
DROP POLICY IF EXISTS likes_read ON public.likes;
CREATE POLICY likes_read ON public.likes FOR SELECT TO authenticated
USING (public.is_admin() OR (public.is_active(auth.uid()) AND public.is_active(user_id) AND EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND public.is_active(p.author_id))));
DROP POLICY IF EXISTS likes_create ON public.likes;
CREATE POLICY likes_create ON public.likes FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid() AND public.can_publish(auth.uid()) AND EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND public.is_active(p.author_id)));
DROP POLICY IF EXISTS likes_delete ON public.likes;
CREATE POLICY likes_delete ON public.likes FOR DELETE TO authenticated
USING (user_id = auth.uid() AND public.can_publish(auth.uid()));
DROP POLICY IF EXISTS media_upload ON storage.objects;
CREATE POLICY media_upload ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'student-media' AND public.is_active(auth.uid()) AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS media_read ON storage.objects;
CREATE POLICY media_read ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'student-media' AND (public.is_admin() OR (public.is_active(auth.uid()) AND ((storage.foldername(name))[1] = auth.uid()::text OR EXISTS (SELECT 1 FROM public.posts p WHERE p.image_path = name AND public.is_active(p.author_id)) OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.avatar_path = name AND public.is_active(p.id))))));
DROP POLICY IF EXISTS media_delete ON storage.objects;
CREATE POLICY media_delete ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'student-media' AND (public.is_admin() OR (public.is_active(auth.uid()) AND (storage.foldername(name))[1] = auth.uid()::text)));

GRANT SELECT ON public.profiles, public.user_roles, public.account_status TO authenticated;
GRANT UPDATE(full_name,username,school_id,relation_with_student,avatar_path) ON public.profiles TO authenticated;
GRANT SELECT,INSERT,DELETE ON public.posts,public.comments,public.likes TO authenticated;
GRANT UPDATE(image_path) ON public.posts TO authenticated;
GRANT ALL ON public.profiles,public.user_roles,public.account_status,public.posts,public.comments,public.likes TO service_role;

UPDATE public.user_roles ur SET role = 'admin'
FROM auth.users au
WHERE au.id = ur.user_id AND au.email = 'jjrodelocaro@gmail.com' AND au.email_confirmed_at IS NOT NULL;
UPDATE public.account_status s SET verification_status = 'approved'
FROM auth.users au
WHERE au.id = s.user_id AND au.email = 'jjrodelocaro@gmail.com' AND au.email_confirmed_at IS NOT NULL;