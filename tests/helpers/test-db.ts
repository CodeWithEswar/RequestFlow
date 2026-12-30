import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

export interface IsolatedTestDatabase {
  dbPath: string;
  databaseUrl: string;
  prisma: PrismaClient;
  reconnect: () => Promise<PrismaClient>;
  cleanup: () => Promise<void>;
}

const PRISMA_BIN = path.resolve(
  process.cwd(),
  "node_modules",
  "prisma",
  "build",
  "index.js"
);

function removeSqliteArtifacts(dbPath: string) {
  for (const suffix of ["", "-journal", "-wal", "-shm"]) {
    const filePath = `${dbPath}${suffix}`;
    if (existsSync(filePath)) {
      rmSync(filePath, { force: true, maxRetries: 5, retryDelay: 100 });
    }
  }
}

export function createIsolatedTestDatabase(): IsolatedTestDatabase {
  const dbPath = path.join(os.tmpdir(), `requestflow-test-${randomUUID()}.db`);
  const databaseUrl = `file:${dbPath.replace(/\\/g, "/")}`;

  // Some Windows schema engine builds expect the SQLite file to exist.
  writeFileSync(dbPath, "", { flag: "wx" });
  try {
    execFileSync(process.execPath, [PRISMA_BIN, "migrate", "deploy"], {
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl,
      },
      stdio: "pipe",
    });
  } catch (error) {
    removeSqliteArtifacts(dbPath);
    throw error;
  }

  let client = new PrismaClient({
    datasources: {
      db: {
        url: databaseUrl,
      },
    },
  });

  return {
    dbPath,
    databaseUrl,
    get prisma() {
      return client;
    },
    async reconnect() {
      await client.$disconnect();
      client = new PrismaClient({
        datasources: {
          db: {
            url: databaseUrl,
          },
        },
      });
      await client.$connect();
      return client;
    },
    async cleanup() {
      await client.$disconnect();
      removeSqliteArtifacts(dbPath);
    },
  };
}
