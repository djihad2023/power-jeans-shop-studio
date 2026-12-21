DROP POLICY IF EXISTS "Anyone reads store settings" ON public.settings;

CREATE POLICY "Visitors read storefront settings" ON public.settings
  FOR SELECT TO anon
  USING (key = 'primary');

CREATE POLICY "Signed-in read storefront settings, staff read all" ON public.settings
  FOR SELECT TO authenticated
  USING (key = 'primary' OR (SELECT public.is_staff((SELECT auth.uid()))));