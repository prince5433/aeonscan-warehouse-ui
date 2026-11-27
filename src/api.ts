declare const __API_BASE_URL__: string;
export const API_BASE = __API_BASE_URL__;
const key = "aeonscan.session";
export const session = {
  get: () => sessionStorage.getItem(key),
  set: (token: string) => sessionStorage.setItem(key, token),
  clear: () => sessionStorage.removeItem(key),
};

function describe(value: unknown, prefix = ""): string {
  if (typeof value === "string") return `${prefix}${value}`;
  if (Array.isArray(value))
    return value.map((x) => describe(x, prefix)).join(" ");
  if (value && typeof value === "object")
    return Object.entries(value)
      .map(([k, v]) =>
        describe(v, k === "detail" ? "" : `${k.replaceAll("_", " ")}: `),
      )
      .join(" ");
  return "Request failed. Please try again.";
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (session.get()) headers.set("Authorization", `Bearer ${session.get()}`);
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, {
      ...options,
      cache: "no-store",
      headers,
      signal: options.signal || AbortSignal.timeout(20000),
    });
  } catch {
    throw new ApiError(
      0,
      "Cannot reach the warehouse API. Check your connection and retry. Hosted services may take a moment to wake up.",
    );
  }
  if (!response.ok) {
    const data: unknown = await response
      .json()
      .catch(() => ({ detail: `Request failed (${response.status}).` }));
    if (response.status === 401 && path !== "/auth/login/") {
      session.clear();
      window.dispatchEvent(new Event("session-expired"));
    }
    throw new ApiError(response.status, describe(data));
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
