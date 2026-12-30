// Recherche de lieux précis (cinémas, restos, bars…) — Photon (OpenStreetMap) + Overpass, gratuits et sans clé.
export const PLACE_CATS = [
  { id: "cinema", icon: "🎬", label: "Cinéma", tag: '["amenity"="cinema"]' },
  { id: "restaurant", icon: "🍽️", label: "Restaurant", tag: '["amenity"="restaurant"]' },
  { id: "cafe", icon: "☕", label: "Café", tag: '["amenity"="cafe"]' },
  { id: "bar", icon: "🍻", label: "Bar", tag: '["amenity"~"^(bar|pub)$"]' },
  { id: "club", icon: "🪩", label: "Boîte de nuit", tag: '["amenity"="nightclub"]' },
  { id: "park", icon: "🌳", label: "Parc", tag: '["leisure"~"^(park|garden)$"]' },
  { id: "sport", icon: "🏋️", label: "Sport", tag: '["leisure"~"^(sports_centre|fitness_centre|stadium|pitch|swimming_pool)$"]' },
  { id: "bowling", icon: "🎳", label: "Loisirs", tag: '["leisure"~"^(bowling_alley|amusement_arcade|escape_game|miniature_golf)$"]' },
  { id: "museum", icon: "🏛️", label: "Musée", tag: '["tourism"~"^(museum|gallery)$"]' },
  { id: "theatre", icon: "🎭", label: "Théâtre / salle", tag: '["amenity"~"^(theatre|arts_centre|events_venue)$"]' },
];

const ICON_BY_VALUE = { cinema: "🎬", restaurant: "🍽️", fast_food: "🍔", cafe: "☕", bar: "🍻", pub: "🍻", nightclub: "🪩", park: "🌳", garden: "🌳", sports_centre: "🏋️", fitness_centre: "🏋️", stadium: "🏟️", swimming_pool: "🏊", museum: "🏛️", gallery: "🖼️", theatre: "🎭", library: "📚", university: "🎓", school: "🏫", hospital: "🏥", station: "🚉", hotel: "🏨", beach: "🏖️", bowling_alley: "🎳", zoo: "🦁", attraction: "🎡" };

