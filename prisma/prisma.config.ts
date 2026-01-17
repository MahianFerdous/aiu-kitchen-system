import path from "node:path";
import { defineConfig } from "prisma/config";

export default defineConfig({
  earlyAccess: true,
  schema: path.join(__dirname, "schema.prisma"),
  datasource: {
    url: "mysql://root@127.0.0.1:3306/aiu_kitchen_system",
  },
  migrate: {
    async adapter() {
      const { PrismaMariaDb } = await import("@prisma/adapter-mariadb");
      const { createPool } = await import("mariadb");

      const pool = createPool({
        host: "127.0.0.1",
        port: 3306,
        user: "root",
        password: "",
        database: "aiu_kitchen_system",
        connectionLimit: 5,
      });

      return new PrismaMariaDb(pool);
    },
  },
});
