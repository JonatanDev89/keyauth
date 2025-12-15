-- Create profiles table for user data
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (new.id, new.email);
  RETURN new;
END;
$$;

-- Trigger for new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update applications policies - owners can manage their own apps
DROP POLICY IF EXISTS "Allow all access to applications" ON public.applications;
CREATE POLICY "Users can manage own applications" ON public.applications
  FOR ALL USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

-- Update licenses policies - based on app ownership
DROP POLICY IF EXISTS "Allow all access to licenses" ON public.licenses;
CREATE POLICY "Users can manage licenses for own apps" ON public.licenses
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM applications 
      WHERE applications.id = licenses.app_id 
      AND applications.owner_id = auth.uid()
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM applications 
      WHERE applications.id = licenses.app_id 
      AND applications.owner_id = auth.uid()
    )
  );

-- Update app_users policies - based on app ownership
DROP POLICY IF EXISTS "Allow all access to app_users" ON public.app_users;
CREATE POLICY "Users can manage app_users for own apps" ON public.app_users
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM applications 
      WHERE applications.id = app_users.app_id 
      AND applications.owner_id = auth.uid()
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM applications 
      WHERE applications.id = app_users.app_id 
      AND applications.owner_id = auth.uid()
    )
  );