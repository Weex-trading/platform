export const CLOUD_DB_URL =
  process.env.NEXT_PUBLIC_FIREBASE_DB_URL ||
  'https://trading-2eb4d-default-rtdb.firebaseio.com/weex';

export const cloudBase = () => CLOUD_DB_URL.trim().replace(/\/+$/, '');
export const emailKey = (email) =>
  String(email || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-zA-Z0-9]/g, '_');

export async function cloudGet(path) {
  const res = await fetch(`${cloudBase()}/${path}.json?t=${Date.now()}`, {
    cache: 'no-store',
  });
  if (!res.ok) return null;
  return await res.json();
}

export async function cloudPut(path, data) {
  const res = await fetch(`${cloudBase()}/${path}.json`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.ok;
}

export async function cloudDelete(path) {
  const res = await fetch(`${cloudBase()}/${path}.json`, {
    method: 'DELETE',
  });
  return res.ok;
}
