ALTER TABLE public.user_preferences DROP CONSTRAINT user_preferences_theme_check;
ALTER TABLE public.user_preferences ADD CONSTRAINT user_preferences_theme_check CHECK (theme IN ('light', 'dark', 'colorful'));
ALTER TABLE public.user_preferences ALTER COLUMN theme SET DEFAULT 'colorful';