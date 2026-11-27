import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";
import { randomUUID } from "node:crypto";

const apiUrl = (
  process.env.API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  "http://127.0.0.1:8000"
).replace(/\/$/, "");
type Role = "ADMIN" | "AUDITOR" | "TECHNICIAN";
function credentials(role: Role) {
  const username = process.env[`EVAL_${role}_USERNAME`];
  const password = process.env[`EVAL_${role}_PASSWORD`];
  if (!username || !password)
    throw new Error(
      `Set EVAL_${role}_USERNAME and EVAL_${role}_PASSWORD before running tests.`,
    );
  return { username, password };
}
async function login(page: Page, role: Role) {
  const user = credentials(role);
  await page.goto("/login");
  await page.getByLabel("Username", { exact: true }).fill(user.username);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Warehouse overview" }),
  ).toBeVisible();
}
async function token(request: APIRequestContext, role: Role) {
  const response = await request.post(`${apiUrl}/api/auth/login/`, {
    data: credentials(role),
  });
  expect(
    response.status(),
    "API login should succeed with supplied local credentials",
  ).toBe(200);
  return (await response.json()).token as string;
}
const auth = (value: string) => ({ Authorization: `Bearer ${value}` });
async function floor(request: APIRequestContext, value: string) {
  const response = await request.get(`${apiUrl}/api/warehouse/`, {
    headers: auth(value),
  });
  expect(response.status()).toBe(200);
  return (await response.json()) as {
    occupied: number;
    locations: {
      code: string;
      is_transfer: boolean;
      pallet: { id: number; number: string } | null;
    }[];
  };
}
async function cleanup(
  request: APIRequestContext,
  value: string,
  location: string,
  id: number,
) {
  const response = await request.post(
    `${apiUrl}/api/locations/${location}/unload/`,
    { headers: auth(value), data: { pallet_id: id } },
  );
  expect([200, 409]).toContain(response.status());
}

