import type { ModelSpecies, TempWindow } from "../model/core";

export type Shape = "roehrling" | "trichter" | "schirm" | "konsole" | "kugel" | "lamelle" | "koralle" | "morchel" | "ohr";
export type Danger = "toedlich" | "giftig" | "ungeniessbar";

export interface Lookalike {
  name: string;
  danger: Danger;
  note: string;
}

export interface Species extends ModelSpecies {
  name: string;
  latin: string;
  shape: Shape;
  habitat: string;
  substrate: string;
  /** Für Einsteiger gut geeignet? */
  beginner: boolean;
  /** kurzer Hinweis zu Zubereitung oder Besonderheiten */
  kitchen: string;
  lookalikes: Lookalike[];
  /** Schutz nach Bundesartenschutzverordnung */
  protection?: string;
  /** GBIF-Taxon-Key, Funde 2010 bis 2025 in Deutschland */
  gbifKey: number;
  gbifCount: number;
}

const PROTECTED_EXCEPTION =
  "Besonders geschützt (Bundesartenschutzverordnung). Erlaubt ist nur eine geringe Menge für den eigenen Bedarf.";

// Temperaturfenster je Artgruppe (7-Tage-Mittel, °C). Startwerte, kalibriert im Backtest gegen GBIF-Funde 2023 bis 2025.
const T_SUMMER: TempWindow = [9, 13, 21, 28];
const T_AUTUMN: TempWindow = [5, 9, 18, 25]; // Steinpilz im Backtest: [6, 10, 18, 25]
const T_LATE: TempWindow = [2, 6, 14, 21];
const T_WINTER: TempWindow = [-4, 0, 9, 15];
const T_SPRING: TempWindow = [4, 8, 15, 22];

