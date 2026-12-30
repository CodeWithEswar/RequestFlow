import { spawnSync, spawn } from "node:child_process";
import path from "node:path";

const command = process.argv[2] ?? "dev";

const demoDbAbsPath = path.resolve(
  process.cwd(),
  "prisma",
  "requestflow-demo.db"
);
const demoEnv = {
  ...process.env,
  AUTH_MODE: "demo",
  ENABLE_LOCAL_DEMO_AUTH: "true",
  ENABLE_LOCAL_WORKSPACE: "true",
  APP_ORIGIN: process.env.APP_ORIGIN ?? "http://localhost:3000",
  DATABASE_URL: `file:${demoDbAbsPath}`,
  LOCAL_DATABASE_URL: `file:${demoDbAbsPath}`,
  // Placeholder URLs strictly for offline schema codegen during demo setup;
  // never connects to any remote server.
  CLOUD_DATABASE_URL:
    process.env.CLOUD_DATABASE_URL ||
    "postgresql://placeholder:placeholder@localhost:5432/postgres",
  CLOUD_DIRECT_URL:
    process.env.CLOUD_DIRECT_URL ||
    "postgresql://placeholder:placeholder@localhost:5432/postgres",
};

const prismaBin = path.resolve(
  process.cwd(),
  "node_modules",
  "prisma",
  "build",
  "index.js"
);
const tsxBin = path.resolve(
  process.cwd(),
  "node_modules",
  "tsx",
  "dist",
  "cli.mjs"
);
const nextBin = path.resolve(
  process.cwd(),
  "node_modules",
  "next",
  "dist",
  "bin",
  "next"
);

function runSync(bin, args, envOverride = demoEnv) {
  const result = spawnSync(process.execPath, [bin, ...args], {
    env: envOverride,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function runServer(args) {
  // Never pass placeholder Cloud DB URL to the runtime server so Cloud status
  // honestly reports "not_configured" when real CLOUD_DATABASE_URL is absent.
  const runtimeEnv = {
    ...process.env,
    AUTH_MODE: "demo",
    ENABLE_LOCAL_DEMO_AUTH: "true",
    ENABLE_LOCAL_WORKSPACE: "true",
    APP_ORIGIN: process.env.APP_ORIGIN ?? "http://localhost:3000",
    DATABASE_URL: `file:${demoDbAbsPath}`,
    LOCAL_DATABASE_URL: `file:${demoDbAbsPath}`,
  };
  const child = spawn(process.execPath, [nextBin, ...args], {
    env: runtimeEnv,
    stdio: "inherit",
  });
  child.on("exit", (code) => {
    process.exit(code ?? 0);
  });
}

if (command === "setup") {
  // Generate legacy default client, Cloud Postgres client (code-only), and Local SQLite client
  runSync(prismaBin, ["generate"]);
  runSync(prismaBin, ["generate", "--schema=prisma/cloud/schema.prisma"]);
  runSync(prismaBin, ["generate", "--schema=prisma/local/schema.prisma"]);
  runSync(prismaBin, [
    "migrate",
    "deploy",
    "--schema=prisma/local/schema.prisma",
  ]);
  runSync(tsxBin, ["prisma/seed.ts"]);
} else if (command === "dev") {
  runServer(["dev", "-H", "127.0.0.1", "-p", "3000"]);
} else if (command === "start") {
  runServer(["start", "-H", "127.0.0.1", "-p", "3000"]);
} else {
  console.error(
    `Unknown demo command "${command}". Expected one of: setup, dev, start.`
  );
  process.exit(1);
}
