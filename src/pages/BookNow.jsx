import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import CabinSeatMap from "./CabinSeatMap";
import "./book-now.css";

const TIERS = {
  "Light Jet": 1,
  "Mid-Size Jet": 2,
  "Super Mid-Size Jet": 3,
  "Heavy Jet": 4,
  "Ultra Long Range": 5,
};

const PACKAGES = [
  {
    id: "business",
    name: "Business",
    desc: "Executive setup with a quiet cabin and productivity add-ons.",
    included: ["Quiet cabin request", "Charging & adapters kit"],
  },
  {
    id: "party",
    name: "Party",
    desc: "Celebration-ready cabin vibe with lighting + entertainment add-ons.",
    included: ["Mood lighting theme", "Curated playlist request"],
  },
  {
    id: "vip",
    name: "VIP",
    desc: "Luxury service upgrades with premium catering and concierge touches.",
    included: ["Premium service", "White-glove coordination"],
  },
];

const ADDONS = [
  {
    id: "desk_setup",
    name: "Desk / Office Setup",
    desc: "Conference-style table request (where supported).",
    priceType: "flat",
    price: 350,
    allowedTierMin: 2,
    leadTimeHours: 6,
  },
  {
    id: "quiet_cabin",
    name: "Quiet Cabin Request",
    desc: "Low-light / minimal interruptions preference.",
    priceType: "flat",
    price: 0,
    allowedTierMin: 1,
    leadTimeHours: 0,
  },
  {
    id: "mood_lighting",
    name: "Mood Lighting Theme",
    desc: "Warm / Cool / Party / Calm presets (no hardware changes).",
    priceType: "flat",
    price: 150,
    allowedTierMin: 1,
    leadTimeHours: 2,
  },
  {
    id: "decor_kit",
    name: "Decor Kit (Removable)",
    desc: "Non-adhesive decor (no confetti / no permanent materials).",
    priceType: "flat",
    price: 275,
    allowedTierMin: 1,
    leadTimeHours: 24,
    requiresApproval: true,
  },
  {
    id: "premium_catering",
    name: "Premium Catering",
    desc: "Dietary options available (lead time required).",
    priceType: "perPerson",
    price: 85,
    allowedTierMin: 1,
    leadTimeHours: 24,
  },
  {
    id: "beverage_bundle",
    name: "Beverage Bundle",
    desc: "Premium non-alcoholic beverages and refreshments.",
    priceType: "flat",
    price: 120,
    allowedTierMin: 1,
    leadTimeHours: 6,
  },
  {
    id: "chauffeur",
    name: "Chauffeur Pickup",
    desc: "Black car pickup/dropoff coordination.",
    priceType: "flat",
    price: 240,
    allowedTierMin: 1,
    leadTimeHours: 6,
  },
  {
    id: "security",
    name: "Security Coordination",
    desc: "Subject to availability and airport policy.",
    priceType: "flat",
    price: 600,
    allowedTierMin: 3,
    leadTimeHours: 24,
    requiresApproval: true,
  },
];

const LIGHT_THEMES = [
  { id: "warm", label: "Warm", a: "#FFD86F", b: "rgba(255,216,111,.18)" },
  { id: "cool", label: "Cool", a: "#8bd3ff", b: "rgba(139,211,255,.18)" },
  { id: "party", label: "Party", a: "#ff7ad9", b: "rgba(255,122,217,.18)" },
  { id: "calm", label: "Calm", a: "#9dffcb", b: "rgba(157,255,203,.18)" },
];

const tierValue = (tier) => TIERS[tier] ?? 1;
const estimateHours = (distanceNm) => Math.max(1.0, Math.round(distanceNm * 0.0018 * 10) / 10);
const fmtMoney = (n) => n.toLocaleString(undefined, { style: "currency", currency: "USD" });

