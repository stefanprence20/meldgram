import { getServer } from "./config.js";

function headers(apiKey?: string): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey) h["Authorization"] = `Bearer ${apiKey}`;
  return h;
}

async function handleResponse(res: Response): Promise<unknown> {
  const body = await res.json();
  if (!res.ok) {
    const msg =
      (body as { error?: string }).error ?? `HTTP ${res.status}`;
    const code = (body as { code?: string }).code;
    const err = new Error(msg) as Error & { code?: string; status: number };
    err.code = code;
    err.status = res.status;
    throw err;
  }
  return body;
}

export async function apiPost(
  path: string,
  body: unknown,
  apiKey?: string,
): Promise<unknown> {
  const res = await fetch(`${getServer()}${path}`, {
    method: "POST",
    headers: headers(apiKey),
    body: JSON.stringify(body),
  });
  return handleResponse(res);
}

export async function apiGet(
  path: string,
  apiKey?: string,
): Promise<unknown> {
  const h: Record<string, string> = {};
  if (apiKey) h["Authorization"] = `Bearer ${apiKey}`;
  const res = await fetch(`${getServer()}${path}`, { headers: h });
  return handleResponse(res);
}

export async function apiPostForm(
  path: string,
  formData: FormData,
  apiKey: string,
): Promise<unknown> {
  const res = await fetch(`${getServer()}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: formData,
  });
  return handleResponse(res);
}
