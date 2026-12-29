import { spawnSync, spawn } from "node:child_process";
import path from "node:path";

const command = process.argv[2] ?? "dev";

const demoEnv = {
  ...process.env,
  AUTH_MODE: "demo",
  ENABLE_LOCAL_DEMO_AUTH: "true",
  APP_ORIGIN: process.env.APP_ORIGIN ?? "http://localhost:3000",
  DATABASE_URL: "file:./requestflow-demo.db",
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

function runSync(bin, args) {
  const result = spawnSync(process.execPath, [bin, ...args], {
    env: demoEnv,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function runServer(args) {
  const child = spawn(process.execPath, [nextBin, ...args], {
    env: demoEnv,
    stdio: "inherit",
  });
  child.on("exit", (code) => {
    process.exit(code ?? 0);
  });
}

if (command === "setup") {
  runSync(prismaBin, ["generate"]);
  runSync(prismaBin, ["migrate", "deploy"]);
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
