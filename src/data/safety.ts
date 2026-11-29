/** Giftinformationszentren in Deutschland (Quelle: aponet.de, BfR-Verzeichnis). Im Notfall immer 112. */
export const GIFTNOTRUF: { region: string; center: string; tel: string }[] = [
  { region: "Baden-Württemberg", center: "Freiburg", tel: "0761 19240" },
  { region: "Bayern", center: "München", tel: "089 19240" },
  { region: "Berlin, Brandenburg", center: "Berlin", tel: "030 19240" },
  { region: "Hessen, Rheinland-Pfalz", center: "Mainz", tel: "06131 19240" },
  { region: "Mecklenburg-Vorpommern, Sachsen, Sachsen-Anhalt, Thüringen", center: "Erfurt", tel: "0361 730730" },
  { region: "Bremen, Hamburg, Niedersachsen, Schleswig-Holstein", center: "Göttingen", tel: "0551 19240" },
  { region: "Nordrhein-Westfalen", center: "Bonn", tel: "0228 19240" },
  { region: "Saarland", center: "Homburg", tel: "06841 19240" },
];

export const telHref = (t: string) => "tel:+49" + t.replace(/\s/g, "").replace(/^0/, "");

export const RULES: string[] = [
  "Nur essen, was du sicher kennst. Im Zweifel stehen lassen oder zur Pilzberatung bringen.",
  "Diese App bestimmt keine Pilze. Sie zeigt nur, wie gut die Bedingungen sind.",
  "Pilze vollständig herausdrehen, nicht abschneiden: Für die Bestimmung ist der Stielgrund wichtig.",
  "In einem luftigen Korb transportieren, nicht in Plastiktüten.",
  "Alte, madige oder durchnässte Pilze stehen lassen. Die meisten Pilzvergiftungen kommen von verdorbenen Speisepilzen.",
  "In Naturschutzgebieten und Nationalparks ist Pilzesammeln verboten.",
  "Nur geringe Mengen für den eigenen Bedarf sammeln. Manche Behörden nennen 2 kg pro Person und Tag als Obergrenze.",
  "Kein Pilz roh essen, der nicht ausdrücklich dafür bekannt ist. Viele Speisepilze sind roh giftig.",
];
