import type { Shape } from "../data/species";

/** Einfache Pilz-Silhouetten je Wuchsform. Keine Fotos: Die App bestimmt keine Pilze. */
export function Glyph({ shape, size = 40, cap = "#8a5a2b", stem = "#ece6d6" }: { shape: Shape; size?: number; cap?: string; stem?: string }) {
  const shade = "rgb(0 0 0 / 0.18)";
  let body;
  switch (shape) {
    case "roehrling":
      body = (
        <>
          <path d="M19 26c-1 6-2 11 0 15 2 2 8 2 10 0 2-4 1-9 0-15z" fill={stem} />
          <path d="M6 25c0-9 8-15 18-15s18 6 18 15c0 2-2 3-4 3H10c-2 0-4-1-4-3z" fill={cap} />
          <path d="M8 26h32c0 1.2-1 2-2.5 2h-27C9 28 8 27.2 8 26z" fill={shade} />
        </>
      );
      break;
    case "trichter":
      body = (
        <>
          <path d="M8 13c5 3 27 3 32 0-2 8-9 13-12 15l-1 13h-6l-1-13c-3-2-10-7-12-15z" fill={cap} />
          <path d="M8 13c5 3 27 3 32 0" stroke={shade} strokeWidth="2" fill="none" />
          <path d="M14 18c3 4 6 7 8 9M34 18c-3 4-6 7-8 9M24 17v10" stroke={shade} strokeWidth="1.4" fill="none" />
        </>
      );
      break;
    case "schirm":
      body = (
        <>
          <rect x="22" y="19" width="4" height="23" rx="2" fill={stem} />
          <path d="M20 26h8v3h-8z" fill={stem} opacity="0.8" />
          <path d="M3 21c3-8 11-13 21-13s18 5 21 13c-6 1-36 1-42 0z" fill={cap} />
          <circle cx="24" cy="9" r="2.5" fill={cap} />
          <path d="M3 21c6 1 36 1 42 0" stroke={shade} strokeWidth="2" />
        </>
      );
      break;
    case "konsole":
      body = (
        <>
          <rect x="34" y="4" width="8" height="40" rx="2" fill="#8d7a63" />
          <path d="M34 12c-10 0-24 2-26 7 4 2 18 2 26-1z" fill={cap} />
          <path d="M34 24c-8 0-20 2-22 6 4 2 15 2 22-1z" fill={cap} />
          <path d="M34 35c-6 0-14 1-16 4 3 2 11 1 16-1z" fill={cap} />
        </>
      );
      break;
    case "kugel":
      body = (
        <>
          <ellipse cx="24" cy="27" rx="17" ry="15" fill={cap} />
          <ellipse cx="18" cy="21" rx="6" ry="4" fill="#fff" opacity="0.25" />
          <path d="M8 34c5 6 27 6 32 0" stroke={shade} strokeWidth="2" fill="none" />
        </>
      );
      break;
    case "koralle":
      body = (
        <>
          <path d="M24 42c-9 0-16-5-16-12 0-4 3-5 5-3-1-5 3-8 6-5 0-5 5-7 7-3 2-4 8-2 7 3 3-3 7 0 6 5 2-2 5-1 5 3 0 7-7 12-16 12z" fill={cap} />
          <path d="M14 33c3-2 6-2 8 0M24 30c3-2 6-2 9 1M18 26c2-2 5-2 7 0" stroke={shade} strokeWidth="1.6" fill="none" />
        </>
      );
      break;
    case "morchel":
      body = (
        <>
          <path d="M20 30c-1 5-1 9 0 12h8c1-3 1-7 0-12z" fill={stem} />
          <path d="M24 5c8 0 11 10 10 18-1 5-4 8-10 8s-9-3-10-8c-1-8 2-18 10-18z" fill={cap} />
          <path d="M17 13l6 3 6-4M15 20l7 3 8-3M17 26l6-2 7 2M24 7v24" stroke={shade} strokeWidth="1.6" fill="none" />
        </>
      );
      break;
    case "ohr":
      body = (
        <>
          <rect x="4" y="34" width="40" height="7" rx="3" fill="#8d7a63" />
          <path d="M10 33c-3-9 2-20 12-20 9 0 14 8 11 15-2 4-6 2-8 5-3 4-12 6-15 0z" fill={cap} />
          <path d="M16 28c2-6 7-8 11-6" stroke={shade} strokeWidth="1.8" fill="none" />
        </>
      );
      break;
    default:
      body = (
        <>
          <path d="M20 25c-1 6-1 12 0 17h8c1-5 1-11 0-17z" fill={stem} />
          <path d="M5 26c1-9 9-16 19-16s18 7 19 16z" fill={cap} />
          <path d="M8 26h32M12 26l2 3M18 26l1 3M24 26v3M30 26l-1 3M36 26l-2 3" stroke={shade} strokeWidth="1.5" />
        </>
      );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      {body}
    </svg>
  );
}

export const CAP_COLOR: Record<string, string> = {
  steinpilz: "#8a5a2b", pfifferling: "#e8a317", marone: "#6b4226", parasol: "#a88b6a", "krause-glucke": "#d9c08c",
  hallimasch: "#b08a3e", schopftintling: "#efeadf", austernseitling: "#8d8c86", samtfussruebling: "#c47a2c", morchel: "#a7865c",
  herbsttrompete: "#3b3733", trompetenpfifferling: "#9a7b4f", semmelstoppelpilz: "#e3c7a0", "violetter-roetelritterling": "#8a6aa8",
  schwefelporling: "#f2b51b", riesenbovist: "#f3efe6", judasohr: "#7a4a3a", wiesenchampignon: "#f1ece2", butterpilz: "#8a5a2b",
  birkenpilz: "#9a7a5a", edelreizker: "#e07b39", frauentaeubling: "#7b6a8f",
};

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M20 25c-1 6-1 12 0 16h8c1-4 1-10 0-16z" fill="#ece6d6" />
      <path d="M5 26c1-9 9-16 19-16s18 7 19 16z" fill="#e8a317" />
      <circle cx="16" cy="19" r="2.2" fill="#fff6dc" />
      <circle cx="27" cy="15" r="1.8" fill="#fff6dc" />
      <circle cx="33" cy="21" r="1.6" fill="#fff6dc" />
    </svg>
  );
}

const ICONS: Record<string, string> = {
  heute: "M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  arten: "M4 6h16M4 12h16M4 18h10",
  karte: "M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  wissen: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM4 19a2 2 0 0 1 2-2h13",
  pin: "M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  locate: "M12 2v3M12 19v3M2 12h3M19 12h3M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z",
  back: "M15 5l-7 7 7 7",
  x: "M6 6l12 12M18 6L6 18",
  alert: "M12 3l10 18H2L12 3zM12 10v5M12 18v.5",
  phone: "M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z",
  ext: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
};

export function Icon({ name, size = 22 }: { name: keyof typeof ICONS | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}
