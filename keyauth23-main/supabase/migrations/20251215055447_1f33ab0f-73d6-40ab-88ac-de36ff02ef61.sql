-- Insert missing profiles from auth.users
INSERT INTO public.profiles (id, email, approved, display_name)
SELECT id, email, false, email
FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- Make sure the trigger exists for new users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update handle_new_user function to include new columns
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER 
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, approved, display_name)
  VALUES (
    new.id, 
    new.email, 
    false,
    COALESCE(new.raw_user_meta_data ->> 'display_name', new.email)
  );
  RETURN new;
END;
$$;

-- Set jonatanott54@gmail.com as approved (the main user)
UPDATE public.profiles SET approved = true WHERE email = 'jonatanott54@gmail.com';