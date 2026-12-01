-- Avtora Marketplace Upgrade Migration
-- Adds demo separation flags, verified badge support, public read for sold listings,
-- performance filter/sort indexes, and live marketplace statistics RPC.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.cars
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT false;

-- Performance indexes for advanced filtering and sorting
CREATE INDEX IF NOT EXISTS idx_cars_price ON public.cars (price);
CREATE INDEX IF NOT EXISTS idx_cars_year ON public.cars (year DESC);
CREATE INDEX IF NOT EXISTS idx_cars_mileage ON public.cars (mileage);
CREATE INDEX IF NOT EXISTS idx_cars_body_type ON public.cars (body_type);
CREATE INDEX IF NOT EXISTS idx_cars_fuel ON public.cars (fuel);
CREATE INDEX IF NOT EXISTS idx_cars_transmission ON public.cars (transmission);
CREATE INDEX IF NOT EXISTS idx_cars_views_desc ON public.cars (views_count DESC);
CREATE INDEX IF NOT EXISTS idx_cars_featured_created ON public.cars (is_featured, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cars_verified_created ON public.cars (is_verified, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cars_demo ON public.cars (is_demo);

-- Allow public reading of both 'active' and 'sold' cars (never pending/rejected/archived)
DROP POLICY IF EXISTS "Anyone can read active cars" ON public.cars;
CREATE POLICY "Anyone can read active or sold cars"
  ON public.cars FOR SELECT
  USING (
    status IN ('active', 'sold')
    OR auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'moderator')
  );

DROP POLICY IF EXISTS "Anyone can view images of accessible cars" ON public.car_images;
CREATE POLICY "Anyone can view images of accessible cars"
  ON public.car_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.cars c
      WHERE c.id = car_id
        AND (
          c.status IN ('active', 'sold')
          OR c.user_id = auth.uid()
          OR public.has_role(auth.uid(), 'admin')
          OR public.has_role(auth.uid(), 'moderator')
        )
    )
  );

-- Safe aggregate statistics RPC (does not expose private profile columns)
CREATE OR REPLACE FUNCTION public.get_marketplace_stats()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'totalListings', (SELECT COUNT(*) FROM public.cars WHERE status IN ('active', 'sold')),
    'activeListings', (SELECT COUNT(*) FROM public.cars WHERE status = 'active'),
    'soldListings', (SELECT COUNT(*) FROM public.cars WHERE status = 'sold'),
    'verifiedListings', (SELECT COUNT(*) FROM public.cars WHERE status = 'active' AND is_verified = true),
    'registeredUsers', (SELECT COUNT(*) FROM public.profiles)
  );
$$;
