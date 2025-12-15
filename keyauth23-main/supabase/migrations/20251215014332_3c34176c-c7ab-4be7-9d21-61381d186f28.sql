-- Update the generate_license_key function to include "zryder" in the key format
CREATE OR REPLACE FUNCTION public.generate_license_key()
RETURNS text
LANGUAGE plpgsql
SET search_path = 'public'
AS $$
DECLARE
  part1 TEXT;
  part2 TEXT;
BEGIN
  -- Generate 6 random digits for first part
  part1 := lpad(floor(random() * 1000000)::text, 6, '0');
  -- Generate 7 random digits for second part
  part2 := lpad(floor(random() * 10000000)::text, 7, '0');
  -- Return in format: ######-zryder-#######
  RETURN part1 || '-zryder-' || part2;
END;
$$;