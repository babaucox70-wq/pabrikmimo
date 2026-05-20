export const apiBase = process.env.NEXT_PUBLIC_API_BASE || "";

export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiBase + path, init);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

export async function postForm<T>(path: string, form: FormData): Promise<T> {
  const res = await fetch(apiBase + path, { method: "POST", body: form });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}
