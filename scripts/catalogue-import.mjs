#!/usr/bin/env node
/**
 * Local counterpart of /api/admin/pi-catalogue: writes prisma/catalogue.mjs into
 * whatever DATABASE_URL points at. Used against the local database when building
 * and screenshotting the shop; the deployed branch uses the route instead,
 * because the live DATABASE_URL is a sensitive variable and cannot be read back.
 *
 *   npm run catalogue:import
 */
import { PrismaClient } from '@prisma/client';
import { importCatalogue } from '../prisma/catalogue.mjs';

const prisma = new PrismaClient();
try {
  const result = await importCatalogue(prisma);
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
