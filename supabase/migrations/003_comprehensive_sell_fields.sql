-- Avtora Comprehensive Car Selling Fields Migration
-- Adds trim, VIN, engine power, gas equipment, body panel paint details,
-- equipment features, maintenance notes, deal terms, seller type, and viewing hours.

ALTER TABLE public.cars
  ADD COLUMN IF NOT EXISTS trim TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS vin TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS engine_power INTEGER,
  ADD COLUMN IF NOT EXISTS gas_equipment TEXT NOT NULL DEFAULT 'Gaz o''rnatilmagan',
  ADD COLUMN IF NOT EXISTS paint_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS features TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS maintenance_notes TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS deal_notes TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS seller_type TEXT NOT NULL DEFAULT 'Jismoniy shaxs',
  ADD COLUMN IF NOT EXISTS viewing_hours TEXT NOT NULL DEFAULT '';

ALTER TABLE public.car_images
  ADD COLUMN IF NOT EXISTS angle_label TEXT;
