/** Praktiska frågor som inte handlar om att välja sko. Svaren står i texterna under fraga.arende och säger samma sak som infosidorna. */
export const arenden = ["order", "leverans", "frakt", "land", "retur", "byte", "angra", "betalning", "reklamation", "present", "storlek", "kontakt"] as const;
export type Arende = (typeof arenden)[number];

/* Första träffen gäller, så det mest exakta står först. Texten är redan utan prickar och i små bokstäver. */
const monster: [Arende, RegExp][] = [
  ["reklamation", /\b(reklamera\w*|reklamation\w*|garanti\w*|warranty|defekt\w*|defective|faulty)\b/],
  ["byte", /\b(byta (?:storlek|skorna|dem|till (?:en )?(?:storre|mindre|annan))|bytesratt|fel storlek|exchange|wrong size)\b/],
  ["angra", /\b(angra\w*|avbestall\w*|cancel\w*|withdraw\w*)\b/],
  ["retur", /\b(retur(?:en|er|erna|nera\w*|ratt|frakt\w*)?|(?:lamna|skicka)r?(?: \w+){0,3} tillbaka|oppet kop|pengarna tillbaka|returns|returning|return (?:them|it|these|the|my|shoes|policy|label)|send (?:them |the shoes )?back|refunds?)\b/],
  ["order", /\b((?:mitt|mina|vart|my|the) (?:paket|skor|parcel|package|shoes|order|delivery)\b.*\b(?:kommit|kommer|framme|arrive\w*|come|here)|(?:var|where)\b.*\b(?:paket\w*|parcel|package|order\w*|bestallning\w*)|(?:min|my) (?:order|bestallning)|spara (?:paket\w*|order\w*|min)|sparning\w*|track(?:ing)?|orderstatus)\b/],
  ["land", /\b(utomlands|utlandet|abroad|overseas|international\w*|(?:skickar|levererar|ship|deliver)\b.*\b(?:till|to) (?:norge|danmark|finland|tyskland|norway|denmark|germany|the uk|the us|usa|england|europe|europa))\b/],
  ["leverans", /\b(leverans\w*|leverera\w*|hur snabbt|delivery|deliver|dispatch\w*)\b/],
  ["frakt", /\b(frakt\w*|fraktfritt|porto|shipping|postage)\b/],
  ["betalning", /\b(swish|klarna|faktura|delbetala\w*|avbetalning|kortbetalning|betalsatt|apple pay|google pay|paypal|invoice|(?:hur|kan (?:jag|man)) betala\w*|betala med|how (?:do|can) i pay|pay (?:with|by)|payment\w*)\b/],
  ["present", /\b(present\w*|julklapp\w*|fodelsedags\w*|overraska\w*|gifts?|birthday|surprise|(?:till|for) (?:min |mitt |my )?(?:mamma|pappa|mom|mum|dad|mother|father|fru|sambo|flickvan|pojkvan|girlfriend|boyfriend|wife|husband|partner)\w*)\b/],
  ["storlek", /\b(vilken storlek|ratt storlek|min storlek\b.*\b(?:ar|blir)|stora i storleken|sma i storleken|storleksguide|storlekstabell|mata (?:fot\w*|mina)|(?:which|what) size|(?:find|know|is) my size|size guide|size chart|(?:run|fit) (?:small|large|big|true)|measure my)\b/],
  ["kontakt", /\b(kontakta?|telefonnummer|ringa (?:er|ni)|mejla|mejladress|oppettider|prata med (?:en |nagon|er)|fysisk butik|contact|phone number|email you|opening hours|(?:talk|speak) to (?:a |some))\b/],
];

const vik = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const tolkaArende = (text: string): Arende | null => monster.find(([, m]) => m.test(vik(text)))?.[0] ?? null;

/** De här kan stå bredvid ett önskemål om en sko: "svarta sneakers med snabb leverans". Då visas både svaret och skorna. */
export const gaBredvid: ReadonlySet<Arende> = new Set(["leverans", "frakt", "land", "betalning", "present"]);
