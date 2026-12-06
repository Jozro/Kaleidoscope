ALTER TABLE public.role_change_audit ADD COLUMN profile_before jsonb NOT NULL DEFAULT '{}'::jsonb, ADD COLUMN profile_after jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE OR REPLACE FUNCTION public.correct_user_role(_target uuid, _expected_role public.app_role, _new_role public.app_role, _school_id text DEFAULT NULL, _relation text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE actor uuid := auth.uid(); previous public.app_role; saved_school text; saved_relation text; role_count integer; before_fields jsonb;
BEGIN
 IF actor IS NULL OR NOT public.is_active(actor) OR NOT public.has_role(actor,'admin') THEN
  RAISE EXCEPTION 'Solo administradores aprobados pueden cambiar roles.';
 END IF;
 IF actor = _target THEN RAISE EXCEPTION 'No puedes cambiar tu propio rol.'; END IF;
 PERFORM 1 FROM public.account_status WHERE user_id=actor FOR SHARE;
 PERFORM 1 FROM public.user_roles WHERE user_id=actor FOR SHARE;
 IF NOT public.is_active(actor) OR NOT public.has_role(actor,'admin') THEN
  RAISE EXCEPTION 'Solo administradores aprobados pueden cambiar roles.';
 END IF;
 SELECT school_id,relation_with_student INTO saved_school,saved_relation FROM public.profiles WHERE id=_target FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Cuenta no encontrada.'; END IF;
 before_fields := jsonb_build_object('school_id',saved_school,'relation_with_student',saved_relation);
 PERFORM 1 FROM public.user_roles WHERE user_id=_target FOR UPDATE;
 SELECT count(*),min(role::text)::public.app_role INTO role_count,previous FROM public.user_roles WHERE user_id=_target;
 IF role_count <> 1 THEN RAISE EXCEPTION 'La cuenta debe tener un único rol antes de corregirlo.'; END IF;
 IF previous IS DISTINCT FROM _expected_role THEN RAISE EXCEPTION 'El rol cambió desde que abriste la ventana. Actualiza la lista.'; END IF;
 IF _new_role IS NULL OR previous = _new_role THEN RAISE EXCEPTION 'Selecciona un rol diferente.'; END IF;
 IF _new_role = 'student' THEN
  saved_school := upper(trim(coalesce(_school_id,saved_school,'')));
  IF char_length(saved_school) NOT BETWEEN 2 AND 40 THEN RAISE EXCEPTION 'Escribe un School ID válido para el estudiante.'; END IF;
  saved_relation := NULL;
 ELSIF _new_role IN ('father','mother','legal_representative','family_member','other') THEN
  saved_relation := lower(trim(coalesce(_relation,saved_relation,'')));
  IF saved_relation NOT IN ('father','mother','grandparent','sibling','aunt_uncle','legal_representative','other') THEN RAISE EXCEPTION 'Selecciona la relación con el estudiante.'; END IF;
 ELSE saved_relation := NULL;
 END IF;
 UPDATE public.user_roles SET role=_new_role WHERE user_id=_target;
 UPDATE public.profiles SET school_id=saved_school,relation_with_student=saved_relation WHERE id=_target;
 INSERT INTO public.role_change_audit(user_id,changed_by,previous_role,new_role,profile_before,profile_after) VALUES (_target,actor,previous,_new_role,before_fields,jsonb_build_object('school_id',saved_school,'relation_with_student',saved_relation));
END;
$$;