import fs from 'node:fs';
import path from 'node:path';
import { SEED_CARS, SEED_REPORTS, SEED_USERS } from '../src/data/seedCars.ts';
import type { CarListing, CarReport, UserProfile } from '../src/types/car.ts';

export interface ServerStoreData {
  adminCredentialHash: string | null;
  cars: CarListing[];
  reports: CarReport[];
  users: UserProfile[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'avtora-store.json');

function ensureSafeStorePath(): string {
  if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid store path');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  return STORE_PATH;
}

function getInitialStore(): ServerStoreData {
  return {
    adminCredentialHash: null,
    cars: structuredClone(SEED_CARS),
    reports: structuredClone(SEED_REPORTS),
    users: structuredClone(SEED_USERS),
  };
}

function mergeUpgradedDemoRecords(parsed: Partial<ServerStoreData>): {
  data: ServerStoreData;
  upgraded: boolean;
} {
  const existingCars = Array.isArray(parsed.cars) ? parsed.cars : [];
  const existingUsers = Array.isArray(parsed.users) ? parsed.users : [];
  const existingReports = Array.isArray(parsed.reports) ? parsed.reports : [];

  const hasDemoSet = existingCars.some((c) => c.id === 'c0000000-0000-4000-8000-000000000100');
  if (hasDemoSet && existingUsers.length >= SEED_USERS.length) {
    return {
      upgraded: false,
      data: {
        adminCredentialHash:
          typeof parsed.adminCredentialHash === 'string' ? parsed.adminCredentialHash : null,
        cars: existingCars,
        reports: existingReports.length ? existingReports : structuredClone(SEED_REPORTS),
        users: existingUsers,
      },
    };
  }

  // Preserve custom user-created non-demo listings and users while upgrading the demo set
  const customCars = existingCars.filter(
    (c) => !c.is_demo && !c.id.startsWith('car-')
  );
  const existingUserIds = new Set(existingUsers.map((u) => u.id));
  const mergedUsers = [
    ...existingUsers.filter((u) => !u.id.startsWith('user-demo-')),
    ...structuredClone(SEED_USERS).filter((u) => !existingUserIds.has(u.id)),
  ];

  const existingCarIds = new Set(customCars.map((c) => c.id));
  const mergedCars = [
    ...customCars,
    ...structuredClone(SEED_CARS).filter((c) => !existingCarIds.has(c.id)),
  ];

  return {
    upgraded: true,
    data: {
      adminCredentialHash:
        typeof parsed.adminCredentialHash === 'string' ? parsed.adminCredentialHash : null,
      cars: mergedCars,
      reports: existingReports.length ? existingReports : structuredClone(SEED_REPORTS),
      users: mergedUsers,
    },
  };
}

export function readServerStore(): ServerStoreData {
  const filePath = ensureSafeStorePath();
  if (!fs.existsSync(filePath)) {
    const initial = getInitialStore();
    writeServerStore(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ServerStoreData>;
    const { data, upgraded } = mergeUpgradedDemoRecords(parsed);
    if (upgraded) {
      writeServerStore(data);
    }
    return data;
  } catch {
    const initial = getInitialStore();
    writeServerStore(initial);
    return initial;
  }
}

export function writeServerStore(data: ServerStoreData): void {
  const filePath = ensureSafeStorePath();
  const tmpPath = path.resolve(DATA_DIR, `avtora-store.${process.pid}.tmp`);
  if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp store path');
  }
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}
