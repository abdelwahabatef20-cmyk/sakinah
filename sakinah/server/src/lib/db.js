import { PrismaClient } from '@prisma/client';

let client;

/** One client per process. */
export function getDb() {
  if (!client) client = new PrismaClient();
  return client;
}
