
DROP POLICY IF EXISTS "anyone can create a room" ON public.rooms;
REVOKE INSERT ON public.rooms FROM anon;
