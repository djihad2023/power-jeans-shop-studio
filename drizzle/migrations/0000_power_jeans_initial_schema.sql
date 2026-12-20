-- Power Jeans: schema migrated from the MongoDB models (24-hex text ids keep the original ObjectId values importable).

CREATE OR REPLACE FUNCTION public.new_object_id() RETURNS text
LANGUAGE sql VOLATILE SET search_path = public AS $$
  SELECT substr(md5(gen_random_uuid()::text || clock_timestamp()::text), 1, 24)
$$;

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

-- ---------- Staff accounts ----------
CREATE TYPE public.app_role AS ENUM ('owner', 'admin', 'manager');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id)
$$;
REVOKE EXECUTE ON FUNCTION public.is_staff(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated, service_role;

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  legacy_id text,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read profiles, users read their own" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (select auth.uid()) OR (select public.is_staff((select auth.uid()))));
CREATE POLICY "Users update their own profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

-- Server-controlled list of people allowed into the admin, keyed by email.
-- Holds the original admin id from the old system so identities stay mapped.
CREATE TABLE public.admin_invites (
  email text PRIMARY KEY,
  name text NOT NULL DEFAULT '',
  role public.app_role NOT NULL DEFAULT 'admin',
  legacy_id text,
  claimed_by uuid,
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT admin_invites_email_lower CHECK (email = lower(email))
);
GRANT ALL ON public.admin_invites TO service_role;
ALTER TABLE public.admin_invites ENABLE ROW LEVEL SECURITY;

-- Grants admin access only when the account's email is verified and on the list.
CREATE OR REPLACE FUNCTION public.grant_admin_if_invited(_user_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_email text;
  v_inv public.admin_invites%ROWTYPE;
BEGIN
  SELECT lower(u.email) INTO v_email
  FROM auth.users u
  WHERE u.id = _user_id AND u.email_confirmed_at IS NOT NULL;
  IF v_email IS NULL THEN RETURN false; END IF;

  SELECT * INTO v_inv FROM public.admin_invites WHERE email = v_email;
  IF NOT FOUND THEN RETURN false; END IF;
  IF v_inv.claimed_by IS NOT NULL AND v_inv.claimed_by <> _user_id THEN RETURN false; END IF;

  INSERT INTO public.profiles (id, name, email, legacy_id)
  VALUES (_user_id, COALESCE(NULLIF(v_inv.name, ''), split_part(v_email, '@', 1)), v_email, v_inv.legacy_id)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, v_inv.role)
  ON CONFLICT (user_id, role) DO NOTHING;
  UPDATE public.admin_invites SET claimed_by = _user_id, claimed_at = now()
  WHERE email = v_email AND claimed_by IS NULL;
  RETURN true;
END $$;
REVOKE EXECUTE ON FUNCTION public.grant_admin_if_invited(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_admin_if_invited(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.claim_admin_access() RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN false; END IF;
  RETURN public.grant_admin_if_invited(auth.uid());
END $$;
REVOKE EXECUTE ON FUNCTION public.claim_admin_access() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.claim_admin_access() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.handle_auth_user_admin_claim() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  BEGIN
    IF NEW.email_confirmed_at IS NOT NULL THEN
      PERFORM public.grant_admin_if_invited(NEW.id);
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'admin claim failed for %: %', NEW.id, SQLERRM;
  END;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_auth_user_admin_claim() FROM public, anon, authenticated;

CREATE TRIGGER on_auth_user_admin_claim
  AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_auth_user_admin_claim();

-- ---------- Catalogue ----------
CREATE TABLE public.categories (
  id text PRIMARY KEY DEFAULT public.new_object_id(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  image text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX categories_sort_idx ON public.categories (sort_order, name);
GRANT SELECT ON public.categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors read active categories" ON public.categories
  FOR SELECT TO anon USING (is_active);
CREATE POLICY "Signed-in read active categories, staff read all" ON public.categories
  FOR SELECT TO authenticated USING (is_active OR (select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff add categories" ON public.categories
  FOR INSERT TO authenticated WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff edit categories" ON public.categories
  FOR UPDATE TO authenticated USING ((select public.is_staff((select auth.uid()))))
  WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff delete categories" ON public.categories
  FOR DELETE TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE TRIGGER categories_updated_at BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.products (
  id text PRIMARY KEY DEFAULT public.new_object_id(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  sku text NOT NULL DEFAULT '',
  description text NOT NULL,
  price numeric NOT NULL CHECK (price >= 0),
  sale_price numeric CHECK (sale_price IS NULL OR sale_price >= 0),
  images text[] NOT NULL DEFAULT '{}',
  category_id text NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  low_stock_threshold integer NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  sizes text[] NOT NULL DEFAULT ARRAY['S','M','L','XL']::text[],
  colors text[] NOT NULL DEFAULT '{}',
  material text NOT NULL DEFAULT '',
  is_featured boolean NOT NULL DEFAULT false,
  is_on_sale boolean NOT NULL DEFAULT false,
  is_new_arrival boolean NOT NULL DEFAULT true,
  is_popular boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sales_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX products_category_idx ON public.products (category_id, is_active);
CREATE INDEX products_created_idx ON public.products (created_at DESC, id);
CREATE INDEX products_price_idx ON public.products (price);
GRANT SELECT ON public.products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors read active products" ON public.products
  FOR SELECT TO anon USING (is_active);
CREATE POLICY "Signed-in read active products, staff read all" ON public.products
  FOR SELECT TO authenticated USING (is_active OR (select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff add products" ON public.products
  FOR INSERT TO authenticated WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff edit products" ON public.products
  FOR UPDATE TO authenticated USING ((select public.is_staff((select auth.uid()))))
  WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff delete products" ON public.products
  FOR DELETE TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE TRIGGER products_updated_at BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------- Store settings (single row, key = 'primary') ----------
CREATE TABLE public.settings (
  key text PRIMARY KEY DEFAULT 'primary',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.settings TO anon;
GRANT SELECT, INSERT, UPDATE ON public.settings TO authenticated;
GRANT ALL ON public.settings TO service_role;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads store settings" ON public.settings
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Staff add store settings" ON public.settings
  FOR INSERT TO authenticated WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff edit store settings" ON public.settings
  FOR UPDATE TO authenticated USING ((select public.is_staff((select auth.uid()))))
  WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE TRIGGER settings_updated_at BEFORE UPDATE ON public.settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------- Orders ----------
CREATE TABLE public.orders (
  id text PRIMARY KEY DEFAULT public.new_object_id(),
  order_ref text NOT NULL UNIQUE,
  customer jsonb NOT NULL,
  items jsonb NOT NULL,
  subtotal numeric NOT NULL CHECK (subtotal >= 0),
  delivery_fee numeric NOT NULL CHECK (delivery_fee >= 0),
  total numeric NOT NULL CHECK (total >= 0),
  status text NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending','Confirmed','Preparing','Shipped','Delivered','Cancelled')),
  status_history jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_seen boolean NOT NULL DEFAULT false,
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_created_idx ON public.orders (created_at DESC, id);
CREATE INDEX orders_status_idx ON public.orders (status, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read orders" ON public.orders
  FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff add orders" ON public.orders
  FOR INSERT TO authenticated WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff edit orders" ON public.orders
  FOR UPDATE TO authenticated USING ((select public.is_staff((select auth.uid()))))
  WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff delete orders" ON public.orders
  FOR DELETE TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE TRIGGER orders_updated_at BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------- Contact messages ----------
CREATE TABLE public.contact_messages (
  id text PRIMARY KEY DEFAULT public.new_object_id(),
  name text NOT NULL,
  phone text NOT NULL,
  email text NOT NULL DEFAULT '',
  subject text NOT NULL DEFAULT 'General Inquiry',
  message text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX contact_messages_created_idx ON public.contact_messages (created_at DESC, id);
GRANT SELECT, UPDATE, DELETE ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read messages" ON public.contact_messages
  FOR SELECT TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff edit messages" ON public.contact_messages
  FOR UPDATE TO authenticated USING ((select public.is_staff((select auth.uid()))))
  WITH CHECK ((select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff delete messages" ON public.contact_messages
  FOR DELETE TO authenticated USING ((select public.is_staff((select auth.uid()))));
CREATE TRIGGER contact_messages_updated_at BEFORE UPDATE ON public.contact_messages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------- Guest checkout: prices, stock and delivery fee are decided here, never by the browser ----------
CREATE OR REPLACE FUNCTION public.place_order(p_customer jsonb, p_items jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_full_name text := btrim(COALESCE(p_customer->>'fullName', ''));
  v_phone text := regexp_replace(btrim(COALESCE(p_customer->>'phone', '')), '[\s\-().]', '', 'g');
  v_wilaya text := btrim(COALESCE(p_customer->>'wilaya', ''));
  v_commune text := btrim(COALESCE(p_customer->>'commune', ''));
  v_address text := btrim(COALESCE(p_customer->>'address', ''));
  v_method text := COALESCE(p_customer->>'deliveryMethod', '');
  v_notes text := btrim(COALESCE(p_customer->>'notes', ''));
  v_item jsonb;
  v_need record;
  v_prod public.products%ROWTYPE;
  v_qty integer;
  v_unit numeric;
  v_items jsonb := '[]'::jsonb;
  v_subtotal numeric := 0;
  v_settings jsonb;
  v_threshold numeric;
  v_commune_cfg jsonb;
  v_fee numeric;
  v_ref text;
  v_order public.orders%ROWTYPE;
BEGIN
  IF v_wilaya = '' THEN v_wilaya := 'Jijel'; END IF;
  IF char_length(v_full_name) < 2 OR char_length(v_full_name) > 120 THEN
    RAISE EXCEPTION 'Full name is required.' USING ERRCODE = 'P0001';
  END IF;
  IF v_phone !~ '^(\+213|00213|0)[567][0-9]{8}$' THEN
    RAISE EXCEPTION 'Enter a valid Algerian mobile number (e.g. 0550 12 34 56, 0661..., or 0770...).' USING ERRCODE = 'P0001';
  END IF;
  IF char_length(v_wilaya) < 2 OR char_length(v_wilaya) > 60 THEN
    RAISE EXCEPTION 'Wilaya is required.' USING ERRCODE = 'P0001';
  END IF;
  IF char_length(v_commune) < 2 OR char_length(v_commune) > 100 THEN
    RAISE EXCEPTION 'Commune / city is required.' USING ERRCODE = 'P0001';
  END IF;
  IF char_length(v_address) < 5 OR char_length(v_address) > 300 THEN
    RAISE EXCEPTION 'Detailed delivery address is required.' USING ERRCODE = 'P0001';
  END IF;
  IF v_method NOT IN ('home', 'office') THEN
    RAISE EXCEPTION 'Choose home delivery or office / pickup-point delivery.' USING ERRCODE = 'P0001';
  END IF;
  IF char_length(v_notes) > 500 THEN
    RAISE EXCEPTION 'Notes must be 500 characters or fewer.' USING ERRCODE = 'P0001';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Your cart is empty.' USING ERRCODE = 'P0001';
  END IF;
  IF jsonb_array_length(p_items) > 100 THEN
    RAISE EXCEPTION 'Too many items in one order.' USING ERRCODE = 'P0001';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    IF COALESCE(v_item->>'productId', '') !~ '^[0-9a-fA-F]{24}$' THEN
      RAISE EXCEPTION 'Invalid product ID.' USING ERRCODE = 'P0001';
    END IF;
    IF COALESCE(v_item->>'quantity', '') !~ '^[0-9]{1,2}$'
       OR (v_item->>'quantity')::integer < 1 OR (v_item->>'quantity')::integer > 20 THEN
      RAISE EXCEPTION 'Quantity must be between 1 and 20.' USING ERRCODE = 'P0001';
    END IF;
  END LOOP;

  -- Lock each product once (stable order) and check the total quantity wanted against stock.
  FOR v_need IN
    SELECT lower(i->>'productId') AS pid, sum((i->>'quantity')::integer)::integer AS qty
    FROM jsonb_array_elements(p_items) i GROUP BY 1 ORDER BY 1
  LOOP
    SELECT * INTO v_prod FROM public.products WHERE id = v_need.pid FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'One of the selected products could not be found.' USING ERRCODE = 'P0001';
    END IF;
    IF NOT v_prod.is_active THEN
      RAISE EXCEPTION '"%" is no longer available.', v_prod.name USING ERRCODE = 'P0001';
    END IF;
    IF v_prod.stock < v_need.qty THEN
      IF v_prod.stock = 0 THEN
        RAISE EXCEPTION '"%" is currently out of stock.', v_prod.name USING ERRCODE = 'P0001';
      END IF;
      RAISE EXCEPTION 'Only % unit(s) of "%" remain in stock.', v_prod.stock, v_prod.name USING ERRCODE = 'P0001';
    END IF;
  END LOOP;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    SELECT * INTO v_prod FROM public.products WHERE id = lower(v_item->>'productId');
    v_qty := (v_item->>'quantity')::integer;
    v_unit := CASE
      WHEN v_prod.is_on_sale AND v_prod.sale_price IS NOT NULL AND v_prod.sale_price > 0
           AND v_prod.sale_price < v_prod.price THEN v_prod.sale_price
      ELSE v_prod.price END;
    v_subtotal := v_subtotal + v_unit * v_qty;
    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'product', v_prod.id,
      'name', v_prod.name,
      'image', COALESCE(v_prod.images[1], ''),
      'unitPrice', v_unit,
      'quantity', v_qty,
      'selectedSize', left(btrim(COALESCE(v_item->>'selectedSize', '')), 30),
      'selectedColor', left(btrim(COALESCE(v_item->>'selectedColor', '')), 40),
      'lineTotal', v_unit * v_qty
    ));
  END LOOP;

  SELECT data INTO v_settings FROM public.settings WHERE key = 'primary';
  v_settings := COALESCE(v_settings, '{}'::jsonb);
  v_threshold := COALESCE((v_settings->>'freeDeliveryThreshold')::numeric, 15000);

  IF v_threshold > 0 AND v_subtotal >= v_threshold THEN
    v_fee := 0;
  ELSE
    SELECT c INTO v_commune_cfg
    FROM jsonb_array_elements(
      CASE WHEN jsonb_typeof(v_settings->'communes') = 'array' THEN v_settings->'communes' ELSE '[]'::jsonb END
    ) c
    WHERE lower(c->>'name') = lower(v_commune) LIMIT 1;

    IF v_commune_cfg IS NOT NULL THEN
      IF v_method = 'home' THEN
        IF NOT COALESCE((v_commune_cfg->>'homeAvailable')::boolean, true) THEN
          RAISE EXCEPTION 'Home delivery is currently unavailable for %.', v_commune_cfg->>'name' USING ERRCODE = 'P0001';
        END IF;
        IF jsonb_typeof(v_commune_cfg->'homeFee') = 'number' AND (v_commune_cfg->>'homeFee')::numeric >= 0 THEN
          v_fee := (v_commune_cfg->>'homeFee')::numeric;
        END IF;
      ELSE
        IF NOT COALESCE((v_commune_cfg->>'officeAvailable')::boolean, true) THEN
          RAISE EXCEPTION 'Office / pickup-point delivery is currently unavailable for %.', v_commune_cfg->>'name' USING ERRCODE = 'P0001';
        END IF;
        IF jsonb_typeof(v_commune_cfg->'officeFee') = 'number' AND (v_commune_cfg->>'officeFee')::numeric >= 0 THEN
          v_fee := (v_commune_cfg->>'officeFee')::numeric;
        END IF;
      END IF;
    END IF;

    IF v_fee IS NULL THEN
      v_fee := CASE WHEN v_method = 'office'
        THEN COALESCE((v_settings->>'deliveryFeeOffice')::numeric, 250)
        ELSE COALESCE((v_settings->>'deliveryFeeHome')::numeric, 400) END;
    END IF;
  END IF;

  UPDATE public.products p
  SET stock = p.stock - n.qty, sales_count = p.sales_count + n.qty
  FROM (
    SELECT lower(i->>'productId') AS pid, sum((i->>'quantity')::integer)::integer AS qty
    FROM jsonb_array_elements(p_items) i GROUP BY 1
  ) n
  WHERE p.id = n.pid;

  LOOP
    v_ref := 'PJ-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 4));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.orders WHERE order_ref = v_ref);
  END LOOP;

  INSERT INTO public.orders (order_ref, customer, items, subtotal, delivery_fee, total, status, status_history, is_seen, archived)
  VALUES (
    v_ref,
    jsonb_build_object('fullName', v_full_name, 'phone', v_phone, 'wilaya', v_wilaya, 'commune', v_commune,
                       'address', v_address, 'deliveryMethod', v_method, 'notes', v_notes),
    v_items, v_subtotal, v_fee, v_subtotal + v_fee, 'Pending',
    jsonb_build_array(jsonb_build_object('status', 'Pending', 'note', 'Order placed by customer via storefront.',
                                         'changedBy', 'Customer', 'changedAt', now())),
    false, false
  )
  RETURNING * INTO v_order;

  RETURN to_jsonb(v_order);
END $$;
REVOKE EXECUTE ON FUNCTION public.place_order(jsonb, jsonb) FROM public;
GRANT EXECUTE ON FUNCTION public.place_order(jsonb, jsonb) TO anon, authenticated, service_role;

-- Public order tracking by reference. Contact details are masked because the reference is the only key.
CREATE OR REPLACE FUNCTION public.get_order_by_ref(p_ref text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT to_jsonb(o) || jsonb_build_object(
    'customer', o.customer || jsonb_build_object(
      'phone', repeat('•', GREATEST(char_length(o.customer->>'phone') - 2, 0)) || right(o.customer->>'phone', 2),
      'address', '',
      'notes', ''
    )
  )
  FROM public.orders o
  WHERE o.order_ref = upper(btrim(p_ref))
$$;
REVOKE EXECUTE ON FUNCTION public.get_order_by_ref(text) FROM public;
GRANT EXECUTE ON FUNCTION public.get_order_by_ref(text) TO anon, authenticated, service_role;

-- ---------- Admin: status change with restock on cancel (runs as the signed-in staff member) ----------
CREATE OR REPLACE FUNCTION public.admin_update_order_status(p_id text, p_status text, p_note text DEFAULT '') RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_prev text;
  v_name text;
  v_note text := left(btrim(COALESCE(p_note, '')), 300);
  v_item jsonb;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN
    RAISE EXCEPTION 'Authentication required. Please sign in to the admin panel.' USING ERRCODE = '42501';
  END IF;
  IF p_status NOT IN ('Pending','Confirmed','Preparing','Shipped','Delivered','Cancelled') THEN
    RAISE EXCEPTION 'Invalid order status.' USING ERRCODE = 'P0001';
  END IF;
  SELECT * INTO v_order FROM public.orders WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.' USING ERRCODE = 'P0001';
  END IF;
  v_prev := v_order.status;
  SELECT NULLIF(name, '') INTO v_name FROM public.profiles WHERE id = auth.uid();

  IF v_prev <> 'Cancelled' AND p_status = 'Cancelled' THEN
    FOR v_item IN SELECT * FROM jsonb_array_elements(v_order.items) LOOP
      UPDATE public.products
      SET stock = stock + (v_item->>'quantity')::integer,
          sales_count = GREATEST(sales_count - (v_item->>'quantity')::integer, 0)
      WHERE id = v_item->>'product';
    END LOOP;
  ELSIF v_prev = 'Cancelled' AND p_status <> 'Cancelled' THEN
    FOR v_item IN SELECT * FROM jsonb_array_elements(v_order.items) LOOP
      UPDATE public.products
      SET stock = GREATEST(stock - (v_item->>'quantity')::integer, 0),
          sales_count = sales_count + (v_item->>'quantity')::integer
      WHERE id = v_item->>'product';
    END LOOP;
  END IF;

  UPDATE public.orders
  SET status = p_status,
      is_seen = true,
      status_history = status_history || jsonb_build_array(jsonb_build_object(
        'status', p_status,
        'note', CASE WHEN v_note <> '' THEN v_note
                     ELSE 'Status updated from ' || v_prev || ' to ' || p_status || '.' END,
        'changedBy', COALESCE(v_name, 'Admin'),
        'changedAt', now()))
  WHERE id = p_id
  RETURNING * INTO v_order;

  RETURN to_jsonb(v_order);
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_update_order_status(text, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_order_status(text, text, text) TO authenticated, service_role;

-- ---------- Admin: dashboard figures (row rules apply, so non-staff see nothing) ----------
CREATE OR REPLACE FUNCTION public.admin_dashboard_stats() RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'orders', (
      SELECT jsonb_build_object(
        'total', count(*),
        'pending', count(*) FILTER (WHERE status = 'Pending'),
        'confirmed', count(*) FILTER (WHERE status = 'Confirmed'),
        'preparing', count(*) FILTER (WHERE status = 'Preparing'),
        'shipped', count(*) FILTER (WHERE status = 'Shipped'),
        'completed', count(*) FILTER (WHERE status = 'Delivered'),
        'cancelled', count(*) FILTER (WHERE status = 'Cancelled'),
        'unseen', count(*) FILTER (WHERE status = 'Pending' AND NOT is_seen))
      FROM public.orders WHERE NOT archived),
    'products', (
      SELECT jsonb_build_object(
        'total', count(*),
        'active', count(*) FILTER (WHERE is_active),
        'lowStock', LEAST(count(*) FILTER (WHERE stock <= low_stock_threshold), 8),
        'outOfStock', count(*) FILTER (WHERE stock = 0))
      FROM public.products),
    'categories', (SELECT count(*) FROM public.categories WHERE is_active),
    'unreadMessages', (SELECT count(*) FROM public.contact_messages WHERE NOT is_read),
    'sales', (
      SELECT jsonb_build_object(
        'totalRevenue', COALESCE(round(sum(total)), 0),
        'deliveredRevenue', COALESCE(round(sum(total) FILTER (WHERE status = 'Delivered')), 0),
        'avgOrderValue', COALESCE(round(avg(total)), 0))
      FROM public.orders WHERE status <> 'Cancelled' AND NOT archived),
    'lowStockProducts', (
      SELECT COALESCE(jsonb_agg(x), '[]'::jsonb) FROM (
        SELECT to_jsonb(p) || jsonb_build_object('category_name', c.name) AS x
        FROM public.products p LEFT JOIN public.categories c ON c.id = p.category_id
        WHERE p.stock <= p.low_stock_threshold
        ORDER BY p.stock, p.id LIMIT 8) s),
    'recentOrders', (
      SELECT COALESCE(jsonb_agg(x), '[]'::jsonb) FROM (
        SELECT to_jsonb(o) AS x FROM public.orders o
        WHERE NOT o.archived ORDER BY o.created_at DESC, o.id LIMIT 8) s),
    'dailySales', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('_id', d, 'revenue', revenue, 'count', cnt) ORDER BY d), '[]'::jsonb)
      FROM (
        SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS d, sum(total) AS revenue, count(*) AS cnt
        FROM public.orders
        WHERE status <> 'Cancelled' AND created_at >= now() - interval '7 days'
        GROUP BY 1) s)
  )
$$;
REVOKE EXECUTE ON FUNCTION public.admin_dashboard_stats() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_dashboard_stats() TO authenticated, service_role;

-- ---------- Uploaded images (private bucket; staff manage files, the app serves them to visitors) ----------
CREATE POLICY "Staff read product images" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'product-images' AND (select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff upload product images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND (select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff replace product images" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'product-images' AND (select public.is_staff((select auth.uid()))))
  WITH CHECK (bucket_id = 'product-images' AND (select public.is_staff((select auth.uid()))));
CREATE POLICY "Staff delete product images" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'product-images' AND (select public.is_staff((select auth.uid()))));

-- ---------- Starter catalogue from the original project's seed script ----------
INSERT INTO public.settings (key, data) VALUES ('primary', '{"storeName":"Power Jeans","tagline":"Vente de vêtements pour homme","logoUrl":"/images/power-logo.jpg","phone":"+213 550 18 18 18","whatsapp":"+213 550 18 18 18","email":"contact@powerjeans.dz","defaultWilaya":"Jijel","deliveryNote":"Fast 24h courier delivery inside Wilaya de Jijel · Nationwide shipping available across 69 wilayas.","announcementText":"POWER #3 COLLECTION · Free delivery across Jijel on orders over 15 000 DA · Livraison 69 Wilayas","deliveryFeeHome":400,"deliveryFeeOffice":250,"freeDeliveryThreshold":15000,"addresses":[{"label":"Power Jeans #1 — Centre Ville","street":"Centre ville de Jijel (à côté de la BNA), Jijel 18000","hours":"09:30 – 22:00 (Daily)","mapsUrl":"https://maps.app.goo.gl/oUCxbJiWYfwXz3An6"},{"label":"Power Jeans #2–3 — Flagship","street":"En face Ooredoo Jijel, Jijel 18000","hours":"09:30 – 22:30 (Daily)","mapsUrl":"https://maps.app.goo.gl/oUCxbJiWYfwXz3An6"}],"socialLinks":{"instagram":"https://www.instagram.com/power__jeans/","instagramHandle":"@power__jeans","facebook":"https://www.facebook.com/search/top?q=Power%20Jeans","maps":"https://maps.app.goo.gl/oUCxbJiWYfwXz3An6"},"communes":[{"name":"Jijel","homeAvailable":true,"officeAvailable":true,"homeFee":350,"officeFee":200},{"name":"Taher","homeAvailable":true,"officeAvailable":true,"homeFee":350,"officeFee":200},{"name":"El Milia","homeAvailable":true,"officeAvailable":true,"homeFee":500,"officeFee":200},{"name":"El Aouana","homeAvailable":true,"officeAvailable":true,"homeFee":350,"officeFee":300},{"name":"Ziama Mansouriah","homeAvailable":true,"officeAvailable":true,"homeFee":500,"officeFee":300},{"name":"Chekfa","homeAvailable":true,"officeAvailable":true,"homeFee":500,"officeFee":300},{"name":"Emir Abdelkader","homeAvailable":true,"officeAvailable":true,"homeFee":500,"officeFee":300},{"name":"Kaous","homeAvailable":true,"officeAvailable":false,"homeFee":350,"officeFee":300},{"name":"Texenna","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"El Kennar Nouchfi","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Sidi Abdelaziz","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Chahna","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"El Ancer","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Sidi Marouf","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Settara","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Ouled Yahia Khedrouch","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Ouled Rabah","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Bordj T''har","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Djemaa Beni Habibi","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Beni Yadjis","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Selma Benziada","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Erraguene","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Boudriaa Beniyadjis","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Kheiri Oued Adjoul","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Ghebala","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Bouraoui Belhadef","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Djimla","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300},{"name":"Ouadjana","homeAvailable":true,"officeAvailable":false,"homeFee":500,"officeFee":300}],"heroBanners":[{"eyebrow":"AUTUMN / WINTER EDIT · JIJEL","title":"TAILORED POWER. BUILT FOR PRESENCE.","subtitle":"Contemporary menswear curated directly from our flagship boutiques in Centre Ville and En Face Ooredoo, Jijel.","ctaLabel":"Explore Collection","ctaLink":"/shop","image":"/uploads/seed/hero-outerwear.jpg","isActive":true},{"eyebrow":"NEW ARRIVAL · MONOCHROME SETS","title":"EFFORTLESS IVORY & NEUTRAL LAYERS.","subtitle":"Elevated knit zip co-ords and sharp silhouettes — delivered to your doorstep across Jijel and 69 wilayas.","ctaLabel":"Shop Sets","ctaLink":"/shop?category=tracksuits-sets","image":"/uploads/seed/hero-collection.jpg","isActive":true}],"promoBanner":{"eyebrow":"LIMITED SEASONAL OFFERS","title":"Signature Outerwear & Denim — Up to 25% Off","subtitle":"Selected archive pieces from our Instagram drops available online for direct guest checkout.","ctaLabel":"View Special Offers","ctaLink":"/shop?sale=true","image":"/uploads/seed/promo-banner.jpg","isActive":true}}'::jsonb);

INSERT INTO public.categories (id, name, slug, description, image, sort_order, is_active) VALUES
  ('db7ca2425cad9e8712b977c3', 'Outerwear & Jackets', 'outerwear-jackets', 'Structured suede bombers, diamond-quilted jackets, leather zip pieces, and tailored overshirts.', '/uploads/seed/look-burgundy-model.jpg', 1, true),
  ('4f5544b7c444b352e55da3f9', 'Denim & Trousers', 'denim-trousers', 'Signature raw selvedge, slim-fit indigo, vintage washes, and tailored wool-blend trousers.', '/uploads/seed/prod-denim-stack.jpg', 2, true),
  ('8cad48f054a7d31d730c8b7b', 'Tracksuits & Sets', 'tracksuits-sets', 'Refined monochrome knit zip co-ords and elevated lounge sets designed for effortless silhouette.', '/uploads/seed/look-cream-model.jpg', 3, true),
  ('f3d465edc5f46902fddd05bc', 'Overshirts & Knitwear', 'overshirts-knitwear', 'Heavyweight wool-blend shackets and layering essentials in warm neutral boutique tones.', '/uploads/seed/prod-camel-overshirt.jpg', 4, true),
  ('05de416a8e5f2f781880f755', 'Footwear', 'footwear', 'Minimalist Italian-inspired suede and leather low-top sneakers curated for everyday wear.', '/uploads/seed/prod-suede-sneakers.jpg', 5, true),
  ('030a3d0c1a31baccd8b72dc2', 'Watches & Accessories', 'watches-accessories', 'Brushed gold chronographs, classic leather timepieces, and curated finishing touches.', '/uploads/seed/prod-gold-chrono.jpg', 6, true);

INSERT INTO public.products (id, name, slug, sku, description, price, sale_price, images, category_id, stock, low_stock_threshold, sizes, colors, material, is_featured, is_on_sale, is_new_arrival, is_popular, is_active, sales_count, created_at) VALUES
  ('2757433c276ed8ff329ef056', 'Burgundy Suede Zip Bomber', 'burgundy-suede-zip-bomber', 'PJ-JKT-001', 'Our signature deep wine-red brushed suede bomber featured on @power__jeans. Tailored with a structured stand collar, tonal ribbed cuffs, smooth double-pull gunmetal zipper, and breathable satin lining for crisp layering from afternoon errands to evening outings in Jijel.', 12900, 10900, ARRAY['/uploads/seed/prod-burgundy-bomber.jpg','/uploads/seed/look-burgundy-model.jpg']::text[], 'db7ca2425cad9e8712b977c3', 14, 5, ARRAY['S','M','L','XL','XXL']::text[], ARRAY['Burgundy','Obsidian']::text[], 'Brushed Faux Suede · Satin Lining', true, true, true, true, true, 48, now() - interval '12 minutes'),
  ('ec02a170f7bafe070ec14827', 'Midnight Navy Diamond-Quilted Jacket', 'midnight-navy-diamond-quilted-jacket', 'PJ-JKT-002', 'Lightweight warmth meets clean architectural tailoring. Crafted in deep midnight navy matte shell with classic diamond quilting, snap welt pockets, ribbed bomber collar, and matte black zipper hardware.', 9800, NULL, ARRAY['/uploads/seed/prod-navy-quilted.jpg']::text[], 'db7ca2425cad9e8712b977c3', 11, 5, ARRAY['S','M','L','XL']::text[], ARRAY['Midnight Navy']::text[], 'Matte Technical Shell · Thermal Fill', true, false, true, true, true, 36, now() - interval '11 minutes'),
  ('36a31aa94c795388e3c98641', 'Obsidian Pebbled Leather Collar Jacket', 'obsidian-pebbled-leather-collar-jacket', 'PJ-JKT-003', 'A sharp investment silhouette cut in supple matte black pebbled leather with a classic point collar, minimalist brushed silver front zip, and angled welt pockets. Effortless over heavyweight tees or fine knitwear.', 16500, 14200, ARRAY['/uploads/seed/prod-black-leather.jpg','/uploads/seed/prod-leather-detail.jpg']::text[], 'db7ca2425cad9e8712b977c3', 4, 5, ARRAY['M','L','XL']::text[], ARRAY['Matte Black']::text[], 'Full-Grain Pebbled Eco-Leather', true, true, false, true, true, 52, now() - interval '10 minutes'),
  ('cdb30866a462fd1dc53677d2', 'Ivory Structured Knit Zip Set', 'ivory-structured-knit-zip-set', 'PJ-SET-001', 'Clean monochrome elegance seen directly in our POWER #3 showroom. Heavyweight cream interlock knit jacket with dark gunmetal zip, ribbed collar, and tailored straight finish designed to pair with matching ivory trousers.', 11500, NULL, ARRAY['/uploads/seed/prod-cream-tracksuit.jpg','/uploads/seed/look-cream-model.jpg']::text[], '8cad48f054a7d31d730c8b7b', 9, 5, ARRAY['S','M','L','XL']::text[], ARRAY['Cream Ivory','Stone']::text[], 'Heavyweight Cotton-Blend Interlock Knit', true, false, true, true, true, 41, now() - interval '9 minutes'),
  ('e344cc1463d1faab148609e7', 'Camel Suede Utility Overshirt', 'camel-suede-utility-overshirt', 'PJ-OVS-001', 'Refined camel tan overshirt built with brushed suede texture, dual buttoned flap chest pockets, and marbled horn buttons. Wear open over raw denim or buttoned up as a statement mid-layer.', 8400, 6900, ARRAY['/uploads/seed/prod-camel-overshirt.jpg']::text[], 'f3d465edc5f46902fddd05bc', 16, 5, ARRAY['S','M','L','XL','XXL']::text[], ARRAY['Camel Tan']::text[], 'Brushed Suede Twill', true, true, true, false, true, 29, now() - interval '8 minutes'),
  ('fb9fac63f6dd59f3118d7bab', 'Raw Indigo Slim Selvedge Jeans', 'raw-indigo-slim-selvedge-jeans', 'PJ-DNM-001', 'The namesake staple of Power Jeans Jijel. Tailored slim-tapered fit in 13oz deep raw indigo denim with classic contrast tobacco stitching, antique bronze rivets, and just enough stretch for all-day comfort.', 5800, NULL, ARRAY['/uploads/seed/prod-raw-selvedge.jpg','/uploads/seed/prod-denim-stack.jpg']::text[], '4f5544b7c444b352e55da3f9', 28, 5, ARRAY['30','31','32','33','34','36']::text[], ARRAY['Raw Indigo']::text[], '13oz Comfort Stretch Denim (98% Cotton, 2% Elastane)', true, false, false, true, true, 74, now() - interval '7 minutes'),
  ('15c03f09a74175d5bb7e43e1', 'Boutique Essential Washed Denim Duo', 'boutique-essential-washed-denim-duo', 'PJ-DNM-002', 'Everyday slim-straight denim finished in light coastal blue and mid-indigo heritage washes. Softened enzyme rinse, durable reinforced seams, and clean leather back waist patch.', 5200, 4400, ARRAY['/uploads/seed/prod-denim-stack.jpg']::text[], '4f5544b7c444b352e55da3f9', 22, 5, ARRAY['30','32','34','36','38']::text[], ARRAY['Vintage Light Blue','Medium Indigo']::text[], '12oz Washed Cotton Denim', false, true, true, true, true, 63, now() - interval '6 minutes'),
  ('6c4a4fa6d142df2a3210a88f', 'Taupe Suede Minimalist Low-Top Sneakers', 'taupe-suede-minimalist-low-top-sneakers', 'PJ-FTW-001', 'Understated European court silhouette crafted in velvety taupe suede with tonal flat cotton laces, cushioned leather insole, and crisp off-white vulcanized rubber cupsole.', 8900, NULL, ARRAY['/uploads/seed/prod-suede-sneakers.jpg']::text[], '05de416a8e5f2f781880f755', 10, 5, ARRAY['40','41','42','43','44']::text[], ARRAY['Warm Taupe']::text[], 'Soft Brushed Suede · Leather Lining', true, false, true, true, true, 44, now() - interval '5 minutes'),
  ('31b05e4e4ebd4764f94e2097', 'Brushed Gold Steel Chronograph Watch', 'brushed-gold-steel-chronograph-watch', 'PJ-ACC-001', 'Architectural luxury timepiece featuring a brushed champagne-gold stainless steel link bracelet, deep obsidian multi-dial chronograph face, scratch-resistant mineral glass, and water resistance up to 5 ATM.', 11200, 9500, ARRAY['/uploads/seed/prod-gold-chrono.jpg']::text[], '030a3d0c1a31baccd8b72dc2', 3, 5, ARRAY['One Size']::text[], ARRAY['Brushed Gold / Black']::text[], '316L Stainless Steel · Mineral Crystal', true, true, true, true, true, 31, now() - interval '4 minutes'),
  ('9ac175d9f661f456dd5fb07f', 'Heritage Dress Watch & Leather Case Set', 'heritage-dress-watch-leather-case-set', 'PJ-ACC-002', 'Refined minimalist dress watch with warm gold bezel, sunburst silver dial, and embossed black leather strap — presented inside a sleek zipped saffiano leather travel case.', 7800, NULL, ARRAY['/uploads/seed/prod-watch-leather.jpg']::text[], '030a3d0c1a31baccd8b72dc2', 7, 5, ARRAY['One Size']::text[], ARRAY['Gold / Obsidian Leather']::text[], 'Alloy Case · Genuine Leather Strap', false, false, true, false, true, 19, now() - interval '3 minutes'),
  ('582e8192b41e3670696a4b59', 'Warm Neutral Tailored Blazer Edit', 'warm-neutral-tailored-blazer-edit', 'PJ-OVS-002', 'Direct from our boutique styling rail: relaxed structured wool-blend outerwear pieces in warm sand and stone hues built to layer smoothly across knitwear, tees, and pleated trousers.', 13800, NULL, ARRAY['/uploads/seed/cat-rack-neutrals.jpg']::text[], 'f3d465edc5f46902fddd05bc', 6, 5, ARRAY['M','L','XL']::text[], ARRAY['Warm Sand','Stone Grey']::text[], 'Wool-Blend Tailored Twill', false, false, true, false, true, 14, now() - interval '2 minutes'),
  ('a86e81884426af20d40f819e', 'Obsidian Capsule Layered Jacket', 'obsidian-capsule-layered-jacket', 'PJ-JKT-004', 'Clean matte black everyday outerwear cut with understated hardware and structured drape. Limited boutique archive piece — reserve online or check availability at our En Face Ooredoo store.', 10500, NULL, ARRAY['/uploads/seed/cat-boutique-rack.jpg']::text[], 'db7ca2425cad9e8712b977c3', 0, 3, ARRAY['S','M','L','XL']::text[], ARRAY['Obsidian Black']::text[], 'Heavy Matte Gabardine', false, false, false, false, true, 27, now() - interval '1 minutes');
