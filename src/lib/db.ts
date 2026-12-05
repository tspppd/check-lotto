import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;
  return new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });
}

/**
 * null เมื่อยังไม่ได้ตั้ง DATABASE_URL — แอปยังทำงานได้โดยดึงจาก API กองสลากตรง
 */
export const prisma: PrismaClient | null = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production" && prisma) globalForPrisma.prisma = prisma;
