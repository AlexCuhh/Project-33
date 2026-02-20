import { useMemo } from "react";
import "./cabin-seat-map.css";

const normalizeTier = (tier) => (tier || "").toLowerCase();
const isTierLight = (tier) => normalizeTier(tier).includes("light");
const isTierHeavy = (tier) => normalizeTier(tier).includes("heavy") || normalizeTier(tier).includes("ultra");

const THEMES = {
  warm: { a: "#FFD86F", b: "rgba(255,216,111,.18)" },
  cool: { a: "#8bd3ff", b: "rgba(139,211,255,.18)" },
  party: { a: "#ff7ad9", b: "rgba(255,122,217,.18)" },
  calm: { a: "#9dffcb", b: "rgba(157,255,203,.18)" },
};

export default function CabinSeatMap({
  tier = "Mid-Size Jet",
  pax = 8,
  packageId = "business",
  selectedAddons = [],
  lightTheme = "warm",
}) {
  const addons = useMemo(() => (selectedAddons instanceof Set ? selectedAddons : new Set(selectedAddons)), [selectedAddons]);

  const layout = useMemo(() => {
    const light = isTierLight(tier);
    const heavy = isTierHeavy(tier);
    const seats = Math.min(Math.max(Number(pax) || 8, 4), 18);

    return {
      light,
      heavy,
      seats,
      length: heavy ? 620 : light ? 460 : 540,
      rows: heavy ? 6 : light ? 4 : 5,
    };
  }, [tier, pax]);

  const active = useMemo(() => {
    const on = (id) => addons.has(id);

    return {
      work: on("desk_setup") || packageId === "business",
      bar: on("beverage_bundle") || on("full_bar") || packageId === "party",
      lounge: packageId === "party" || packageId === "vip",
      vip: packageId === "vip",
      quiet: on("quiet_cabin"),
      decor: on("decor_kit"),
      catering: on("premium_catering"),
    };
  }, [addons, packageId]);

  const theme = THEMES[lightTheme] ?? THEMES.warm;

  const seats = useMemo(() => {
    const out = [];
    const rows = layout.rows;
    const perRow = Math.ceil(layout.seats / rows);

    let placed = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < perRow; c++) {
        if (placed >= layout.seats) break;
        placed++;

        const x = 150 + r * 75;
        const y = 130 + (c % 2 === 0 ? 0 : 28) + (c > 1 ? 40 : 0);

        out.push({ id: `s-${placed}`, x, y });
      }
    }
    return out;
  }, [layout.rows, layout.seats]);

  const activeText = [
    active.work && "Work setup",
    active.bar && "Bar / refreshments",
    active.lounge && "Lounge mode",
    active.decor && "Decor",
    active.catering && "Catering",
    active.quiet && "Quiet cabin",
  ]
    .filter(Boolean)
    .join(" • ") || "None yet";

  return (
    <div className="cabinMap" style={{ "--accent": theme.a, "--accentSoft": theme.b }}>
      <div className="cabinMap__top">
        <div className="cabinMap__title">Cabin Layout</div>
        <div className="cabinMap__meta">
          <span className="cabinMap__badge">{tier}</span>
          <span className="cabinMap__badge">👤 {pax}</span>
        </div>
      </div>

      <svg className="cabinMap__svg" viewBox="0 0 760 320" role="img" aria-label="2D cabin seat map">
        <defs>
          <linearGradient id="fuseGrad" x1="0" x2="1">
            <stop offset="0%" stopColor="rgba(255,255,255,.08)" />
            <stop offset="100%" stopColor="rgba(255,255,255,.03)" />
          </linearGradient>

          <filter id="softGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="7" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Fuselage */}
        <rect
          x="70"
          y="60"
          rx="90"
          ry="90"
          width={layout.length}
          height="200"
          fill="url(#fuseGrad)"
          stroke="rgba(255,255,255,.14)"
        />

        {/* Nose */}
        <path
          d={`M ${70} 160 C ${70} 105, ${85} 75, ${125} 60 L ${145} 60 L ${145} 260 L ${125} 260 C ${85} 245, ${70} 215, ${70} 160`}
          fill="rgba(255,255,255,.04)"
          stroke="rgba(255,255,255,.12)"
        />

        {/* Tail */}
        <path
          d={`M ${70 + layout.length} 60 L ${70 + layout.length + 40} 90 L ${70 + layout.length + 40} 230 L ${70 + layout.length} 260 Z`}
          fill="rgba(255,255,255,.04)"
          stroke="rgba(255,255,255,.12)"
        />

        {/* Lounge zone */}
        <g className={`zone ${active.lounge ? "isActive" : ""}`}>
          <rect
            x="160"
            y="92"
            rx="18"
            width={layout.light ? 110 : 140}
            height="156"
            fill="rgba(255,255,255,.04)"
            stroke="rgba(255,255,255,.10)"
          />
          <text x="175" y="115" className="zone__label">Lounge</text>
        </g>

        {/* Work zone */}
        <g className={`zone ${active.work ? "isActive" : ""}`}>
          <rect
            x={layout.light ? 280 : 320}
            y="92"
            rx="18"
            width={layout.heavy ? 170 : 150}
            height="156"
            fill="rgba(255,255,255,.04)"
            stroke="rgba(255,255,255,.10)"
          />
          <text x={layout.light ? 295 : 335} y="115" className="zone__label">Work Table</text>
          <rect
            x={layout.light ? 310 : 350}
            y="150"
            width={layout.heavy ? 110 : 100}
            height="34"
            rx="10"
            className="zone__icon"
          />
        </g>

        {/* Bar zone */}
        <g className={`zone ${active.bar ? "isActive" : ""}`}>
          <rect
            x={layout.heavy ? 510 : 480}
            y="92"
            rx="18"
            width={layout.light ? 120 : 140}
            height="156"
            fill="rgba(255,255,255,.04)"
            stroke="rgba(255,255,255,.10)"
          />
          <text x={layout.heavy ? 525 : 495} y="115" className="zone__label">Bar Cart</text>
          <circle cx={layout.heavy ? 560 : 530} cy="160" r="6" className="zone__icon" />
          <circle cx={layout.heavy ? 585 : 555} cy="160" r="6" className="zone__icon" />
          <circle cx={layout.heavy ? 610 : 580} cy="160" r="6" className="zone__icon" />
        </g>

        {/* VIP zone (heavy/ultra only) */}
        {layout.heavy && (
          <g className={`zone ${active.vip ? "isActive" : ""}`}>
            <rect
              x="430"
              y="92"
              rx="18"
              width="70"
              height="156"
              fill="rgba(255,255,255,.03)"
              stroke="rgba(255,255,255,.10)"
            />
            <text x="438" y="115" className="zone__label">VIP</text>
          </g>
        )}

        {/* Seats */}
        <g className="seats">
          {seats.map((s) => (
            <circle key={s.id} cx={s.x} cy={s.y} r="7" className="seatDot" />
          ))}
        </g>

        {/* Legend */}
        <g className="legend">
          <text x="90" y="292" className="legend__k">Active requests:</text>
          <text x="220" y="292" className="legend__v">{activeText}</text>
        </g>

        {/* Glow if anything meaningful active */}
        {(active.work || active.bar || active.lounge || active.vip) && (
          <rect
            x="70"
            y="60"
            rx="90"
            ry="90"
            width={layout.length}
            height="200"
            fill="none"
            stroke="var(--accent)"
            strokeOpacity="0.55"
            strokeWidth="3"
            filter="url(#softGlow)"
          />
        )}
      </svg>

      <div className="cabinMap__hint">
        Zones highlight based on your add-ons. Aircraft model/exterior does not change.
      </div>
    </div>
  );
}