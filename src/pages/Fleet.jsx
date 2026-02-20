// src/components/Fleet.jsx
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

export default function Fleet() {
  const [allJets, setAllJets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setErr("");

      try {
        const res = await fetch("/api/aircraft");
        if (!res.ok) throw new Error(`Failed to load fleet (${res.status})`);
        const data = await res.json();
        const items = Array.isArray(data) ? data : data.items ?? [];

        const normalized = items.map((j) => ({
          id: j.id ?? j._id ?? j.aircraft_id,
          tier: j.tier ?? j.class ?? j.category ?? "Light Jet",
          pricePerHour: Number(j.pricePerHour ?? j.price ?? 0),
          title: j.title ?? j.name ?? "Aircraft",
          seats: Number(j.seats ?? j.pax ?? 0),
          rangeNm: Number(j.rangeNm ?? j.range_nm ?? 0),
          speedKts: Number(j.speedKts ?? j.speed_kts ?? 0),
          amenities: Array.isArray(j.amenities)
            ? j.amenities
            : Array.isArray(j.tags)
            ? j.tags
            : typeof j.amenities === "string"
            ? j.amenities.split(",").map((s) => s.trim()).filter(Boolean)
            : typeof j.tags === "string"
            ? j.tags.split(",").map((s) => s.trim()).filter(Boolean)
            : [],
          imgUrl: j.imgUrl ?? j.imageUrl ?? j.image_url ?? j.img ?? "",
          alt: j.alt ?? `${j.title ?? j.name ?? "Aircraft"} exterior`,
        }));

        if (!cancelled) setAllJets(normalized.filter((x) => x.id));
      } catch (e) {
        if (!cancelled) setErr(e?.message || "Failed to load fleet");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const tierWeight = (tier) => {
    const weights = {
      "Light Jet": 1,
      "Mid-Size Jet": 2,
      "Super Mid-Size Jet": 2.5,
      "Heavy Jet": 3,
      "Ultra Long Range": 4,
    };
    return weights[tier] ?? 1;
  };

  const normalize = (value, min, max) => (max === min ? 0 : (value - min) / (max - min));

  const minsMaxes = useMemo(() => {
    return allJets.reduce(
      (acc, j) => {
        acc.seats.min = Math.min(acc.seats.min, j.seats);
        acc.seats.max = Math.max(acc.seats.max, j.seats);

        acc.range.min = Math.min(acc.range.min, j.rangeNm);
        acc.range.max = Math.max(acc.range.max, j.rangeNm);

        acc.speed.min = Math.min(acc.speed.min, j.speedKts);
        acc.speed.max = Math.max(acc.speed.max, j.speedKts);

        acc.amenities.min = Math.min(acc.amenities.min, j.amenities.length);
        acc.amenities.max = Math.max(acc.amenities.max, j.amenities.length);

        const tw = tierWeight(j.tier);
        acc.tier.min = Math.min(acc.tier.min, tw);
        acc.tier.max = Math.max(acc.tier.max, tw);

        return acc;
      },
      {
        seats: { min: Infinity, max: -Infinity },
        range: { min: Infinity, max: -Infinity },
        speed: { min: Infinity, max: -Infinity },
        amenities: { min: Infinity, max: -Infinity },
        tier: { min: Infinity, max: -Infinity },
      }
    );
  }, [allJets]);

  const premiumScore = (j) => {
    const seatsScore = normalize(j.seats, minsMaxes.seats.min, minsMaxes.seats.max);
    const rangeScore = normalize(j.rangeNm, minsMaxes.range.min, minsMaxes.range.max);
    const speedScore = normalize(j.speedKts, minsMaxes.speed.min, minsMaxes.speed.max);
    const amenitiesScore = normalize(j.amenities.length, minsMaxes.amenities.min, minsMaxes.amenities.max);
    const tierScore = normalize(tierWeight(j.tier), minsMaxes.tier.min, minsMaxes.tier.max);

    return 0.25 * rangeScore + 0.20 * speedScore + 0.15 * seatsScore + 0.20 * amenitiesScore + 0.20 * tierScore;
  };

  const jets = useMemo(() => {
    if (!allJets.length) return [];

    return [...allJets]
      .map((j) => ({
        ...j,
        score: premiumScore(j),
        pill: j.tier,
        price: `$${Number(j.pricePerHour || 0).toLocaleString()}`,
        unit: "/ hr",
        specs: [`👤 ${j.seats || "—"}`, `📍 ${(j.rangeNm || 0).toLocaleString()} nm`, `⚡ ${j.speedKts || "—"} kts`],
        tags: j.amenities,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((j, idx) => ({ ...j, featured: idx === 0 }));
  }, [allJets, minsMaxes]);

  return (
    <section id="fleet" className="fleet">
      <div className="container">
        <header className="section__header">
          <h2>Our Premium Fleet</h2>
          <p>
            We automatically highlight our top aircraft based on capability, amenities, and premium tier—so the best
            options are always front and center.
          </p>
        </header>

        {loading && <div className="fleet__state">Loading premium aircraft…</div>}
        {!loading && err && <div className="fleet__state">Error: {err}</div>}
        {!loading && !err && jets.length === 0 && <div className="fleet__state">No aircraft available.</div>}

        <div className="cards">
          {jets.map((j) => (
            <article key={j.id} className={`card ${j.featured ? "card--featured" : ""}`}>
              <div className="card__media">
                <img
                  src={j.imgUrl}
                  alt={j.alt}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>

              <div className="card__body">
                <div className="card__toprow">
                  <span className="card__pill">{j.pill}</span>
                  <div className="card__price">
                    {j.price} <span>{j.unit}</span>
                  </div>
                </div>

                <h3 className="card__title">{j.title}</h3>

                <ul className="card__specs">
                  {j.specs.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>

                <div className="card__tags">
                  {j.tags.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>

                <div className="card__actions">
                  {/* ✅ goes to the booking page with this aircraft selected */}
                  <Link className="btn btn--ghost" to={`/book?aircraftId=${encodeURIComponent(j.id)}`}>
                    Details
                  </Link>

                  <Link className="btn btn--gold" to={`/book?aircraftId=${encodeURIComponent(j.id)}`}>
                    Book Now
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}