test("login validation, all 25 labelled locations and session logout", async ({
  page,
}) => {
  await page.goto("/login");
  await page
    .getByLabel("Username", { exact: true })
    .fill(`missing-${randomUUID()}`);
  await page
    .getByLabel("Password", { exact: true })
    .fill("disposable-invalid-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Invalid username or password",
  );
  await login(page, "ADMIN");
  await expect(
    page.getByRole("button", {
      name: /^[A-E][1-5] (Free|Occupied|Transfer point)$/,
    }),
  ).toHaveCount(25);
  await page.getByRole("button", { name: "A1 Transfer point" }).click();
  await expect(page.getByText("The gateway to your floor")).toBeVisible();
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("heading", { name: "Warehouse overview" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
});

test("technician loads through the UI, sees pallet details, and unloads back to original count", async ({
  page,
  request,
}) => {
  const value = await token(request, "TECHNICIAN");
  const before = await floor(request, value);
  const slot = before.locations.find((x) => !x.is_transfer && !x.pallet);
  expect(
    slot,
    "Use a seeded warehouse with at least one available location",
  ).toBeTruthy();
  const number = `E2E-${randomUUID().slice(0, 10)}`;
  let palletId: number | undefined;
  try {
    await login(page, "TECHNICIAN");
    await page
      .getByRole("button", { name: "Load pallet", exact: true })
      .click();
    const dialog = page.getByRole("dialog", { name: "Load a pallet" });
    await dialog.getByLabel("Pallet number").fill(number);
    await dialog.getByLabel("Barcode").fill(`BC-${number}`);
    await dialog.getByLabel("Product name").fill("Playwright sensor modules");
    await dialog.getByLabel("Quantity").fill("37");
    await dialog.getByLabel("Destination").selectOption(slot!.code);
    await dialog.getByRole("button", { name: "Confirm load" }).click();
    await expect(dialog).not.toBeVisible();
    await expect(
      page.getByRole("button", { name: `${slot!.code} Occupied`, exact: true }),
    ).toBeVisible();
    palletId = (await floor(request, value)).locations.find(
      (x) => x.code === slot!.code,
    )!.pallet!.id;
    await page
      .getByRole("button", { name: `${slot!.code} Occupied`, exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Playwright sensor modules" }),
    ).toBeVisible();
    await expect(page.getByText("37 units", { exact: true })).toBeVisible();
    await page
      .getByRole("button", { name: "Unload pallet", exact: true })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Confirm unload" })
      .click();
    await expect(
      page.getByRole("button", { name: `${slot!.code} Free`, exact: true }),
    ).toBeVisible();
    expect((await floor(request, value)).occupied).toBe(before.occupied);
  } finally {
    // Also recover a successful load if a subsequent UI assertion failed.
    const current = (await floor(request, value)).locations.find(
      (x) => x.code === slot!.code,
    )?.pallet;
    if (current?.number === number)
      await cleanup(request, value, slot!.code, current.id || palletId!);
  }
});

test("auditor can inspect dashboard and search inventory; stock/admin APIs reject access", async ({
  page,
  request,
}) => {
  const value = await token(request, "AUDITOR");
  await login(page, "AUDITOR");
  await expect(
    page.getByRole("button", { name: "Load pallet", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole("link", { name: "User management" })).toHaveCount(
    0,
  );
  await page.getByRole("link", { name: "Audit dashboard" }).click();
  await expect(
    page.getByRole("heading", { name: "Audit dashboard" }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: /Seven-day warehouse capacity chart/ }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Search pallets" })
    .fill(`no-match-${randomUUID()}`);
  await expect(page.getByText("No pallets match this view.")).toBeVisible();
  const load = await request.post(`${apiUrl}/api/pallets/load/`, {
    headers: auth(value),
    data: {},
  });
  expect(load.status()).toBe(403);
  const users = await request.get(`${apiUrl}/api/users/`, {
    headers: auth(value),
  });
  expect(users.status()).toBe(403);
});

test("technician cannot access audit or user administration, even through direct routes", async ({
  page,
  request,
}) => {
  const value = await token(request, "TECHNICIAN");
  await login(page, "TECHNICIAN");
  await expect(page.getByRole("link", { name: "Audit dashboard" })).toHaveCount(
    0,
  );
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Warehouse overview" }),
  ).toBeVisible();
  expect(
    (
      await request.get(`${apiUrl}/api/dashboard/`, { headers: auth(value) })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.get(`${apiUrl}/api/users/`, { headers: auth(value) })
    ).status(),
  ).toBe(403);
});

test("backend rejects occupied destinations, A1 storage, invalid quantity and stale unload", async ({
  request,
}) => {
  const value = await token(request, "TECHNICIAN");
  const current = await floor(request, value);
  const occupied = current.locations.find((x) => x.pallet)!;
  const free = current.locations.find((x) => !x.is_transfer && !x.pallet)!;
  const base = {
    number: `INVALID-${randomUUID()}`,
    barcode: randomUUID(),
    product_name: "Invalid test",
    quantity: 2,
  };
  for (const [data, expected] of [
    [{ ...base, location: occupied.code }, 409],
    [{ ...base, location: "A1" }, 400],
    [{ ...base, location: free.code, quantity: -1 }, 400],
    [{ ...base, location: free.code, quantity: 1.5 }, 400],
    [{ ...base, location: free.code, number: occupied.pallet!.number }, 409],
  ] as const) {
    const result = await request.post(`${apiUrl}/api/pallets/load/`, {
      headers: auth(value),
      data,
    });
    expect(result.status()).toBe(expected);
  }
  const stale = await request.post(
    `${apiUrl}/api/locations/${occupied.code}/unload/`,
    { headers: auth(value), data: { pallet_id: occupied.pallet!.id + 100000 } },
  );
  expect(stale.status()).toBe(409);
  expect((await floor(request, value)).occupied).toBe(current.occupied);
});

test("changes from a second session appear on the map within five seconds", async ({
  page,
  request,
}) => {
  const value = await token(request, "TECHNICIAN");
  const current = await floor(request, value);
  const free = current.locations.find((x) => !x.is_transfer && !x.pallet)!;
  const number = `SYNC-${randomUUID().slice(0, 10)}`;
  await login(page, "AUDITOR");
  const response = await request.post(`${apiUrl}/api/pallets/load/`, {
    headers: auth(value),
    data: {
      number,
      barcode: `BC-${number}`,
      product_name: "Cross-session test",
      quantity: 9,
      location: free.code,
    },
  });
  expect(response.status()).toBe(201);
  const id = (await response.json()).id as number;
  try {
    await expect(
      page.getByRole("button", { name: `${free.code} Occupied`, exact: true }),
    ).toBeVisible({ timeout: 5000 });
    await page
      .getByRole("button", { name: `${free.code} Occupied`, exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Cross-session test" }),
    ).toBeVisible();
  } finally {
    await cleanup(request, value, free.code, id);
  }
  await expect(
    page.getByRole("button", { name: `${free.code} Free`, exact: true }),
  ).toBeVisible({ timeout: 5000 });
});

test("admin creates a user, resets password, changes role and removes access", async ({
  page,
  request,
}) => {
  const adminToken = await token(request, "ADMIN");
  const username = `e2e_${randomUUID().slice(0, 8)}`;
  const password = `P!${randomUUID()}`;
  const nextPassword = `R!${randomUUID()}`;
  let userId: number | undefined;
  try {
    await login(page, "ADMIN");
    await page.getByRole("link", { name: "User management" }).click();
    await page.getByRole("button", { name: "Add user" }).click();
    let dialog = page.getByRole("dialog");
    await dialog.getByLabel("Username", { exact: true }).fill(username);
    await dialog.getByLabel("Display name").fill("E2E member");
    await dialog.getByLabel("Password", { exact: true }).fill(password);
    await dialog.getByRole("button", { name: "Create user" }).click();
    await expect(dialog).not.toBeVisible();
    const list = await request.get(`${apiUrl}/api/users/`, {
      headers: auth(adminToken),
    });
    userId = (await list.json()).find(
      (u: { username: string }) => u.username === username,
    ).id;
    const createdLogin = await request.post(`${apiUrl}/api/auth/login/`, {
      data: { username, password },
    });
    expect(createdLogin.status()).toBe(200);
    const oldToken = (await createdLogin.json()).token as string;
    await page
      .getByRole("button", { name: `Manage ${username}`, exact: true })
      .click();
    dialog = page.getByRole("dialog");
    await dialog
      .getByRole("combobox", { name: "Role", exact: true })
      .selectOption("auditor");
    await dialog
      .getByLabel("New password", { exact: false })
      .fill(nextPassword);
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await expect(dialog).not.toBeVisible();
    expect(
      (
        await request.get(`${apiUrl}/api/auth/me/`, { headers: auth(oldToken) })
      ).status(),
    ).toBe(401);
    const newLogin = await request.post(`${apiUrl}/api/auth/login/`, {
      data: { username, password: nextPassword },
    });
    expect(newLogin.status()).toBe(200);
    const newToken = (await newLogin.json()).token as string;
    expect(
      (
        await request.get(`${apiUrl}/api/dashboard/`, {
          headers: auth(newToken),
        })
      ).status(),
    ).toBe(200);
    await page
      .getByRole("button", { name: `Manage ${username}`, exact: true })
      .click();
    await page.getByRole("dialog").getByLabel("Account is active").uncheck();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Save changes" })
      .click();
    await expect(page.getByRole("dialog")).not.toBeVisible();
    expect(
      (
        await request.get(`${apiUrl}/api/auth/me/`, { headers: auth(newToken) })
      ).status(),
    ).toBe(401);
    expect(
      (
        await request.post(`${apiUrl}/api/auth/login/`, {
          data: { username, password: nextPassword },
        })
      ).status(),
    ).toBe(401);
  } finally {
    if (userId)
      await request.patch(`${apiUrl}/api/users/${userId}/`, {
        headers: auth(adminToken),
        data: { is_active: false },
      });
  }
});

test("all roles can inspect database-backed shuttle status", async ({
  page,
  request,
}) => {
  for (const role of ["ADMIN", "AUDITOR", "TECHNICIAN"] as const) {
    const value = await token(request, role);
    const response = await request.get(`${apiUrl}/api/shuttle/`, {
      headers: auth(value),
    });
    expect(response.status()).toBe(200);
    const shuttle = await response.json();
    expect(shuttle.battery).toBeGreaterThanOrEqual(0);
    expect(shuttle.battery).toBeLessThanOrEqual(100);
  }
  await login(page, "TECHNICIAN");
  await page.getByRole("link", { name: "Shuttle status" }).click();
  await expect(
    page.getByRole("heading", { name: "SH-01", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("progressbar", { name: "Shuttle battery" }),
  ).toBeVisible();
});

test("mobile map and pallet inspection fit a narrow viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, "TECHNICIAN");
  await expect(
    page.getByRole("button", { name: "E5 Free", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "B1 Occupied", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Precision bearings" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Load pallet", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("loss of API connectivity shows a clear error without crashing the map", async ({
  page,
}) => {
  await login(page, "TECHNICIAN");
  await page.route("**/api/warehouse/", (route) => route.abort());
  await expect(page.getByRole("alert")).toContainText(
    "Cannot reach the warehouse API",
    { timeout: 10000 },
  );
  await expect(
    page.getByRole("button", { name: "Load pallet", exact: true }),
  ).toBeDisabled();
  await page.unroute("**/api/warehouse/");
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Load pallet", exact: true }),
  ).toBeEnabled();
});