export const SPECIES: Species[] = [
  {
    id: "steinpilz", name: "Steinpilz", latin: "Boletus edulis", shape: "roehrling",
    temp: T_AUTUMN, frostTolerant: false, months: [1, 6, 2, 0, 5, 54, 143, 740, 1534, 1851, 364, 19],
    gbifKey: 5954958, gbifCount: 4722,
    habitat: "Fichten- und Buchenwälder, auch unter Kiefern und Eichen. Liebt saure, nicht zu nasse Böden und moosige Stellen.",
    substrate: "Boden, Mykorrhiza mit Nadel- und Laubbäumen",
    beginner: true,
    kitchen: "Roh in kleinen Mengen, gebraten oder getrocknet. Madige Exemplare stehen lassen.",
    lookalikes: [
      { name: "Gallenröhrling", danger: "ungeniessbar", note: "Extrem bitter, verdirbt jedes Gericht. Röhren werden rosa, das Stielnetz ist dunkel." },
    ],
    protection: PROTECTED_EXCEPTION,
  },
  {
    id: "pfifferling", name: "Pfifferling", latin: "Cantharellus cibarius", shape: "trichter",
    temp: T_SUMMER, frostTolerant: false, months: [15, 5, 1, 0, 28, 217, 330, 500, 515, 338, 110, 43],
    gbifKey: 5249504, gbifCount: 2102,
    habitat: "Nadel- und Laubwälder auf sauren, eher nährstoffarmen Böden, oft im Moos und an Wegböschungen.",
    substrate: "Boden, Mykorrhiza mit Fichte, Kiefer, Buche, Eiche",
    beginner: true,
    kitchen: "Gut durchbraten, nicht roh essen.",
    lookalikes: [
      { name: "Falscher Pfifferling", danger: "ungeniessbar", note: "Echte, dünne Lamellen statt Leisten, eher orange. Bekömmlichkeit umstritten." },
      { name: "Ölbaum-Trichterling", danger: "giftig", note: "Wächst büschelig an Holz, kräftig orange. Löst starke Magen-Darm-Beschwerden aus." },
    ],
    protection: PROTECTED_EXCEPTION,
  },
  {
    id: "marone", name: "Maronen-Röhrling", latin: "Imleria badia", shape: "roehrling",
    temp: T_AUTUMN, frostTolerant: false, months: [3, 5, 1, 0, 2, 17, 97, 526, 1141, 2040, 638, 42],
    gbifKey: 7832732, gbifCount: 4512,
    habitat: "Nadelwälder, vor allem Fichte und Kiefer, auch Mischwald. Häufig auf sauren Böden, gern an Baumstümpfen.",
    substrate: "Boden, Mykorrhiza vor allem mit Nadelbäumen",
    beginner: true,
    kitchen: "Gebraten oder getrocknet. Die Röhren verfärben sich bei Druck blau, das ist normal.",
    lookalikes: [
      { name: "Gallenröhrling", danger: "ungeniessbar", note: "Bitter, Röhren rosa, blaut nicht." },
    ],
  },
  {
    id: "parasol", name: "Parasol", latin: "Macrolepiota procera", shape: "schirm",
    temp: T_AUTUMN, frostTolerant: false, months: [3, 6, 5, 3, 18, 110, 222, 677, 1611, 2650, 687, 43],
    gbifKey: 8914748, gbifCount: 6035,
    habitat: "Waldränder, Lichtungen, lichte Wälder und Wiesen am Waldrand.",
    substrate: "Boden, zersetzt Streu",
    beginner: false,
    kitchen: "Nur der Hut wird gegessen, klassisch paniert wie ein Schnitzel.",
    lookalikes: [
      { name: "Kleine Schirmlinge", danger: "toedlich", note: "Einige kleine Schirmlinge enthalten das gleiche Gift wie der Knollenblätterpilz. Nur große, sicher bestimmte Exemplare sammeln." },
      { name: "Pantherpilz", danger: "giftig", note: "Kann jung verwechselt werden. Hat eine Knolle mit Rand und weiße Flocken auf dem Hut." },
    ],
  },
  {
    id: "krause-glucke", name: "Krause Glucke", latin: "Sparassis crispa", shape: "koralle",
    temp: T_AUTUMN, frostTolerant: false, months: [14, 7, 1, 0, 1, 1, 14, 195, 854, 911, 207, 91],
    gbifKey: 2550247, gbifCount: 2296,
    habitat: "Am Fuß von Kiefern und an Kiefernstümpfen. Kommt oft jahrelang an derselben Stelle wieder.",
    substrate: "Wurzeln und Stümpfe von Kiefern",
    beginner: true,
    kitchen: "Gründlich putzen, zwischen den Lappen sitzen Nadeln und Sand.",
    lookalikes: [],
  },
  {
    id: "hallimasch", name: "Hallimasch", latin: "Armillaria mellea", shape: "lamelle",
    temp: T_LATE, frostTolerant: false, months: [3, 0, 0, 0, 0, 2, 1, 2, 46, 485, 142, 6],
    gbifKey: 2536891, gbifCount: 687,
    habitat: "Büschelig an lebendem und totem Laub- und Nadelholz, oft in großen Mengen.",
    substrate: "Holz, auch Wurzeln im Boden",
    beginner: false,
    kitchen: "Roh giftig. Nur jung sammeln, mindestens 15 Minuten durchgaren, Kochwasser wegschütten. Nicht jeder verträgt ihn.",
    lookalikes: [
      { name: "Gifthäubling", danger: "toedlich", note: "Kleiner, braun, ebenfalls büschelig an Holz. Enthält Amatoxine wie der Knollenblätterpilz." },
      { name: "Schwefelköpfe", danger: "giftig", note: "Büschelig an Holz, gelbliche bis grünliche Lamellen, oft bitter." },
    ],
  },
  {
    id: "schopftintling", name: "Schopf-Tintling", latin: "Coprinus comatus", shape: "schirm",
    temp: T_AUTUMN, frostTolerant: false, months: [9, 0, 8, 26, 42, 59, 51, 360, 2184, 6390, 1576, 82],
    gbifKey: 7987658, gbifCount: 10787,
    habitat: "Wiesen, Wegränder, Parks und frisch umgegrabene Böden. Oft nach Regen in Gruppen.",
    substrate: "Nährstoffreicher Boden",
    beginner: true,
    kitchen: "Nur junge, rein weiße Exemplare und am selben Tag zubereiten. Zerfließt schnell zu schwarzer Tinte.",
    lookalikes: [
      { name: "Falten-Tintling", danger: "giftig", note: "Grauer, ohne Schuppen. Giftig in Verbindung mit Alkohol, auch Tage danach." },
    ],
  },
  {
    id: "austernseitling", name: "Austern-Seitling", latin: "Pleurotus ostreatus", shape: "konsole",
    temp: T_WINTER, frostTolerant: true, months: [718, 309, 100, 33, 26, 56, 55, 71, 153, 336, 501, 810],
    gbifKey: 2526530, gbifCount: 3168,
    habitat: "Dachziegelartig an totem Laubholz, vor allem Buche. Kommt oft nach den ersten Frösten.",
    substrate: "Totes Laubholz",
    beginner: true,
    kitchen: "Gebraten. Ältere Exemplare werden zäh.",
    lookalikes: [
      { name: "Gelbstieliger Muschelseitling", danger: "ungeniessbar", note: "Kleiner, zäh, mit gelbem Stielansatz." },
    ],
  },
  {
    id: "samtfussruebling", name: "Samtfußrübling", latin: "Flammulina velutipes", shape: "lamelle",
    temp: T_WINTER, frostTolerant: true, months: [607, 251, 94, 17, 4, 1, 0, 2, 16, 45, 170, 668],
    gbifKey: 3341441, gbifCount: 1875,
    habitat: "Büschelig an totem oder geschwächtem Laubholz, gern an Weiden und Pappeln. Wächst auch nach Frost weiter.",
    substrate: "Laubholz",
    beginner: false,
    kitchen: "Nur die Hüte verwenden, die samtigen Stiele sind zäh.",
    lookalikes: [
      { name: "Gifthäubling", danger: "toedlich", note: "Sehr ähnliche Farbe und Wuchsform an Holz. Gefährlichste Verwechslung im Winter." },
    ],
  },
  {
    id: "morchel", name: "Speise-Morchel", latin: "Morchella spp.", shape: "morchel",
    temp: T_SPRING, frostTolerant: false, months: [2, 4, 64, 874, 418, 3, 2, 2, 2, 5, 1, 6],
    gbifKey: 2594601, gbifCount: 1389,
    habitat: "Auwälder, unter Eschen und Ulmen, an Bachläufen, auf kalkhaltigen Böden, manchmal auf Rindenmulch.",
    substrate: "Boden",
    beginner: false,
    kitchen: "Roh giftig. Immer gut durchgaren.",
    lookalikes: [
      { name: "Frühjahrs-Giftlorchel", danger: "giftig", note: "Hirnartig gewundener statt wabenförmiger Hut. Schwer giftig, auch durch Dämpfe beim Kochen." },
    ],
    protection: PROTECTED_EXCEPTION,
  },
  {
    id: "herbsttrompete", name: "Herbsttrompete", latin: "Craterellus cornucopioides", shape: "trichter",
    temp: T_AUTUMN, frostTolerant: false, months: [1, 0, 0, 0, 0, 4, 28, 126, 179, 242, 80, 6],
    gbifKey: 2554662, gbifCount: 666,
    habitat: "Buchenwälder auf Lehm und Kalk, oft in großen Gruppen im Laub. Dunkel und schwer zu entdecken.",
    substrate: "Boden, Mykorrhiza mit Buche",
    beginner: true,
    kitchen: "Sehr aromatisch, auch getrocknet als Gewürz.",
    lookalikes: [],
  },
  {
    id: "trompetenpfifferling", name: "Trompetenpfifferling", latin: "Craterellus tubaeformis", shape: "trichter",
    temp: T_LATE, frostTolerant: false, months: [14, 5, 0, 0, 0, 0, 99, 38, 156, 334, 144, 46],
    gbifKey: 2554536, gbifCount: 836,
    habitat: "Feuchte, moosige Nadelwälder auf sauren Böden. Spät im Jahr in großen Gruppen.",
    substrate: "Boden und morsches Holz im Moos",
    beginner: true,
    kitchen: "Gebraten oder getrocknet.",
    lookalikes: [
      { name: "Falscher Pfifferling", danger: "ungeniessbar", note: "Echte Lamellen, orange." },
    ],
  },
  {
    id: "semmelstoppelpilz", name: "Semmelstoppelpilz", latin: "Hydnum repandum", shape: "roehrling",
    temp: T_AUTUMN, frostTolerant: false, months: [12, 0, 0, 0, 0, 1, 30, 102, 236, 262, 117, 43],
    gbifKey: 2554716, gbifCount: 803,
    habitat: "Laub- und Nadelwälder, oft in Reihen oder Hexenringen.",
    substrate: "Boden, Mykorrhiza",
    beginner: true,
    kitchen: "Ältere Exemplare werden bitter, die Stacheln dann entfernen.",
    lookalikes: [],
  },
  {
    id: "violetter-roetelritterling", name: "Violetter Rötelritterling", latin: "Lepista nuda", shape: "lamelle",
    temp: T_LATE, frostTolerant: false, months: [20, 7, 4, 3, 5, 2, 0, 7, 39, 493, 306, 48],
    gbifKey: 5242048, gbifCount: 934,
    habitat: "Laub- und Nadelstreu, Waldränder, auch Komposthaufen. Einer der letzten Pilze im Jahr.",
    substrate: "Streu und Kompost",
    beginner: false,
    kitchen: "Roh giftig, gut durchgaren. Eigener, parfümartiger Geruch.",
    lookalikes: [
      { name: "Violette Schleierlinge", danger: "giftig", note: "Junge Exemplare mit Schleier zwischen Hut und Stiel. Manche Schleierlinge sind schwer giftig." },
    ],
  },
  {
    id: "schwefelporling", name: "Schwefelporling", latin: "Laetiporus sulphureus", shape: "konsole",
    temp: T_SUMMER, frostTolerant: false, months: [90, 99, 68, 311, 2178, 950, 483, 1559, 1960, 661, 132, 101],
    gbifKey: 9072021, gbifCount: 8592,
    habitat: "Leuchtend gelb-orange Konsolen an Laubholz, vor allem Eiche, Weide und Robinie.",
    substrate: "Lebendes und totes Laubholz",
    beginner: false,
    kitchen: "Nur junge, saftige Ränder, gut durchgegart. Nicht von Eibe oder Robinie sammeln. Unverträglichkeiten sind möglich.",
    lookalikes: [],
  },
  {
    id: "riesenbovist", name: "Riesenbovist", latin: "Calvatia gigantea", shape: "kugel",
    temp: T_SUMMER, frostTolerant: false, months: [28, 12, 29, 22, 38, 51, 205, 434, 409, 271, 38, 13],
    gbifKey: 2536058, gbifCount: 1550,
    habitat: "Nährstoffreiche Wiesen, Weiden, Gärten und Waldränder.",
    substrate: "Boden",
    beginner: false,
    kitchen: "Nur solange das Innere rein weiß und fest ist. In Scheiben wie ein Schnitzel braten.",
    lookalikes: [
      { name: "Knollenblätterpilz im Hexenei", danger: "toedlich", note: "Junge Knollenblätterpilze stecken in einer weißen Hülle. Im Schnitt sind Hut und Stiel erkennbar." },
      { name: "Kartoffelboviste", danger: "giftig", note: "Kleiner, harte Schale, innen früh schwarz." },
    ],
  },
  {
    id: "judasohr", name: "Judasohr", latin: "Auricularia auricula-judae", shape: "ohr",
    temp: T_WINTER, frostTolerant: true, months: [1235, 1185, 691, 727, 439, 211, 213, 124, 195, 504, 680, 1117],
    gbifKey: 5249271, gbifCount: 7321,
    habitat: "Fast immer an Schwarzem Holunder, ganzjährig, am meisten in feuchten Wintermonaten.",
    substrate: "Holunderholz",
    beginner: true,
    kitchen: "Bekannt als Mu-Err aus der asiatischen Küche. Gut garen.",
    lookalikes: [],
  },
  {
    id: "wiesenchampignon", name: "Wiesen-Champignon", latin: "Agaricus campestris", shape: "lamelle",
    temp: T_SUMMER, frostTolerant: false, months: [1, 0, 2, 1, 13, 36, 64, 136, 227, 262, 62, 8],
    gbifKey: 5243458, gbifCount: 812,
    habitat: "Gedüngte Wiesen und Weiden, kein Wald.",
    substrate: "Boden",
    beginner: false,
    kitchen: "Wie Zucht-Champignons.",
    lookalikes: [
      { name: "Knollenblätterpilze", danger: "toedlich", note: "Weiße statt rosa bis braune Lamellen, Knolle am Stielgrund. Die häufigste tödliche Verwechslung." },
      { name: "Karbol-Champignon", danger: "giftig", note: "Riecht nach Tinte oder Karbol, gilbt am Stielgrund." },
    ],
  },
  {
    id: "butterpilz", name: "Butterpilz", latin: "Suillus luteus", shape: "roehrling",
    temp: T_AUTUMN, frostTolerant: false, months: [8, 0, 1, 6, 6, 6, 13, 62, 327, 676, 207, 11],
    gbifKey: 7777157, gbifCount: 1323,
    habitat: "Unter jungen Kiefern, auf Sand und an Wegrändern.",
    substrate: "Boden, Mykorrhiza mit Kiefer",
    beginner: true,
    kitchen: "Schleimige Huthaut abziehen. Nicht jeder verträgt ihn.",
    lookalikes: [],
  },
  {
    id: "birkenpilz", name: "Birkenpilz", latin: "Leccinum scabrum", shape: "roehrling",
    temp: T_AUTUMN, frostTolerant: false, months: [0, 0, 0, 2, 4, 38, 70, 188, 570, 653, 109, 2],
    gbifKey: 9141390, gbifCount: 1636,
    habitat: "Immer unter Birken, in Parks, auf Heiden und am Waldrand.",
    substrate: "Boden, Mykorrhiza mit Birke",
    beginner: true,
    kitchen: "Junge Exemplare, gut garen. Wird beim Kochen dunkel.",
    lookalikes: [
      { name: "Gallenröhrling", danger: "ungeniessbar", note: "Bitter, Röhren rosa, ohne schwarze Schüppchen am Stiel." },
    ],
    protection: PROTECTED_EXCEPTION,
  },
  {
    id: "edelreizker", name: "Edel-Reizker", latin: "Lactarius deliciosus", shape: "trichter",
    temp: T_AUTUMN, frostTolerant: false, months: [0, 2, 2, 0, 0, 2, 5, 44, 158, 386, 175, 11],
    gbifKey: 5248629, gbifCount: 785,
    habitat: "Unter Kiefern auf kalkhaltigen Böden, oft in Grasflächen am Waldrand.",
    substrate: "Boden, Mykorrhiza mit Kiefer",
    beginner: false,
    kitchen: "Karottenrote Milch. Gebraten oder gegrillt. Urin kann sich rötlich färben, das ist harmlos.",
    lookalikes: [
      { name: "Milchlinge mit weißer Milch", danger: "giftig", note: "Zum Beispiel der Birken-Milchling: scharf und giftig." },
    ],
  },
  {
    id: "frauentaeubling", name: "Frauentäubling", latin: "Russula cyanoxantha", shape: "lamelle",
    temp: T_SUMMER, frostTolerant: false, months: [0, 1, 0, 0, 16, 117, 125, 237, 239, 219, 48, 2],
    gbifKey: 2551542, gbifCount: 1004,
    habitat: "Laub- und Mischwälder, vor allem unter Buchen und Eichen.",
    substrate: "Boden, Mykorrhiza mit Laubbäumen",
    beginner: false,
    kitchen: "Mild im Geschmack. Gebraten.",
    lookalikes: [
      { name: "Grüner Knollenblätterpilz", danger: "toedlich", note: "Grünlicher Hut, weiße Lamellen, Ring und Knolle mit Scheide. Grüne Täublinge nur mit sicherer Bestimmung." },
    ],
  },
];

/** Funde aller Arten je Monat: wie viel insgesamt los ist */
export const ACTIVITY_MONTHS: number[] = Array.from({ length: 12 }, (_, m) => SPECIES.reduce((a, s) => a + s.months[m], 0));

export const SPECIES_BY_ID: Record<string, Species> = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

export const DANGER_LABEL: Record<Danger, string> = {
  toedlich: "tödlich giftig",
  giftig: "giftig",
  ungeniessbar: "ungenießbar",
};
