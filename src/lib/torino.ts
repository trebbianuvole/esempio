/** Quartieri di Torino raggruppati per circoscrizione. */
export const CIRCOSCRIZIONI: { name: string; quartieri: string[] }[] = [
  { name: "Circoscrizione 1", quartieri: ["Centro", "Crocetta"] },
  { name: "Circoscrizione 2", quartieri: ["Santa Rita", "Mirafiori Nord", "Mirafiori Sud"] },
  {
    name: "Circoscrizione 3",
    quartieri: ["San Paolo", "Cenisia", "Pozzo Strada", "Cit Turin", "Borgata Lesna"],
  },
  { name: "Circoscrizione 4", quartieri: ["San Donato", "Campidoglio", "Parella"] },
  {
    name: "Circoscrizione 5",
    quartieri: ["Borgo Vittoria", "Madonna di Campagna", "Lucento", "Vallette"],
  },
  {
    name: "Circoscrizione 6",
    quartieri: ["Barriera di Milano", "Regio Parco", "Barca", "Bertolla", "Falchera", "Rebaudengo", "Villaretto"],
  },
  { name: "Circoscrizione 7", quartieri: ["Aurora", "Vanchiglia", "Vanchiglietta", "Sassi", "Madonna del Pilone"] },
  {
    name: "Circoscrizione 8",
    quartieri: ["San Salvario", "Borgo Po", "Cavoretto", "Nizza Millefonti", "Lingotto", "Filadelfia"],
  },
  { name: "Altro", quartieri: ["Fuori Torino"] },
];

export const QUARTIERI = CIRCOSCRIZIONI.flatMap((c) => c.quartieri);

/** Punti pubblici suggeriti per lo scambio dei libri. */
export const LUOGHI_DI_SCAMBIO: { group: string; places: string[] }[] = [
  {
    group: "Biblioteche civiche",
    places: [
      "Biblioteca civica centrale (via della Cittadella)",
      "Biblioteca Natalia Ginzburg (San Salvario)",
      "Biblioteca Italo Calvino (Lungo Dora)",
      "Biblioteca Villa Amoretti (Parco Rignon)",
    ],
  },
  {
    group: "Caffè storici",
    places: [
      "Al Bicerin (piazza della Consolata)",
      "Caffè San Carlo (piazza San Carlo)",
      "Caffè Mulassano (piazza Castello)",
      "Caffè Fiorio (via Po)",
    ],
  },
  {
    group: "Portici e piazze",
    places: [
      "Portici di via Po",
      "Portici di via Roma",
      "Portici di piazza Vittorio Veneto",
      "Stazione Porta Nuova (ingresso principale)",
    ],
  },
  {
    group: "Luoghi della lettura",
    places: ["Circolo dei lettori (via Bogino)", "Parco del Valentino (Fontana dei Dodici Mesi)"],
  },
  { group: "Altro", places: ["Altro luogo pubblico (vedi nota)"] },
];

export const LUOGHI = LUOGHI_DI_SCAMBIO.flatMap((g) => g.places);
