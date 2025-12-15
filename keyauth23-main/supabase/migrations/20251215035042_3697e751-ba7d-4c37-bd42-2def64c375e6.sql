-- Update the license key generation function to new format ZRIDER-XXXX-XXXX-XXXX
CREATE OR REPLACE FUNCTION public.generate_license_key()
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  part1 TEXT := '';
  part2 TEXT := '';
  part3 TEXT := '';
  i INT;
BEGIN
  -- Generate 3 groups of 4 random alphanumeric characters
  FOR i IN 1..4 LOOP
    part1 := part1 || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    part2 := part2 || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    part3 := part3 || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  
  -- Return in format: ZRIDER-XXXX-XXXX-XXXX
  RETURN 'ZRIDER-' || part1 || '-' || part2 || '-' || part3;
END;
$function$;