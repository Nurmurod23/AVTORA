import type { CarListing, CarReport, UserProfile } from '../types/car.ts';
import {
  ADMIN_USER_UUID,
  DEMO_CARS,
  DEMO_USERS,
  HERO_BANNER_IMAGE,
} from './demoDataset.ts';

export { HERO_BANNER_IMAGE };

export const SEED_USERS: UserProfile[] = [
  ...DEMO_USERS,
  {
    id: ADMIN_USER_UUID,
    email: 'elow9020@gmail.com',
    full_name: 'Avtora Admin',
    phone: '+998909990011',
    city: 'Toshkent',
    email_verified: true,
    is_demo: false,
    created_at: '2026-01-10T08:00:00.000Z',
    roles: ['user', 'admin'],
  },
];

export const SEED_CARS: CarListing[] = DEMO_CARS;

export const SEED_REPORTS: CarReport[] = [
  {
    id: 'rep-demo-1',
    car_id: DEMO_CARS[7].id,
    car_title: `${DEMO_CARS[7].year} ${DEMO_CARS[7].brand} ${DEMO_CARS[7].model}`,
    reporter_id: DEMO_USERS[0].id,
    reporter_name: DEMO_USERS[0].full_name,
    reason: "Narx yoki ma'lumot noto'g'ri",
    details: 'Dvigatel hajmi va yurgan masofani qo‘shimcha tekshirish kerak.',
    status: 'open',
    created_at: '2026-11-28T16:10:00.000Z',
  },
];