export default function BookNow() {
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const aircraftId = sp.get("aircraftId");

  const [authLoading, setAuthLoading] = useState(true);
  const [me, setMe] = useState(null);

  const [loading, setLoading] = useState(true);
  const [aircraft, setAircraft] = useState(null);

  const [step, setStep] = useState(1);

  // flight details
  const [tripType, setTripType] = useState("oneway"); // oneway | round
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [pax, setPax] = useState(4);

  // customization
  const [packageId, setPackageId] = useState("business");
  const [lightTheme, setLightTheme] = useState("warm");
  const [selectedAddons, setSelectedAddons] = useState(() => new Set(["quiet_cabin"]));
  const [notes, setNotes] = useState("");

  const [status, setStatus] = useState({ state: "idle", msg: "" });

  // AUTH GUARD (expects /api/auth/me returning 401 if not logged in)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setAuthLoading(true);
        const res = await fetch("/api/auth/me", { credentials: "include" });
        if (res.status === 401) {
          navigate(`/login?next=/book${aircraftId ? `?aircraftId=${encodeURIComponent(aircraftId)}` : ""}`);
          return;
        }
        if (!res.ok) throw new Error(`Auth failed (${res.status})`);
        const data = await res.json();
        if (!cancelled) setMe(data.user ?? data);
      } catch (e) {
        if (!cancelled) setStatus({ state: "error", msg: e?.message || "Login check failed." });
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate, aircraftId]);

  // LOAD SELECTED AIRCRAFT
  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);

        if (!aircraftId) {
          const r = await fetch("/api/aircraft", { credentials: "include" });
          if (!r.ok) throw new Error(`Failed to load fleet (${r.status})`);
          const data = await r.json();
          const list = Array.isArray(data) ? data : data.items ?? [];
          if (!list[0]) throw new Error("No aircraft available.");
          if (!cancelled) setAircraft(list[0]);
          return;
        }

        const res = await fetch(`/api/aircraft/${aircraftId}`, { credentials: "include" });
        if (!res.ok) throw new Error(`Failed to load aircraft (${res.status})`);
        const data = await res.json();
        if (!cancelled) setAircraft(data.aircraft ?? data);
      } catch (e) {
        if (!cancelled) setStatus({ state: "error", msg: e?.message || "Failed to load aircraft." });
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authLoading, aircraftId]);

  const tier = useMemo(
    () => aircraft?.tier ?? aircraft?.class ?? aircraft?.category ?? "Mid-Size Jet",
    [aircraft]
  );

  const availableAddons = useMemo(() => {
    const t = tierValue(tier);
    return ADDONS.filter((a) => t >= (a.allowedTierMin ?? 1));
  }, [tier]);

  const selectedAddonObjects = useMemo(() => {
    const map = new Map(availableAddons.map((a) => [a.id, a]));
    return Array.from(selectedAddons)
      .map((id) => map.get(id))
      .filter(Boolean);
  }, [selectedAddons, availableAddons]);

  const canGoStep2 = useMemo(() => {
    return from.trim() && to.trim() && date && time && pax >= 1;
  }, [from, to, date, time, pax]);

  // Placeholder distance until you wire real quote
  const distanceNm = useMemo(() => {
    if (!from || !to) return 0;
    if (from.trim().toLowerCase() === to.trim().toLowerCase()) return 300;
    return 1200;
  }, [from, to]);

  const hours = useMemo(() => estimateHours(distanceNm), [distanceNm]);

  const baseRate = useMemo(() => {
    const p = aircraft?.pricePerHour ?? aircraft?.price ?? 0;
    return Number(p) || 0;
  }, [aircraft]);

  const baseTotal = useMemo(() => {
    const oneLeg = baseRate * hours;
    const mult = tripType === "round" ? 2 : 1;
    return oneLeg * mult;
  }, [baseRate, hours, tripType]);

  const addonTotal = useMemo(() => {
    return selectedAddonObjects.reduce((sum, a) => {
      if (a.priceType === "perPerson") return sum + a.price * pax;
      if (a.priceType === "perHour") return sum + a.price * hours;
      return sum + a.price;
    }, 0);
  }, [selectedAddonObjects, pax, hours]);

  const estimatedTotal = useMemo(() => baseTotal + addonTotal, [baseTotal, addonTotal]);

  function toggleAddon(id) {
    setSelectedAddons((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function submitBooking() {
    setStatus({ state: "loading", msg: "Submitting…" });

    try {
      const payload = {
        aircraftId: aircraft?.id ?? aircraftId,
        userId: me?.id,
        trip: { type: tripType, from, to, date, time, pax },
        customization: {
          packageId,
          lightTheme,
          addons: Array.from(selectedAddons),
          notes,
        },
        estimate: { distanceNm, hours, baseTotal, addonTotal, estimatedTotal },
      };

      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error(`Booking failed (${res.status})`);
      await res.json();

      setStatus({ state: "success", msg: "Request sent! We’ll confirm within 2 hours." });
    } catch (e) {
      setStatus({ state: "error", msg: e?.message || "Failed to submit booking." });
    }
  }

  const theme = LIGHT_THEMES.find((t) => t.id === lightTheme) ?? LIGHT_THEMES[0];

  if (authLoading || loading) {
    return (
      <main className="book">
        <section className="book__hero">
          <div className="container">
            <h1 className="book__title">Book Your Flight</h1>
            <p className="book__lead">Loading…</p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="book">
      <section className="book__hero">
        <div className="container">
          <h1 className="book__title">Design your perfect journey</h1>
          <p className="book__lead">Choose your jet, customize the cabin experience, then request your quote.</p>
        </div>
      </section>

      <section className="book__wrap">
        <div className="container">
          {/* Stepper */}
          <div className="stepper">
            <button
              className={`step ${step === 1 ? "is-active" : step > 1 ? "is-done" : ""}`}
              onClick={() => setStep(1)}
              type="button"
            >
              <span className="step__num">1</span> Flight Details
            </button>

            <span className="stepper__chev">›</span>

            <button
              className={`step ${step === 2 ? "is-active" : step > 2 ? "is-done" : ""}`}
              onClick={() => canGoStep2 && setStep(2)}
              disabled={!canGoStep2}
              type="button"
            >
              <span className="step__num">2</span> Customize Jet
            </button>

            <span className="stepper__chev">›</span>

            <button
              className={`step ${step === 3 ? "is-active" : ""}`}
              onClick={() => canGoStep2 && setStep(3)}
              disabled={!canGoStep2}
              type="button"
            >
              <span className="step__num">3</span> Review &amp; Book
            </button>
          </div>

          <div className="book__grid">
            {/* Main */}
            <section className="cardx cardx--main">
              {/* STEP 1 */}
              {step === 1 && (
                <div className="panel">
                  <h2 className="panel__title">Where are you flying?</h2>

                  <div className="seg">
                    <button
                      className={`seg__btn ${tripType === "oneway" ? "is-on" : ""}`}
                      onClick={() => setTripType("oneway")}
                      type="button"
                    >
                      One Way
                    </button>
                    <button
                      className={`seg__btn ${tripType === "round" ? "is-on" : ""}`}
                      onClick={() => setTripType("round")}
                      type="button"
                    >
                      Round Trip
                    </button>
                  </div>

                  <div className="formgrid">
                    <div className="fg">
                      <label>Departure</label>
                      <input
                        value={from}
                        onChange={(e) => setFrom(e.target.value)}
                        placeholder="City or airport (IATA/ICAO)"
                      />
                    </div>

                    <div className="fg">
                      <label>Destination</label>
                      <input
                        value={to}
                        onChange={(e) => setTo(e.target.value)}
                        placeholder="City or airport (IATA/ICAO)"
                      />
                    </div>

                    <div className="fg">
                      <label>Departure Date</label>
                      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                    </div>

                    <div className="fg">
                      <label>Departure Time</label>
                      <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
                    </div>

                    <div className="fg fg--full">
                      <label>Passengers</label>
                      <select value={pax} onChange={(e) => setPax(Number(e.target.value))}>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18].map((n) => (
                          <option key={n} value={n}>
                            {n} Passengers
                          </option>
                        ))}
                      </select>

                      {aircraft?.pax && pax > aircraft.pax && (
                        <div className="hint hint--warn">
                          Selected aircraft seats up to {aircraft.pax}. Choose fewer passengers or select a larger jet.
                        </div>
                      )}
                    </div>
                  </div>

                  <button className="cta" disabled={!canGoStep2} onClick={() => setStep(2)} type="button">
                    Continue to Jet Customization <span className="cta__chev">›</span>
                  </button>
                </div>
              )}

              {/* STEP 2 */}
              {step === 2 && (
                <div className="panel">
                  <div className="panel__top">
                    <div>
                      <h2 className="panel__title">Customize your cabin experience</h2>
                      <p className="panel__sub">
                        Aircraft model/exterior stays fixed. Only the onboard experience is tailored.
                      </p>
                    </div>
                    <button className="linkbtn" onClick={() => setStep(1)} type="button">
                      Edit flight details
                    </button>
                  </div>

                  <div className="customGrid">
                    {/* Left: Options */}
                    <div className="customCol">
                      <div className="block">
                        <div className="block__head">
                          <h3>Interior Mode</h3>
                          <p>Choose a vibe (packages pre-select preferences).</p>
                        </div>

                        <div className="pkgRow">
                          {PACKAGES.map((p) => (
                            <button
                              key={p.id}
                              className={`pkg ${packageId === p.id ? "is-on" : ""}`}
                              onClick={() => setPackageId(p.id)}
                              type="button"
                            >
                              <div className="pkg__name">{p.name}</div>
                              <div className="pkg__desc">{p.desc}</div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="block">
                        <div className="block__head">
                          <h3>Cabin Lighting</h3>
                          <p>Theme presets (no hardware swaps).</p>
                        </div>

                        <div className="chips">
                          {LIGHT_THEMES.map((t) => (
                            <button
                              key={t.id}
                              className={`chip ${lightTheme === t.id ? "is-on" : ""}`}
                              onClick={() => setLightTheme(t.id)}
                              type="button"
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="block">
                        <div className="block__head">
                          <h3>Add-ons</h3>
                          <p>Only options valid for this aircraft tier are shown.</p>
                        </div>

                        <div className="addonGrid">
                          {availableAddons.map((a) => {
                            const on = selectedAddons.has(a.id);
                            return (
                              <button
                                key={a.id}
                                className={`addon ${on ? "is-on" : ""}`}
                                onClick={() => toggleAddon(a.id)}
                                type="button"
                              >
                                <div className="addon__top">
                                  <span className="addon__name">{a.name}</span>
                                  <span className="addon__price">
                                    {a.priceType === "perPerson"
                                      ? `${fmtMoney(a.price)}/person`
                                      : a.priceType === "perHour"
                                      ? `${fmtMoney(a.price)}/hr`
                                      : a.price === 0
                                      ? "Included"
                                      : fmtMoney(a.price)}
                                  </span>
                                </div>
                                <div className="addon__desc">{a.desc}</div>
                                <div className="addon__meta">
                                  <span>Lead time: {a.leadTimeHours}h</span>
                                  {a.requiresApproval ? <span>Approval</span> : <span>Instant</span>}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="block">
                        <div className="block__head">
                          <h3>Notes</h3>
                          <p>Dietary needs, celebration details, accessibility, etc.</p>
                        </div>

                        <textarea
                          className="notes"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Example: calm lighting, vegan catering, birthday decor (no confetti)."
                          rows={4}
                        />
                      </div>
                    </div>

                    {/* Right: 2D Cabin Map */}
                    <div className="previewCol">
                      <CabinSeatMap
                        tier={tier}
                        pax={pax}
                        packageId={packageId}
                        selectedAddons={selectedAddons}
                        lightTheme={lightTheme}
                      />

                      <div className="configCard">
                        <h4>Your Configuration</h4>

                        <div className="configRow">
                          <span>Interior Mode</span>
                          <span className="configVal">{PACKAGES.find((p) => p.id === packageId)?.name}</span>
                        </div>

                        <div className="configRow">
                          <span>Cabin Lighting</span>
                          <span className="configVal">{theme.label}</span>
                        </div>

                        <div className="configRow">
                          <span>Add-ons</span>
                          <span className="configVal">{selectedAddonObjects.length} selected</span>
                        </div>

                        <button className="cta" onClick={() => setStep(3)} type="button">
                          Review Booking <span className="cta__chev">›</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3 */}
              {step === 3 && (
                <div className="panel">
                  <div className="panel__top">
                    <div>
                      <h2 className="panel__title">Review &amp; Book</h2>
                      <p className="panel__sub">Indicative quote—final price confirmed within 2 hours.</p>
                    </div>
                    <button className="linkbtn" onClick={() => setStep(1)} type="button">
                      Edit
                    </button>
                  </div>

                  <div className="reviewCard">
                    <div className="reviewBlock">
                      <div className="reviewHead">
                        <h3>Flight Details</h3>
                        <button className="linkbtn" onClick={() => setStep(1)} type="button">
                          Edit
                        </button>
                      </div>

                      <div className="reviewGrid">
                        <div className="rv">
                          <div className="rv__k">From</div>
                          <div className="rv__v">{from || "—"}</div>
                        </div>
                        <div className="rv">
                          <div className="rv__k">To</div>
                          <div className="rv__v">{to || "—"}</div>
                        </div>
                        <div className="rv">
                          <div className="rv__k">Departure</div>
                          <div className="rv__v">{date ? `${date} @ ${time}` : "—"}</div>
                        </div>
                        <div className="rv">
                          <div className="rv__k">Trip Type</div>
                          <div className="rv__v">{tripType === "round" ? "Round Trip" : "One Way"}</div>
                        </div>
                        <div className="rv">
                          <div className="rv__k">Passengers</div>
                          <div className="rv__v">{pax}</div>
                        </div>
                      </div>
                    </div>

                    <div className="reviewBlock">
                      <div className="reviewHead">
                        <h3>Jet Configuration</h3>
                        <button className="linkbtn" onClick={() => setStep(2)} type="button">
                          Edit
                        </button>
                      </div>

                      <div className="jetRow">
                        <div className="jetThumb">
                          {(aircraft?.imgUrl || aircraft?.image || aircraft?.img) && (
                            <img src={aircraft.imgUrl ?? aircraft.image ?? aircraft.img} alt="" />
                          )}
                          <div className="jetThumb__bar" />
                        </div>

                        <div className="jetMeta">
                          <div className="jetMeta__title">{aircraft?.title ?? "Selected Aircraft"}</div>
                          <div className="jetMeta__sub">{PACKAGES.find((p) => p.id === packageId)?.name} Interior</div>

                          <div className="pillRow">
                            {selectedAddonObjects.slice(0, 4).map((a) => (
                              <span className="pill" key={a.id}>
                                {a.name}
                              </span>
                            ))}
                            {selectedAddonObjects.length > 4 ? (
                              <span className="pill">+{selectedAddonObjects.length - 4} more</span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="priceCard">
                      <div className="priceCard__left">
                        <div className="priceK">ESTIMATED PRICE</div>
                        <div className="priceV">{fmtMoney(estimatedTotal)}</div>
                        <div className="priceS">Indicative quote • Final price confirmed within 2 hours</div>
                      </div>

                      <div className="priceCard__right">
                        <div className="line">
                          <span>Base ({hours} hrs × {fmtMoney(baseRate)}/hr)</span>
                          <span>{fmtMoney(baseTotal)}</span>
                        </div>
                        <div className="line">
                          <span>Add-ons</span>
                          <span>{fmtMoney(addonTotal)}</span>
                        </div>
                        <div className="line line--total">
                          <span>Total</span>
                          <span>{fmtMoney(estimatedTotal)}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      className="cta cta--big"
                      onClick={submitBooking}
                      disabled={status.state === "loading"}
                      type="button"
                    >
                      Confirm &amp; Request Quote <span className="cta__chev">›</span>
                    </button>

                    {status.state !== "idle" && (
                      <div
                        className={`note ${
                          status.state === "error" ? "note--err" : status.state === "success" ? "note--ok" : ""
                        }`}
                      >
                        {status.msg}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Side Summary */}
            <aside className="cardx cardx--side">
              <div className="sideHead">
                <div className="sideTitle">Selected Jet</div>
                <a className="sideLink" href="/fleet">
                  Change
                </a>
              </div>

              <div className="sideJet">
                <div className="sideJet__name">{aircraft?.title ?? "—"}</div>
                <div className="sideJet__meta">
                  <span className="badge">{tier}</span>
                  <span>👤 {aircraft?.pax ?? "—"}</span>
                  <span>📍 {aircraft?.rangeNm ? `${Number(aircraft.rangeNm).toLocaleString()} nm` : "—"}</span>
                  <span>⚡ {aircraft?.speedKts ? `${aircraft.speedKts} kts` : "—"}</span>
                </div>
              </div>

              <div className="sideBox">
                <div className="sideRow">
                  <span>Route</span>
                  <span className="sideVal">{from && to ? `${from} → ${to}` : "—"}</span>
                </div>
                <div className="sideRow">
                  <span>Passengers</span>
                  <span className="sideVal">{pax}</span>
                </div>
                <div className="sideRow">
                  <span>Trip</span>
                  <span className="sideVal">{tripType === "round" ? "Round" : "One Way"}</span>
                </div>
                <div className="sideRow">
                  <span>Add-ons</span>
                  <span className="sideVal">{selectedAddonObjects.length}</span>
                </div>

                <div className="sideTotal">
                  <div className="sideTotal__k">Estimated</div>
                  <div className="sideTotal__v">{fmtMoney(estimatedTotal)}</div>
                </div>

                <div className="sideHint">
                  Customization applies to cabin experience only (lighting, seating mode, catering, decor). Aircraft model/exterior stay fixed.
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}