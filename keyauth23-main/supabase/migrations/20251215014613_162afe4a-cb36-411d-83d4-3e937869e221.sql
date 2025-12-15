-- Allow public access to tables for the admin panel (no auth required)
-- Drop existing restrictive policies
DROP POLICY IF EXISTS "App owners can manage licenses" ON public.licenses;
DROP POLICY IF EXISTS "Owners can manage their apps" ON public.applications;
DROP POLICY IF EXISTS "App owners can manage app users" ON public.app_users;

-- Create permissive policies for full access
CREATE POLICY "Allow all access to licenses" 
ON public.licenses 
FOR ALL 
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow all access to applications" 
ON public.applications 
FOR ALL 
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow all access to app_users" 
ON public.app_users 
FOR ALL 
USING (true)
WITH CHECK (true);