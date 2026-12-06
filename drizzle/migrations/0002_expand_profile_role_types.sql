ALTER TYPE public.app_role RENAME VALUE 'STUDENT' TO 'student';
ALTER TYPE public.app_role RENAME VALUE 'ADMIN' TO 'admin';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'teacher';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'father';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'mother';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'legal_representative';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'family_member';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'other';