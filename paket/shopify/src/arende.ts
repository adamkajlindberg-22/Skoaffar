/** Praktiska frågor som inte handlar om att välja sko. Svaren står i texterna under fraga.arende och säger samma sak som infosidorna. */
export const arenden = ["order", "leverans", "frakt", "land", "retur", "byte", "angra", "betalning", "reklamation", "present", "storlek", "flytta", "uppgifter", "kontakt", "damherr", "hej", "tack"] as const;
export type Arende = (typeof arenden)[number];

/* Första träffen gäller, så det mest exakta står först. Texten är redan utan prickar och i små bokstäver. */
const monster: [Arende, RegExp][] = [
  /* Bara när det är allt som står. "Hej, jag letar efter kängor" är en fråga om kängor. */
  ["hej", /^\W*(?:hej|hejsan|tjena|halla|god dag|hello|hi|hey)(?: (?:dar|there|kardua))?\W*$/],
  ["tack", /^\W*(?:(?:ok|okej|perfekt|toppen|bra|great|perfect)\W+)?(?:tack|tackar|thanks|thank you|thx)(?: (?:sa mycket|for hjalpen|for svaret|very much|so much|a lot|for the help))?\W*$/],
  ["flytta", /\b((?:ny|nya|annan|andra|new|another) (?:telefon\w*|mobil\w*|dator\w*|enhet\w*|phone|computer|laptop|device)|(?:flytta\w*|move|transfer) (?:over )?(?:min|mitt|mina|allt|my|everything)\b)/],
  ["uppgifter", /\b((?:radera\w*|tar? bort|delete|erase|remove)\b.*\b(?:konto\w*|uppgifter\w*|data|allt|matt|account|everything|measurements)|gdpr|personuppgifter|personal data|integritet\w*|privacy|(?:sparar|lagrar|store|save) ni (?!pa\b).*|(?:do you|what do you) (?:store|save|keep)\b.*)/],
  ["reklamation", /\b(reklamera\w*|reklamation\w*|garanti\w*|warranty|defekt\w*|defective|faulty)\b/],
  ["byte", /\b((?:skorna|skon|de|dem|dom|paret) (?:ar|var|blev) (?:lite |alldeles |lite for |for )(?:sma|liten|litet|stora|stor|stort|trang\w*|korta?|langa?|breda?|smala?)|byt[ae]r?(?: (?:om|dem|dom|skorna|skon|paret|ett par))\b(?! (?:sul|klack|snor|innersul))|(?:they|the shoes) (?:are|were) too \w+|byta (?:storlek|skorna|dem|till (?:en )?(?:storre|mindre|annan))|bytesratt|fel storlek|exchange|wrong size)\b/],
  ["angra", /\b(angra\w*|avbestall\w*|cancel\w*|withdraw\w*)\b/],
  ["retur", /\b(retur(?:en|er|erna|nera\w*|ratt|frakt\w*)?|(?:lamna|skicka)r?(?: \w+){0,3} tillbaka|oppet kop|pengarna tillbaka|returns|returning|return (?:them|it|these|the|my|shoes|policy|label)|send (?:them |the shoes )?back|refunds?)\b/],
  ["order", /\b((?:mitt|mina|vart|my|the) (?:paket|skor|parcel|package|shoes|order|delivery)\b.*\b(?:kommit|kommer|framme|arrive\w*|come|here)|(?:var|where)\b.*\b(?:paket\w*|parcel|package|order\w*|bestallning\w*)|(?:min|my) (?:order|bestallning)|spara (?:paket\w*|order\w*|min)|sparning\w*|track(?:ing)?|orderstatus)\b/],
  ["land", /\b(utomlands|utlandet|abroad|overseas|international\w*|(?:skickar|levererar|ship|deliver)\b.*\b(?:till|to) (?:norge|danmark|finland|tyskland|norway|denmark|germany|the uk|the us|usa|england|europe|europa))\b/],
  ["leverans", /\b(nar (?:kommer|far jag|har jag|skickas|levereras)\b.*|(?:hur lange|how long)\b.*(?:drojer|tar|innan|take|until)\b.*|when (?:will|do|does|can)\b.*(?:arrive|come|get|ship|receive)\b.*|leverans\w*|leverera\w*|hur snabbt|delivery|deliver|dispatch\w*)\b/],
  ["frakt", /\b(frakt\w*|fraktfritt|porto|shipping|postage)\b/],
  ["betalning", /\b(swish|klarna|faktura|delbetala\w*|avbetalning|kortbetalning|betalsatt|apple pay|google pay|paypal|invoice|(?:hur|kan (?:jag|man)) betala\w*|betala med|how (?:do|can) i pay|pay (?:with|by)|payment\w*)\b/],
  ["present", /\b(present\w*|julklapp\w*|fodelsedags\w*|overraska\w*|gifts?|birthday|surprise|(?:till|for) (?:min |mitt |my )?(?:mamma|pappa|mom|mum|dad|mother|father|fru|sambo|flickvan|pojkvan|girlfriend|boyfriend|wife|husband|partner)\w*)\b/],
  ["storlek", /\b(vilken storlek|ratt storlek|min storlek\b.*\b(?:ar|blir)|stora i storleken|sma i storleken|storleksguide|storlekstabell|mata (?:fot\w*|mina)|(?:which|what) size|(?:find|know|is) my size|size guide|size chart|fot\w*\b.*\b(?:\d{2}(?:[.,]\d)? ?(?:cm|centimeter)|\d{3} ?(?:mm|millimeter))|(?:foot|feet)\b.*\b(?:\d{2}(?:[.,]\d)? ?cm|\d{3} ?mm)|(?:run|fit) (?:small|large|big|true)|measure my)\b/],
  ["damherr", /\b(dam(?:er|erna)?|dam(?:sko|kang|stov|sneak|modell|storlek)\w*|herr(?:ar|arna)?|herr(?:sko|kang|stov|sneak|modell|storlek)\w*|(?:for|till) (?:kvinnor|tjejer|killar)|women\w*|ladies|mens|men.s|for men|unisex)\b/],
  ["kontakt", /\b(kontakta?|telefonnummer|ringa (?:er|ni)|mejla|mejladress|oppettider|prata med (?:en |nagon|er)|fysisk butik|contact|phone number|email you|opening hours|(?:talk|speak) to (?:a |some))\b/],
];

const vik = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const tolkaArende = (text: string): Arende | null => monster.find(([, m]) => m.test(vik(text)))?.[0] ?? null;

/** De här kan stå bredvid ett önskemål om en sko: "svarta sneakers med snabb leverans". Då visas både svaret och skorna. */
export const gaBredvid: ReadonlySet<Arende> = new Set(["leverans", "frakt", "land", "betalning", "present", "damherr"]);

/** Fotens längd i mm, när kunden har skrivit den: "26 cm", "26,5 centimeter" eller "264 mm". */
export function fotIText(text: string): number | null {
  const m = vik(text).match(/\b(\d{2})(?:[.,](\d))? ?(?:cm|centimeter|centimetres?)\b|\b(\d{3}) ?(?:mm|millimeter|millimetres?)\b/);
  if (!m) return null;
  const mm = m[3] ? Number(m[3]) : Number(m[1]) * 10 + Number(m[2] ?? 0);
  return mm >= 200 && mm <= 330 ? mm : null;
}