const km = (a, b, c, d) => { const R = 6371, r = Math.PI / 180, dl = (c - a) * r, dg = (d - b) * r; const x = Math.sin(dl / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
export const distLabel = d => d == null ? "" : d < 1 ? `${Math.round(d * 10) * 100} m` : `${d < 10 ? d.toFixed(1) : Math.round(d)} km`;

let _pos = null;
export function getPosOnce() {
  if (_pos) return Promise.resolve(_pos);
  return new Promise(res => {
    if (!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition(p => { _pos = { lat: p.coords.latitude, lon: p.coords.longitude }; res(_pos); }, () => res(null), { timeout: 6000, maximumAge: 300000 });
  });
}

const fromPhoton = (f, bias) => {
  const p = f.properties || {}, [lon, lat] = f.geometry.coordinates;
  const street = [p.housenumber, p.street].filter(Boolean).join(" ");
  const city = p.city || p.town || p.village || p.county || "";
  const isPoi = !!p.name && !["street", "house", "locality"].includes(p.type) && p.osm_key !== "highway" && p.osm_key !== "place";
  const name = p.name || street || city;
  const sub = [isPoi ? street : (p.name ? [street] : []), p.postcode, city].flat().filter(Boolean).join(", ").replace(/, (\d{4,5}), /, ", $1 ");
  return {
    name, sub, lat, lon, icon: isPoi ? (ICON_BY_VALUE[p.osm_value] || "📍") : (p.osm_key === "place" ? "🏙️" : "📍"),
    label: isPoi ? `${name}${city ? ", " + city : ""}` : [name !== city ? name : "", p.postcode, city].filter(Boolean).join(" "),
    dist: bias ? km(bias.lat, bias.lon, lat, lon) : null, poi: isPoi, cc: p.countrycode,
  };
};

// Combine le signal de l'utilisateur et un délai maximum
const withTimeout = (signal, ms) => {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  const onAbort = () => ctrl.abort();
  if (signal) { if (signal.aborted) ctrl.abort(); else signal.addEventListener("abort", onAbort); }
  return { signal: ctrl.signal, done: () => { clearTimeout(t); signal && signal.removeEventListener("abort", onAbort); } };
};

async function viaPhoton(q, bias, signal) {
  const u = new URL("https://photon.komoot.io/api/");
  u.searchParams.set("q", q); u.searchParams.set("limit", "10"); u.searchParams.set("lang", "fr");
  if (bias) { u.searchParams.set("lat", bias.lat); u.searchParams.set("lon", bias.lon); u.searchParams.set("location_bias_scale", "0.4"); }
  const w = withTimeout(signal, 4500);
  try {
    const r = await fetch(u, { signal: w.signal }); if (!r.ok) throw new Error("photon");
    const j = await r.json();
    const seen = new Set();
    return (j.features || []).map(f => fromPhoton(f, bias)).filter(x => { const k = x.name + "|" + x.sub; if (seen.has(k)) return false; seen.add(k); return true; });
  } finally { w.done(); }
}

// Adresses et communes de France (service public, très fiable pour les villes)
async function viaAdresse(q, bias, signal) {
  const w = withTimeout(signal, 6000);
  try {
    const r = await fetch(`https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(q)}&limit=6&autocomplete=1`, { signal: w.signal }); if (!r.ok) throw new Error("adresse");
    const j = await r.json();
    return (j.features || []).map(f => { const p = f.properties; return { name: p.type === "municipality" ? p.city : p.name, sub: `${p.postcode} ${p.type === "municipality" ? "" : p.city}`.trim(), lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], icon: "📍", label: p.type === "municipality" ? `${p.city} ${p.postcode}` : p.label, dist: bias ? km(bias.lat, bias.lon, f.geometry.coordinates[1], f.geometry.coordinates[0]) : null, poi: false }; });
  } finally { w.done(); }
}

// Les deux services sont interrogés en même temps : si l'un est lent, en panne ou vide, l'autre prend le relais
export async function searchPlaces(q, { bias, signal } = {}) {
  q = (q || "").trim(); if (q.length < 2) return [];
  const a = viaPhoton(q, bias, signal).then(v => ({ v }), e => ({ e }));
  const b = viaAdresse(q, bias, signal).then(v => ({ v }), e => ({ e }));
  // Photon a 1,2 s pour répondre ; sinon, si l'autre service a déjà des résultats, on les montre tout de suite
  const quick = await Promise.race([a, new Promise(r => setTimeout(() => r(null), 1200))]);
  if (quick === null) {
    const rb0 = await Promise.race([b, a.then(() => null)]);
    if (rb0 && rb0.v && rb0.v.length) return rb0.v;
  }
  const ra = await a;
  if (signal && signal.aborted) { const e = new Error("abort"); e.name = "AbortError"; throw e; }
  if (ra.v && ra.v.length) return ra.v;
  const rb = await b;
  if (signal && signal.aborted) { const e = new Error("abort"); e.name = "AbortError"; throw e; }
  if (rb.v && rb.v.length) return rb.v;
  if (ra.v || rb.v) return [];            // un service a répondu : simplement aucun résultat
  throw (ra.e || rb.e || new Error("places"));
}

export async function nearbyPlaces(cat, { lat, lon }, { radius = 8000, signal } = {}) {
  const ql = `[out:json][timeout:14];nwr(around:${radius},${lat},${lon})${cat.tag}[name];out center tags 60;`;
  let j = null;
  for (const url of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) {
    try { const r = await fetch(url, { method: "POST", body: "data=" + encodeURIComponent(ql), headers: { "Content-Type": "application/x-www-form-urlencoded" }, signal }); if (r.ok) { j = await r.json(); break; } } catch (e) { if (e.name === "AbortError") throw e; }
  }
  if (!j) throw new Error("overpass");
  const seen = new Set();
  return (j.elements || []).map(e => {
    const t = e.tags || {}, la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon; if (la == null) return null;
    const city = t["addr:city"] || t["addr:suburb"] || "";
    const street = [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" ");
    return { name: t.name, sub: [street, city].filter(Boolean).join(", "), lat: la, lon: lo, icon: cat.icon, label: city ? `${t.name}, ${city}` : t.name, dist: km(lat, lon, la, lo), poi: true };
  }).filter(Boolean).filter(x => { const k = x.name + x.lat.toFixed(3); if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => a.dist - b.dist).slice(0, 30);
}
