import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const apiDir = path.resolve(
  process.env.API_DIR || path.join(root, "..", "warehouse-api"),
);
const local = path.join(root, ".local");
mkdirSync(local, { recursive: true });
if (existsSync(path.join(root, ".env")))
  process.loadEnvFile(path.join(root, ".env"));
let credentials;
const credentialsFile = path.join(local, "demo-credentials.json");
if (existsSync(credentialsFile))
  credentials = JSON.parse(readFileSync(credentialsFile, "utf8"));
else {
  credentials = {};
  for (const role of ["ADMIN", "AUDITOR", "TECHNICIAN"]) {
    credentials[`EVAL_${role}_USERNAME`] = `demo_${role.toLowerCase()}`;
    credentials[`EVAL_${role}_PASSWORD`] =
      randomBytes(18).toString("base64url");
  }
  writeFileSync(credentialsFile, JSON.stringify(credentials, null, 2), {
    mode: 0o600,
  });
}
const env = { ...credentials, ...process.env };
const candidates = [
  path.join(apiDir, ".venv"),
  path.join(apiDir, "..", ".venv"),
];
const pyIn = (folder) =>
  path.join(
    folder,
    process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
  );
let python = candidates.map(pyIn).find(existsSync);
function child(command, args, cwd, extraEnv = {}) {
  return spawn(command, args, {
    cwd,
    env: { ...env, ...extraEnv },
    stdio: "inherit",
    windowsHide: true,
  });
}
function run(command, args, cwd, extraEnv = {}) {
  return new Promise((resolve, reject) => {
    const task = child(command, args, cwd, extraEnv);
    task.on("error", reject);
    task.on("exit", (code) =>
      code === 0
        ? resolve()
        : reject(
            new Error(
              `${path.basename(command)} ${args[0]} exited with code ${code}`,
            ),
          ),
    );
  });
}
async function ensurePython() {
  if (!python) {
    const folder = candidates[0];
    await run(
      process.platform === "win32" ? "python" : "python3",
      ["-m", "venv", folder],
      apiDir,
    );
    python = pyIn(folder);
    await run(
      python,
      ["-m", "pip", "install", "-r", "requirements.txt"],
      apiDir,
    );
  }
}
async function seed(extraEnv) {
  await ensurePython();
  await run(python, ["manage.py", "migrate", "--noinput"], apiDir, extraEnv);
  await run(python, ["manage.py", "seed_demo"], apiDir, extraEnv);
}
async function freePort() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return port;
}
async function ready(url, processRef) {
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline) {
    if (processRef.exitCode !== null)
      throw new Error(`Server stopped before ${url} became ready.`);
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(2000) })).ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`Timed out waiting for ${url}`);
}
const servers = [];
async function stop() {
  for (const proc of servers) {
    if (proc.exitCode === null) {
      const stopped = new Promise((resolve) => proc.once("exit", resolve));
      proc.kill();
      await Promise.race([
        stopped,
        new Promise((resolve) => setTimeout(resolve, 3000)),
      ]);
    }
  }
}
async function launch(extraEnv) {
  const apiUrl = extraEnv.API_BASE_URL;
  const apiPort = new URL(apiUrl).port;
  servers.push(
    child(
      python,
      ["manage.py", "runserver", `127.0.0.1:${apiPort}`, "--noreload"],
      apiDir,
      extraEnv,
    ),
  );
  servers.push(
    child(process.execPath, ["node_modules/vite/bin/vite.js"], root, extraEnv),
  );
  await Promise.all([
    ready(`${apiUrl}/health/`, servers[0]),
    ready(extraEnv.UI_BASE_URL, servers[1]),
  ]);
}
const command = process.argv[2] || "start";
let temp;
try {
  if (command === "setup") {
    await seed({
      SQLITE_PATH: env.SQLITE_PATH || path.join(local, "development.sqlite3"),
    });
    console.log(
      "Setup complete. Local disposable credentials: .local/demo-credentials.json (never commit this file).",
    );
  } else if (command === "start" || command === "verify") {
    const verify = command === "verify";
    if (verify) temp = mkdtempSync(path.join(tmpdir(), "aeonscan-verify-"));
    const apiPort = verify ? await freePort() : Number(env.API_PORT || 8000);
    const uiPort = verify ? await freePort() : Number(env.PORT || 5173);
    const extra = {
      SQLITE_PATH: verify
        ? path.join(temp, "evaluation.sqlite3")
        : env.SQLITE_PATH || path.join(local, "development.sqlite3"),
      API_BASE_URL: `http://127.0.0.1:${apiPort}`,
      UI_BASE_URL: `http://127.0.0.1:${uiPort}`,
      HOST: "127.0.0.1",
      PORT: String(uiPort),
      CORS_ALLOWED_ORIGINS: `http://127.0.0.1:${uiPort}`,
      DJANGO_ALLOWED_HOSTS: "127.0.0.1,localhost",
      DJANGO_DEBUG: "true",
    };
    await seed(extra);
    if (verify) {
      await run(python, ["manage.py", "check"], apiDir, extra);
      await run(python, ["manage.py", "test", "--noinput"], apiDir, extra);
      await run(
        process.execPath,
        ["node_modules/typescript/bin/tsc", "-b"],
        root,
        extra,
      );
      await run(
        process.execPath,
        ["node_modules/vite/bin/vite.js", "build"],
        root,
        extra,
      );
    }
    await launch(extra);
    if (verify) {
      await run(
        process.execPath,
        ["node_modules/@playwright/test/cli.js", "test"],
        root,
        extra,
      );
      console.log(
        "Verification passed against a freshly migrated and seeded SQLite database.",
      );
    } else {
      console.log(
        `Workspace ready: ${extra.UI_BASE_URL}\nLocal credentials: .local/demo-credentials.json`,
      );
      await new Promise((resolve) => {
        process.once("SIGINT", resolve);
        process.once("SIGTERM", resolve);
        for (const proc of servers) proc.once("exit", resolve);
      });
    }
  } else throw new Error("Use setup, start or verify.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await stop();
  if (temp)
    rmSync(temp, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 200,
    });
}
