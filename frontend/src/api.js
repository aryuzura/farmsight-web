const ENV_API_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const LOCAL_DEV_API_URL = 'http://127.0.0.1:8000';

function toStaticPath(endpoint) {
  const cleanPath = endpoint.split('?')[0].replace(/\/+$/, '');
  const normalized = cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;
  return `/api-static${normalized}.json`;
}

async function fetchJson(url, endpointLabel) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `Gagal mengambil ${endpointLabel}: HTTP ${response.status}`
    );
  }

  const data = await response.json();

  // Respons boleh berupa array atau objek JSON.
  if (data === null || typeof data !== 'object') {
    throw new Error(
      `Format respons ${endpointLabel} harus berupa array atau objek JSON`
    );
  }

  return data;
}

export async function fetchApi(endpoint) {
  try {
    if (ENV_API_URL) {
      return await fetchJson(`${ENV_API_URL}${endpoint}`, endpoint);
    }

    if (import.meta.env.DEV) {
      try {
        return await fetchJson(`${LOCAL_DEV_API_URL}${endpoint}`, endpoint);
      } catch {
        return await fetchJson(toStaticPath(endpoint), endpoint);
      }
    }

    return await fetchJson(toStaticPath(endpoint), endpoint);
  } catch (error) {
    console.error(`Error pada ${endpoint}:`, error);
    throw error;
  }
}
