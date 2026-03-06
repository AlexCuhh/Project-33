// src/components/FullFleet.jsx
import { useEffect, useMemo, useState } from "react";
import "./full-fleet.css";

// Premium tier weight (expand as you add classes)
const tierWeight = (cls) => {
  const w = {
    "Light Jet": 1,
    "Mid-Size Jet": 2,
    "Super Mid-Size Jet": 2.5,
    "Heavy Jet": 3,
    "Ultra Long Range": 4,
  };
  return w[cls] ?? 1;
};

const normalize = (v, min, max) => (max === min ? 0 : (v - min) / (max - min));

export default function FullFleet() {
  const [query, setQuery] = useState("");
  const [cls, setCls] = useState("All");
  const [sort, setSort] = useState("premium-desc");
  const [pax, setPax] = useState("Any");

  // ✅ pulled from DB (via your backend)
  const [aircraft, setAircraft] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // ---- 1) Fetch aircraft from backend (DB) ----
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setErr("");

      try {
        // Option A: pull the whole catalog then filter client-side (simple)
        // const res = await fetch("/api/aircraft");

        // Option B: server-side filtering/sorting (recommended for bigger catalogs)
        const params = new URLSearchParams();
        if (query.trim()) params.set("search", query.trim());
        if (cls !== "All") params.set("class", cls);
        if (pax !== "Any") params.set("minPax", String(Number(pax)));
        params.set("sort", sort);

        const res = await fetch(`/api/aircraft?${params.toString()}`);
        if (!res.ok) throw new Error(`Failed to load aircraft (${res.status})`);

        const data = await res.json();
        if (!cancelled) setAircraft(Array.isArray(data) ? data : data.items ?? []);
      } catch (e) {
        if (!cancelled) setErr(e?.message || "Failed to load aircraft");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [query, cls, pax, sort]);

  // Expected DB/API shape per aircraft:
  // {
  //   id, class, title, price, rangeNm, speedKts, pax,
  //   imgUrl,            // string URL (or null)
  //   tags: ["WiFi", ...]// array
  // }

  // ---- 2) Compute stats dynamically from whatever DB returns ----
  const stats = useMemo(() => {
    const init = {
      pax: { min: Infinity, max: -Infinity },
      range: { min: Infinity, max: -Infinity },
      speed: { min: Infinity, max: -Infinity },
      amenities: { min: Infinity, max: -Infinity },
      tier: { min: Infinity, max: -Infinity },
    };

    return aircraft.reduce((acc, a) => {
      acc.pax.min = Math.min(acc.pax.min, a.pax);
      acc.pax.max = Math.max(acc.pax.max, a.pax);

      acc.range.min = Math.min(acc.range.min, a.rangeNm);
      acc.range.max = Math.max(acc.range.max, a.rangeNm);

      acc.speed.min = Math.min(acc.speed.min, a.speedKts);
      acc.speed.max = Math.max(acc.speed.max, a.speedKts);

      const amenitiesCount = Array.isArray(a.tags) ? a.tags.length : 0;
      acc.amenities.min = Math.min(acc.amenities.min, amenitiesCount);
      acc.amenities.max = Math.max(acc.amenities.max, amenitiesCount);

      const tw = tierWeight(a.class);
      acc.tier.min = Math.min(acc.tier.min, tw);
      acc.tier.max = Math.max(acc.tier.max, tw);

      return acc;
    }, init);
  }, [aircraft]);

  const premiumScore = (a) => {
    const paxScore = normalize(a.pax, stats.pax.min, stats.pax.max);
    const rangeScore = normalize(a.rangeNm, stats.range.min, stats.range.max);
    const speedScore = normalize(a.speedKts, stats.speed.min, stats.speed.max);
    const amenitiesCount = Array.isArray(a.tags) ? a.tags.length : 0;
    const amenitiesScore = normalize(amenitiesCount, stats.amenities.min, stats.amenities.max);
    const tierScore = normalize(tierWeight(a.class), stats.tier.min, stats.tier.max);

    return (
      0.25 * rangeScore +
      0.20 * speedScore +
      0.15 * paxScore +
      0.20 * amenitiesScore +
      0.20 * tierScore
    );
  };

  // ---- 3) Dropdown options come from DB data (fully dynamic) ----
  const classOptions = useMemo(() => {
    const set = new Set(aircraft.map((a) => a.class).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [aircraft]);

  const paxOptions = useMemo(() => {
    // you can hardcode common mins if you want; this is truly dynamic
    const set = new Set(aircraft.map((a) => a.pax).filter((n) => typeof n === "number"));
    return ["Any", ...Array.from(set).sort((a, b) => a - b)];
  }, [aircraft]);

  // ---- 4) Featured = most premium currently loaded ----
  const enriched = useMemo(() => {
    const list = aircraft.map((a) => ({ ...a, premium: premiumScore(a) }));
    const topId = [...list].sort((x, y) => y.premium - x.premium)[0]?.id;
    return list.map((a) => ({ ...a, featured: a.id === topId }));
  }, [aircraft, stats]);

  return (
    <main className="fleetpage">
      {/* Hero */}
      <section className="fleetpage__hero">
        <div className="container fleetpage__heroInner">
          <h1>Explore Our Fleet</h1>
          <p>
            Select from meticulously maintained aircraft, operated by professionals,
            with premium amenities for a seamless journey.
          </p>
        </div>
      </section>

      {/* Filters */}
      <section className="fleetpage__filters">
        <div className="container">
          <div className="filters__bar">
            <div className="filters__row">
              <div className="filters__group">
                <label>Search</label>
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Name, feature, class…"
                />
              </div>

              <div className="filters__group">
                <label>Class</label>
                <select value={cls} onChange={(e) => setCls(e.target.value)}>
                  {classOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filters__group">
                <label>Passengers (min)</label>
                <select value={pax} onChange={(e) => setPax(e.target.value)}>
                  {paxOptions.map((opt) => (
                    <option key={String(opt)} value={String(opt)}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filters__group">
                <label>Sort</label>
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="premium-desc">Premium: High → Low</option>
                  <option value="premium-asc">Premium: Low → High</option>
                  <option value="price-asc">Price: Low → High</option>
                  <option value="price-desc">Price: High → Low</option>
                  <option value="range-desc">Range: High → Low</option>
                  <option value="range-asc">Range: Low → High</option>
                </select>
              </div>
            </div>

            <div className="filters__meta">
              {loading ? (
                <>Loading aircraft…</>
              ) : err ? (
                <span style={{ opacity: 0.9 }}>Error: {err}</span>
              ) : (
                <>
                  Showing <strong>{enriched.length}</strong> aircraft
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Grid */}
      <section className="fleetpage__grid">
        <div className="container cards cards--fleetpage">
          {!loading &&
            !err &&
            enriched.map((a) => (
              <article
                key={a.id}
                className={`card card--catalog ${a.featured ? "card--featured" : ""}`}
              >
                <div className="card__media">
                  <img
                    src={a.imgUrl || ""}
                    alt={a.title}
                    onError={(e) => {
                      // optional: fallback if imgUrl is broken/missing
                      e.currentTarget.style.display = "none";
                    }}
                  />
                </div>

                <div className="card__body">
                  <div className="card__toprow">
                    <span className="card__pill">{a.class}</span>
                    <div className="card__price">
                      ${Number(a.price).toLocaleString()} <span>/ hr</span>
                    </div>
                  </div>

                  <h3 className="card__title">{a.title}</h3>

                  <ul className="card__specs">
                    <li>👤 {a.pax}</li>
                    <li>📍 {Number(a.rangeNm).toLocaleString()} nm</li>
                    <li>⚡ {a.speedKts} kts</li>
                  </ul>

                  <div className="card__tags">
                    {(a.tags || []).map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>

                  <div className="card__actions">
                    <a className="btn btn--ghost" href="#details">
                      Details
                    </a>
                    <a className="btn btn--gold" href="book">
                      Book Now
                    </a>
                  </div>
                </div>
              </article>
            ))}
        </div>
      </section>

      {/* Concierge CTA */}
      <section className="fleetpage__concierge">
        <div className="container concierge">
          <h3>Need advice choosing the right jet?</h3>
          <p>
            Our concierge can recommend the perfect aircraft for your route, passenger
            count, and budget—often with same-day availability.
          </p>
          <a href="#contact" className="btn btn--gold btn--sm">
            Talk to Concierge
          </a>
        </div>
      </section>
    </main>
  );
}