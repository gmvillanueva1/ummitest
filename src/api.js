const BASE_URL = import.meta.env.VITE_API_BASE || window.__VESSEL_API_BASE__ || 'http://localhost:4000/api';

export const DEFAULT_VESSELS = [
  {
    id: 'aurora',
    name: 'MV Aurora Tide',
    type: 'Container vessel',
    status: 'At sea',
    location: 'South China Sea',
    eta: 'Singapore • 18:40',
    captain: 'Capt. I. Rahman',
    alert: '2 operational alerts',
    score: 96,
  },
  {
    id: 'atlas',
    name: 'MV Atlas Wave',
    type: 'Bulk carrier',
    status: 'In port',
    location: 'Rotterdam',
    eta: 'Departing • 06:10',
    captain: 'Capt. M. Fernandes',
    alert: '1 maintenance notice',
    score: 91,
  },
  {
    id: 'zephyr',
    name: 'MV Zephyr Bay',
    type: 'Ro-Ro vessel',
    status: 'Anchored',
    location: 'Jebel Ali',
    eta: 'Berth assigned • 02:20',
    captain: 'Capt. S. Okafor',
    alert: 'Compliance reviewed',
    score: 98,
  },
];

async function safeFetch(url, opts) {
  try {
    const res = await fetch(url, opts);
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return res.json();
  } catch (err) {
    console.warn('API fetch failed', url, err);
    throw err;
  }
}

export async function fetchVessels() {
  try {
    const data = await safeFetch(`${BASE_URL}/vessels`);
    if (Array.isArray(data)) return data;
    // if API returns object with list
    if (data && Array.isArray(data.items)) return data.items;
  } catch (e) {
    // ignore and fallback
  }
  return DEFAULT_VESSELS;
}

export async function fetchVesselDetails(id) {
  try {
    return await safeFetch(`${BASE_URL}/vessels/${encodeURIComponent(id)}`);
  } catch (e) {
    const fallback = DEFAULT_VESSELS.find((v) => v.id === id);
    return fallback ?? null;
  }
}

export default { fetchVessels, fetchVesselDetails, DEFAULT_VESSELS };

export async function fetchSearch(q) {
  try {
    const res = await safeFetch(`${BASE_URL}/search?q=${encodeURIComponent(q)}`);
    return res;
  } catch (e) {
    return { vessels: [], crew: [] };
  }
}

export function connectSSE(onData, onError) {
  try {
    const url = `${BASE_URL.replace(/\/$/, '')}/stream`;
    const es = new EventSource(url);
    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data);
        onData(data);
      } catch (e) {
        console.warn('SSE parse', e);
      }
    };
    es.onerror = (err) => {
      if (onError) onError(err);
    };
    return es;
  } catch (e) {
    if (onError) onError(e);
    return null;
  }
}
