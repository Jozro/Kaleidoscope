REVOKE ALL ON TABLE public.role_change_audit FROM public, anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.role_change_audit FROM authenticated;
GRANT SELECT ON TABLE public.role_change_audit TO authenticated;