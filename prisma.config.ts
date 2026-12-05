import "dotenv/config";
import { defineConfig } from "prisma/config";

// Neon: DATABASE_URL = pooled (ใช้ในแอป), DIRECT_URL = unpooled (ใช้ตอน migrate)
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});
