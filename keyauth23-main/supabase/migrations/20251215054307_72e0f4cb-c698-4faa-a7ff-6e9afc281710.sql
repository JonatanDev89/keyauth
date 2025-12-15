-- Add approved column to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS approved boolean DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS display_name text;

-- Update existing profiles to be approved (for existing users)
UPDATE public.profiles SET approved = true WHERE approved IS NULL;