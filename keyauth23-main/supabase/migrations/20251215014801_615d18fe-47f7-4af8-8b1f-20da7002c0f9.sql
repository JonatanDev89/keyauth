-- Remove the foreign key constraint on owner_id since we don't require authentication
ALTER TABLE public.applications DROP CONSTRAINT IF EXISTS applications_owner_id_fkey;

-- Make owner_id nullable since we don't use authentication
ALTER TABLE public.applications ALTER COLUMN owner_id DROP NOT NULL;