import 'dotenv/config';
import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DEMO_CARS, DEMO_USERS } from '../src/data/demoDataset.ts';

const isDryRun = process.argv.includes('--dry-run');

const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
const SUPABASE_SERVICE_ROLE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

async function ensureDemoAuthUser(
  supabase: SupabaseClient,
  user: (typeof DEMO_USERS)[number]
): Promise<string> {
  // 1. Check if deterministic demo user already exists by ID
  const byId = await supabase.auth.admin.getUserById(user.id);
  if (byId.data?.user?.id) {
    return byId.data.user.id;
  }

  // 2. Otherwise create with deterministic UUID and high-entropy non-guessable password
  const randomPassword = crypto.randomBytes(24).toString('base64url') + 'A1!';
  const created = await supabase.auth.admin.createUser({
    id: user.id,
    email: user.email,
    password: randomPassword,
    email_confirm: true,
    user_metadata: {
      full_name: user.full_name,
      phone: user.phone,
      city: user.city,
      is_demo: true,
    },
  });

  if (created.error) {
    // Handle case where email already exists under another UUID
    const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({
      page: 1,
      perPage: 200,
    });
    if (listErr) throw created.error;
    const found = listData.users.find(
      (u) => u.email?.toLowerCase() === user.email?.toLowerCase()
    );
    if (!found) throw created.error;
    return found.id;
  }

  return created.data.user.id;
}

async function main() {
  const statusSummary = DEMO_CARS.reduce<Record<string, number>>((acc, car) => {
    acc[car.status] = (acc[car.status] || 0) + 1;
    return acc;
  }, {});

  if (isDryRun) {
    console.log(
      JSON.stringify(
        {
          mode: 'dry-run',
          demoUsersCount: DEMO_USERS.length,
          demoCarsCount: DEMO_CARS.length,
          statusSummary,
          currencies: Array.from(new Set(DEMO_CARS.map((c) => c.currency))),
          sampleIds: DEMO_CARS.slice(0, 3).map((c) => c.id),
        },
        null,
        2
      )
    );
    return;
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in server environment. ' +
        'Set them in .env or environment variables before running seed:demo (or pass --dry-run).'
    );
    process.exit(1);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  console.log(`Seeding ${DEMO_USERS.length} fictional demo users into Supabase...`);
  const userIdMap = new Map<string, string>();
  for (const user of DEMO_USERS) {
    const resolvedId = await ensureDemoAuthUser(supabase, user);
    userIdMap.set(user.id, resolvedId);
  }

  const profileRows = DEMO_USERS.map((u) => ({
    id: userIdMap.get(u.id) || u.id,
    full_name: u.full_name,
    phone: u.phone,
    city: u.city,
    is_demo: true,
    created_at: u.created_at,
  }));

  const { error: profileErr } = await supabase
    .from('profiles')
    .upsert(profileRows, { onConflict: 'id' });
  if (profileErr) {
    throw new Error(`Failed to upsert demo profiles: ${profileErr.message}`);
  }

  console.log(`Upserting ${DEMO_CARS.length} demo car listings (idempotent)...`);
  const carRows = DEMO_CARS.map((car) => ({
    id: car.id,
    user_id: userIdMap.get(car.user_id) || car.user_id,
    brand: car.brand,
    model: car.model,
    year: car.year,
    price: car.price,
    currency: car.currency,
    negotiable: car.negotiable,
    exchange_possible: car.exchange_possible,
    credit_available: car.credit_available,
    mileage: car.mileage,
    fuel: car.fuel,
    transmission: car.transmission,
    body_type: car.body_type,
    engine_volume: car.engine_volume,
    drive_type: car.drive_type,
    color: car.color,
    paint_condition: car.paint_condition,
    owners_count: car.owners_count,
    description: car.description,
    city: car.city,
    phone: car.phone,
    telegram: car.telegram,
    status: car.status,
    rejection_reason: car.rejection_reason ?? null,
    is_featured: car.is_featured,
    is_verified: Boolean(car.is_verified),
    is_demo: true,
    views_count: car.views_count,
    created_at: car.created_at,
  }));

  const { error: carsErr } = await supabase.from('cars').upsert(carRows, { onConflict: 'id' });
  if (carsErr) {
    throw new Error(`Failed to upsert demo cars: ${carsErr.message}`);
  }

  const demoCarIds = DEMO_CARS.map((c) => c.id);
  const { error: delImgErr } = await supabase
    .from('car_images')
    .delete()
    .in('car_id', demoCarIds);
  if (delImgErr) {
    throw new Error(`Failed to sync demo car images: ${delImgErr.message}`);
  }

  const imageRows = DEMO_CARS.flatMap((car) =>
    car.images.map((img) => ({
      car_id: car.id,
      url: img.url,
      position: img.position,
      is_cover: img.is_cover,
    }))
  );

  const { error: imgErr } = await supabase.from('car_images').insert(imageRows);
  if (imgErr) {
    throw new Error(`Failed to insert demo car images: ${imgErr.message}`);
  }

  console.log('Idempotent demo seed completed:', {
    users: profileRows.length,
    cars: carRows.length,
    images: imageRows.length,
    statusSummary,
  });
}

main().catch((err) => {
  console.error('Demo seed failed:', err);
  process.exit(1);
});
