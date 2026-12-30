import { texter } from "@kardua/texter";
import { describe, expect, it } from "vitest";
import { bristFor, deBasta, exempelskor, finnArende, fotIText, kategoriAv, saknadLast, samtala, sok, sokLista, sokNara, tolkaArende, tolkaFraga, tolkaSamtal, type Sko } from "../src";

const namn = (fraga: string) => sok(exempelskor, tolkaFraga(fraga)).map((t) => t.sko.namn);

const { sv, en } = texter;

describe("tolkaFraga", () => {
  it("förstår en hel mening", () => {
    const f = tolkaFraga("Bröllop på gräs i juni. Jag står inte ut i klack. Under 1 500 kronor.");
    expect(f).toMatchObject({ underlag: ["gras"], vader: ["varme"], maxPris: 1500, maxKlack: 30 });
  });
  it("priser på flera sätt", () => {
    expect(tolkaFraga("max 1200 kr").maxPris).toBe(1200);
    expect(tolkaFraga("högst 1.300:-").maxPris).toBe(1300);
    expect(tolkaFraga("mellan 900 och 1 300 kronor")).toMatchObject({ minPris: 900, maxPris: 1300 });
    expect(tolkaFraga("shoes under 1,200 SEK").maxPris).toBe(1200);
  });
  it("storlek", () => {
    expect(tolkaFraga("vita sneakers storlek 42").storlek).toBe(42);
    expect(tolkaFraga("kängor stl 42,5").storlek).toBe(42.5);
    expect(tolkaFraga("svarta sneakers i 41").storlek).toBe(41);
  });
  it("en siffra som är ett pris blir inte en storlek", () => expect(tolkaFraga("något för 45 personer").storlek).toBeNull());
  it("stavfel och saknade prickar", () => {
    expect(tolkaFraga("svarta snekers").kategori).toEqual(["sneakers"]);
    expect(tolkaFraga("kangor för sno")).toMatchObject({ kategori: ["kangor"], underlag: ["sno"] });
    expect(tolkaFraga("balerina").kategori).toEqual(["ballerinor"]);
  });
  it("inte svarta", () => expect(tolkaFraga("sneakers, inte svarta")).toMatchObject({ farg: [], inteFarg: ["svart"], kategori: ["sneakers"] }));
  it("engelska", () => expect(tolkaFraga("brown boots for rain and cobblestone")).toMatchObject({ kategori: ["kangor", "stovlar"], vader: ["regn"], underlag: ["kullersten"], farg: ["brun", "konjak"] }));
  it("mörkt är flera färger", () => {
    expect(tolkaFraga("Något mörkt till kontoret").farg).toEqual(["svart", "marin", "brun"]);
    expect(tolkaFraga("something dark for the office")).toMatchObject({ farg: ["svart", "marin", "brun"], underlag: ["inne"], ord: [] });
    expect(tolkaFraga("mörkblå").farg).toEqual(["marin"]);
  });
  it("obegripligt blir en tom fråga", () => expect(tolkaFraga("asdf qwerty").tom).toBe(true));
  it("vanliga ord misstolkas inte", () => expect(tolkaFraga("jag vill ha en sko som är bra").tom).toBe(true));
});

describe("sok", () => {
  it("bröllopet på gräs ger Kvarter, Torg och Vals", () => expect(namn("Bröllop på gräs i juni. Jag står inte ut i klack. Under 1 500 kronor.").slice(0, 3).sort()).toEqual(["Kvarter", "Torg", "Vals"]));
  it("något vitt till ett bröllop på gräs börjar med den vita", () => expect(namn("Något vitt till ett bröllop på gräs, under 1 500 kronor.")[0]).toBe("Kvarter"));
  it("priset är en gräns, inte ett önskemål", () => expect(namn("känga under 1000 kr")).toEqual([]));
  it("namn på en sko", () => expect(namn("omväg")[0]).toBe("Omväg"));
  it("visar aldrig en storlek som är slut", () => expect(namn("omväg storlek 45")).not.toContain("Omväg"));
  it("berättar varför", () => expect(sok(exempelskor, tolkaFraga("kängor för slask"))[0]?.skal).toEqual(expect.arrayContaining([{ typ: "vader", varde: "slask" }])));
});

describe("breda och smala fötter", () => {
  const namn = (q: string) => sok(exempelskor, tolkaFraga(q)).map((t) => t.sko.handle);
  it("den som ber om bred läst får bara breda, när det finns någon", () => {
    const bred = new Map(exempelskor.map((s) => [s.handle, s.last]));
    for (const q of ["Skor för regn och slask, breda fötter, under 2000 kronor", "breda fötter regn"]) {
      expect(namn(q).sort()).toEqual(["pol", "stig", "trapp"]);
      expect(namn(q).every((h) => bred.get(h) === "bred")).toBe(true);
    }
  });
  it("annars visas de närmaste, och sidan får veta att lästen saknas", () => {
    const f = tolkaFraga("breda ballerinor");
    const skor = sok(exempelskor, f).map((t) => t.sko);
    expect(skor.length).toBeGreaterThan(0);
    expect(saknadLast(f, skor)).toBe(skor.some((s) => s.last === "bred") ? null : "bred");
    expect(saknadLast(tolkaFraga("breda sneakers"), exempelskor)).toBeNull();
    expect(saknadLast(tolkaFraga("svarta sneakers"), exempelskor)).toBeNull();
  });
});

describe("sammansatta ord", () => {
  it("delas när vi kan den första delen", () => {
    expect(tolkaFraga("regnskor").vader).toEqual(["regn"]);
    expect(tolkaFraga("sommarskor").vader).toEqual(["varme"]);
    expect(tolkaFraga("kontorsskor").underlag).toEqual(["inne"]);
    expect(tolkaFraga("bröllopsskor").fint).toBe(true);
    expect(tolkaFraga("regnstövlar")).toMatchObject({ vader: ["regn"], kategori: ["stovlar"] });
    expect(tolkaFraga("vinterskor").kategori).toEqual(["kangor"]);
  });
  it("och låter bli annars", () => expect(tolkaFraga("bokskor")).toMatchObject({ tom: true }));
});

describe("väder är ett krav", () => {
  it("regn och slask ger bara skor som klarar båda", () => {
    const traffar = sok(exempelskor, tolkaFraga("Jag går till jobbet i regn och slask varje dag."));
    expect(traffar.length).toBeGreaterThan(0);
    for (const t of traffar) expect(t.sko.vader).toEqual(expect.arrayContaining(["regn", "slask"]));
  });
  it("en sko för torrt väder föreslås aldrig för minusgrader", () => {
    for (const t of sok(exempelskor, tolkaFraga("skor för minusgrader"))) expect(t.sko.vader).toContain("minusgrader");
  });
});

describe("tolkaSamtal", () => {
  const samtal = (...t: string[]) => sok(exempelskor, tolkaSamtal(t)).map((x) => x.sko.namn);
  it("en ny färg ersätter den gamla", () => expect(samtal("Svarta sneakers", "Samma, men i vit")).toEqual(["Kvarter"]));
  it("minns vad det var för sorts sko", () => expect(tolkaSamtal(["Kängor i 42", "Finns de i svart?"])).toMatchObject({ kategori: ["kangor"], storlek: 42, farg: ["svart"] }));
  it("väder läggs till det som redan sagts", () => expect(samtal("Sneakers till kontoret", "De ska klara regn")).toEqual(["Sent"]));
  it("billigare än är strängt, även med hårt blanksteg och på engelska", () => {
    expect(tolkaSamtal(["Något till en middag", "Billigare än 1\u00a0199 kr"]).maxPris).toBe(1198);
    expect(tolkaFraga("Cheaper than SEK 1,199").maxPris).toBe(1198);
  });
  it("en enda fråga blir samma sak som förut", () => expect(tolkaSamtal(["Kängor för slask"])).toEqual(tolkaFraga("Kängor för slask")));
});

describe("ord som betyder olika saker", () => {
  it("engelskans is är inte is", () => {
    expect(tolkaFraga("What is your cheapest shoe?")).toMatchObject({ underlag: [], billigast: true });
    expect(tolkaFraga("Is there a white shoe for summer?")).toMatchObject({ underlag: [], farg: ["vit"], vader: ["varme"] });
    expect(tolkaFraga("Kängor för snö och is").underlag).toEqual(["sno"]);
    expect(tolkaFraga("Jag halkar på is").underlag).toEqual(["sno"]);
  });
  it("varma skor är för kyla, varmt väder är värme", () => {
    expect(namn("varma kängor")).toEqual(expect.arrayContaining(["Backe"]));
    expect(namn("warm boots").length).toBeGreaterThan(0);
    expect(tolkaFraga("shoes for warm weather").vader).toEqual(["varme"]);
    expect(tolkaFraga("när det är varmt").vader).toEqual(["varme"]);
  });
  it("det billigaste kommer först", () => {
    const priser = sok(exempelskor, tolkaFraga("Vilken är er billigaste sko?")).map((t) => t.sko.pris.belopp);
    expect(priser.length).toBeGreaterThan(3);
    expect(priser).toEqual([...priser].sort((a, b) => a - b));
  });
  it("till en begravning kommer svart först, med ett skäl", () => {
    const [forst, ...resten] = sok(exempelskor, tolkaFraga("Skor till begravning"));
    expect(forst!.sko.farg).toBe("svart");
    expect(forst!.skal).toEqual(expect.arrayContaining([{ typ: "farg", varde: "svart" }, { typ: "fint" }]));
    expect(resten.map((t) => t.sko.farg)).not.toContain("vinrod");
  });
  it("brittiska och amerikanska storlekar", () => {
    expect(tolkaFraga("black sneakers size 9 UK").storlek).toBe(43);
    expect(tolkaFraga("UK 8").storlek).toBe(42);
    expect(tolkaFraga("boots US 10").storlek).toBe(43);
    expect(tolkaFraga("something for the two of us").storlek).toBeNull();
  });
});

describe("hela utbudet", () => {
  it.each([
    ["Gummistövlar", ["Pöl"]], ["rubber boots", ["Pöl"]], ["Gröna stövlar", ["Pöl"]], ["chelsea boots", ["Allé", "Pöl", "Station"]], ["Löparskor", ["Varv"]], ["running shoes", ["Varv"]],
    ["Loafers", ["Foajé"]], ["Finskor", ["Möte"]], ["dress shoes", ["Möte"]], ["Kostymskor", ["Möte"]], ["Pumps", ["Premiär"]], ["klackskor", ["Premiär"]],
    ["Sandaler till sommaren", ["Brygga"]], ["flip flops", ["Brygga"]], ["Tofflor", ["Söndag"]], ["inneskor", ["Söndag"]], ["slippers", ["Söndag"]], ["Vandringskängor till skogen", ["Backe", "Grus", "Stig", "Trapp"]],
  ])("%s", (fraga, vantat) => expect(namn(fraga).sort()).toEqual(vantat));
  it("boots är både kängor och stövlar", () => expect(tolkaFraga("svarta boots").kategori).toEqual(["kangor", "stovlar"]));
  it("en fin fest ger finskor, pumps och loafers, aldrig stövlar eller tofflor", () => {
    const alla = sok(exempelskor, tolkaFraga("Finare middag på krogen")).map((t) => t.sko.kategori);
    expect(alla).toEqual(expect.arrayContaining(["finskor", "pumps", "loafers", "ballerinor"]));
    expect(alla).not.toContain("tofflor");
    expect(alla.slice(0, 4)).not.toContain("stovlar");
  });
  it("till kontoret kommer finskor och loafers först, aldrig tofflor", () => {
    for (const q of ["till kontoret", "something for the office", "skor till jobbet"]) {
      const alla = sok(exempelskor, tolkaFraga(q)).map((t) => t.sko.kategori);
      expect(alla.slice(0, 2).sort(), q).toEqual(["finskor", "loafers"]);
      expect(alla, q).not.toContain("tofflor");
    }
    expect(namn("tofflor till kontoret")).toEqual(["Söndag"]);
  });
  it("varma dagar är sommar, varma stövlar är vinter", () => {
    expect(tolkaFraga("varma dagar").vader).toEqual(["varme"]);
    expect(tolkaFraga("Varma sommarkvällar i augusti").vader).toEqual(["varme"]);
    expect(tolkaFraga("varma stövlar").vader).toEqual(["minusgrader"]);
  });
  it("varje sort har minst en exempelsko, och en färg som går att söka på", () => {
    for (const s of exempelskor) expect(namn(`${s.rubrik.sv}`), s.handle).toContain(s.namn);
    expect(new Set(exempelskor.map((s) => s.kategori))).toEqual(new Set(Object.values(kategoriAv)));
  });
});

describe("samtala", () => {
  const svar = (...t: string[]) => { const s = samtala(exempelskor, t); return { ...s, namn: s.traffar.map((x) => x.sko.namn) }; };
  it("en ny sorts sko är en ny fråga", () => {
    expect(svar("Vita sneakers till sommaren", "Och kängor till min man för vintern?").namn.slice(0, 2).sort()).toEqual(["Backe", "Trapp"]);
    expect(svar("Svarta sneakers", "Samma, men ballerinor").fraga.farg).toEqual(["svart"]);
  });
  it("ett nytt tillfälle är en ny fråga, men de och dem syftar på det förra", () => {
    expect(svar("Gråa sneakers", "Skor till begravning").namn).toContain("Vals");
    expect(svar("Sneakers", "De ska passa till en middag").fraga.kategori).toEqual(["sneakers"]);
  });
  it("ett nytt ämne som inte går ihop med det gamla får stå för sig själv", () => expect(svar("Vita sneakers", "Något för slask och minusgrader").namn).toContain("Backe"));
  it("vintern ersätter sommaren", () => expect(tolkaSamtal(["Sneakers till sommaren", "Och till vintern?"]).vader).toEqual(["minusgrader"]));
  it("en fråga utan svar glöms", () => {
    const s = svar("Svarta sneakers", "Finns de i storlek 50?", "Till kontoret");
    expect(s.minns).toEqual(["Svarta sneakers", "Till kontoret"]);
    expect(s.namn).toEqual(["Sent"]);
  });
  it("säger vad vi inte säljer", () => {
    expect(svar("Har ni barnskor?")).toMatchObject({ brist: { typ: "sort", varde: "barn" }, namn: [] });
    expect(svar("kids shoes for my son")).toMatchObject({ brist: { typ: "sort", varde: "barn" }, namn: [] });
    /* En sort som finns i sökningen men inte i butiken. */
    expect(samtala(exempelskor.filter((s) => s.kategori !== "lopskor"), ["Löparskor"])).toMatchObject({ brist: { typ: "sort", varde: "lopskor" }, traffar: [] });
    expect(svar("Jag har barn och går mycket i skogen").brist).toBeNull();
  });
  it("säger att färgen saknas och visar det närmaste", () => {
    const s = svar("Gråa sneakers");
    expect(s.brist).toEqual({ typ: "farg", varde: "gra" });
    expect(s.namn.length).toBeGreaterThan(0);
  });
  it("säger det också när färgen bara finns i andra sorter", () => {
    expect(svar("Orange sneakers").brist).toEqual({ typ: "farg", varde: "orange" });
    expect(svar("Gröna loafers")).toMatchObject({ brist: { typ: "farg", varde: "gron" }, namn: ["Foajé"] });
  });
  it("säger vad den närmaste kostar när priset är satt för lågt", () => {
    const s = svar("Kängor under 1000 kronor");
    expect(s.brist).toEqual({ typ: "pris", varde: 1000 });
    expect(s.namn).toHaveLength(1);
    expect(s.traffar[0]!.sko.pris.belopp).toBeGreaterThan(1000);
  });
  it("säger att storleken är slut", () => expect(svar("Svarta sneakers i storlek 50")).toMatchObject({ brist: { typ: "storlek", varde: 50 }, namn: [] }));
  it("vet när den inte förstod", () => {
    expect(svar("asdf qwerty").oklar).toBe(true);
    expect(svar("Kängor för slask").oklar).toBe(false);
    expect(svar("Svarta sneakers", "asdf qwerty")).toMatchObject({ oklar: true, namn: [], minns: ["Svarta sneakers"] });
    expect(svar("Svarta sneakers", "asdf qwerty", "Samma, men i vit").namn).toEqual(["Kvarter"]);
    expect(svar("Svarta sneakers", "asdf qwerty", "asdf")).toMatchObject({ oklar: true, namn: [] });
    expect(svar("Gråa sneakers", "Kängor under 1000 kronor", "asdf qwerty")).toMatchObject({ oklar: true, namn: [] });
    expect(svar("Gråa sneakers", "Kängor under 1000 kronor", "Samma, men i konjak").namn).toEqual(["Trapp"]);
  });
});

describe("praktiska frågor", () => {
  it.each([
    ["Var är mitt paket?", "order"], ["Where is my parcel?", "order"], ["Min order 1024 har inte kommit", "order"],
    ["Vad kostar frakten?", "frakt"], ["How long is delivery?", "leverans"], ["Skickar ni till Norge?", "land"],
    ["Hur lämnar jag tillbaka dem?", "retur"], ["Can I return them?", "retur"], ["Kan jag byta storlek?", "byte"], ["Jag vill ångra köpet", "angra"],
    ["Kan jag betala med Swish?", "betalning"], ["Vilken storlek ska jag ha?", "storlek"], ["What size am I?", "storlek"],
    ["Jag vill reklamera mina kängor", "reklamation"], ["Kan jag prata med någon?", "kontakt"],
    ["Jag vill radera mina uppgifter", "uppgifter"], ["Delete my account", "uppgifter"], ["Hur flyttar jag till ny telefon?", "flytta"], ["I have a new phone", "flytta"],
  ] as const)("%s", (fraga, arende) => expect(tolkaArende(fraga)).toBe(arende));
  it.each([
    "Bröllop på gräs i juni. Jag står inte ut i klack. Under 1 500 kronor.", "Jag går till jobbet i regn och slask varje dag.", "Något mörkt som fungerar både på kontoret och på middag.",
    "Svarta sneakers i storlek 42", "Jag vill inte betala mer än 1000 kronor", "Samma, men i svart", "Kängor som klarar slask", "Shoes for a return to the office", "Do you have boots in my size 43?", "Jag ska flytta till Norrland och behöver kängor", "Nya kängor till en annan årstid",
  ])("är inget ärende: %s", (fraga) => expect(tolkaArende(fraga)).toBeNull());
  it("skorna visas bredvid svaret när kunden också beskriver en sko", () => {
    expect(finnArende("Svarta sneakers med snabb leverans")).toEqual({ arende: "leverans", ensam: false });
    expect(finnArende("Jag vill returnera mina svarta kängor")).toEqual({ arende: "retur", ensam: true });
    expect(finnArende("Vad kostar frakten?")).toEqual({ arende: "frakt", ensam: true });
  });
});

describe("en färg som inte finns i sorten", () => {
  it("ger sorten i andra färger, och listan säger varför", () => {
    const skor = sokLista(exempelskor, "gröna sneakers");
    expect(skor.length).toBeGreaterThan(2);
    expect(skor.every((s) => s.kategori === "sneakers")).toBe(true);
    expect(bristFor(exempelskor, "gröna sneakers", skor)).toEqual({ typ: "farg", varde: "gron" });
  });
  it("ändrar inget när färgen finns", () => {
    expect(sokLista(exempelskor, "gröna stövlar").map((s) => s.namn)).toEqual(["Pöl"]);
    expect(sokLista(exempelskor, "barnskor")).toEqual([]);
  });
});

describe("frågor från riktiga kunder", () => {
  const svar = (text: string) => samtala(exempelskor, [text]);
  const skorna = (text: string) => svar(text).traffar.map((t) => t.sko.handle);
  it("sommarbröllop på gräs ger aldrig gummistövlar, tofflor eller löpskor", () => {
    const s = skorna("något till sommarbröllop på gräs");
    expect(s[0]).toBe("torg");
    for (const h of ["pol", "sondag", "varv"]) expect(s).not.toContain(h);
  });
  it("vandringskängor ska klara skogen, så ökenkängan kommer sist", () => expect(skorna("vandringskängor").at(-1)).toBe("grus"));
  it("snabbvalens färger går att läsa på båda språken, och ger bara den färgen", () => {
    for (const s of [sv, en]) for (const [f, ord] of Object.entries(s.sokning.brist.farger)) {
      const t = tolkaFraga(s.fraga.snabb.farg.replace("{farg}", ord));
      expect(t.okandFarg ?? t.farg, `${ord}`).toEqual(t.okandFarg ? f : [f]);
    }
  });
  it("skogen är inget skäl i sig, men skor som inte klarar den hamnar sist", () => {
    expect(svar("vandringskängor").traffar.flatMap((t) => t.skal)).toEqual([]);
    expect(skorna("skor till svampskogen")).toContain("stig");
    expect(skorna("skor till svampskogen")).not.toContain("premiar");
  });
  it("brunt är också konjak, men mörkbrunt är det inte", () => {
    expect(svar("bruna stövlar")).toMatchObject({ brist: null });
    expect(skorna("bruna stövlar")).toEqual(["alle"]);
    expect(tolkaFraga("mörkbruna kängor").farg).toEqual(["brun"]);
  });
  it("utan snören är ett krav", () => {
    for (const text of ["skor som går att ta på utan snören", "slip-on shoes", "stövlar utan att knyta"]) {
      expect(skorna(text).length, text).toBeGreaterThan(0);
      for (const t of svar(text).traffar) expect(t.sko.material.snoren, t.sko.handle).toBeNull();
    }
  });
  it("veganskt lovas aldrig, men skor utan läder visas", () => {
    expect(svar("veganska skor").brist).toEqual({ typ: "vegan" });
    for (const t of svar("skor utan läder").traffar) expect(Object.values(t.sko.material)).not.toContain("lader");
  });
  it("hela dagen på fötterna ger låg klack", () => {
    for (const text of ["shoes for standing all day", "bekväma skor", "jag går hela dagen på jobbet"]) {
      expect(skorna(text).length, text).toBeGreaterThan(0);
      for (const t of svar(text).traffar) expect(t.sko.klackMm).toBeLessThanOrEqual(40);
    }
    expect(skorna("bekväma pumps")).toEqual(["premiar"]);
  });
  it("en present börjar med storleken", () => {
    expect(finnArende("present till mamma")).toEqual({ arende: "present", ensam: true });
    expect(finnArende("svarta pumps till min fru")).toEqual({ arende: "present", ensam: false });
  });
  it("delar bara ord där båda delarna är kända", () => {
    expect(tolkaFraga("höstpromenad")).toMatchObject({ vader: ["regn"], underlag: ["gata"] });
    expect(tolkaFraga("sommarstuga").fint).toBe(false);
  });
});

describe("frågor som butiken får varje dag", () => {
  const rad = (text: string) => { const s = samtala(exempelskor, [text]); return { brist: s.brist?.typ ?? null, namn: s.traffar.map((t) => t.sko.handle), oklar: s.oklar }; };
  it.each([
    ["När kommer skorna?", "leverans"], ["Hur lång tid tar det?", null], ["When will they arrive?", "leverans"],
    ["Kan jag byta om de är för små?", "byte"], ["Skorna är för stora", "byte"], ["The shoes are too small", "byte"], ["Kan jag byta sulan?", null],
    ["Min fot är 26 cm, vilken storlek ska jag ha?", "storlek"], ["Mina fötter är 264 mm", "storlek"],
    ["Har ni damskor?", "damherr"], ["Do you have women's shoes?", "damherr"], ["Tack!", "tack"], ["Tack så mycket", "tack"], ["Hej", "hej"], ["Hej, jag letar efter kängor", null],
    ["Hur raderar jag mina uppgifter?", "uppgifter"], ["Vad sparar ni om mig?", "uppgifter"], ["Kan jag ta bort en fläck?", null],
  ] as const)("%s", (text, arende) => expect(finnArende(text)?.arende ?? null).toBe(arende));
  it("läser fotens längd ur meningen", () => {
    expect(["Min fot är 26 cm", "26,5 centimeter", "264 mm", "41", "klack 30 mm", "12 cm"].map(fotIText)).toEqual([260, 265, 264, null, null, null]);
  });
  it("damskor visar alla skor och säger varför, och damsneakers bara sneakers", () => {
    expect(rad("damskor")).toMatchObject({ brist: "damherr", oklar: false });
    expect(rad("damskor").namn.length).toBe(exempelskor.length);
    expect(new Set(sokLista(exempelskor, "svarta herrsneakers").map((s) => s.kategori))).toEqual(new Set(["sneakers"]));
    expect(finnArende("svarta damsneakers")).toEqual({ arende: "damherr", ensam: false });
  });
  it("halkfritt lovas aldrig", () => { const r = rad("halkfria skor för is"); expect(r.brist).toBe("halkfri"); expect(r.namn.length).toBeGreaterThan(0); });
  it("något billigare ger det billigaste först", () => { const p = samtala(exempelskor, ["Har ni något billigare?"]).traffar.map((t) => t.sko.pris.belopp); expect(p[0]).toBe(Math.min(...exempelskor.map((s) => s.pris.belopp))); });
  it("visar den närmaste skon när inget stämmer på allt", () => {
    const fraga = "stövlar för regn, storlek 41, bred fot, under 700";
    expect(sokLista(exempelskor, fraga)).toEqual([]);
    expect(sokNara(exempelskor, fraga)?.handle).toBe("pol");
    expect(sokNara(exempelskor, "hälen glider")).toBeNull();
    expect(sokNara(exempelskor, "vita sneakers")).toBeNull();
  });
});

describe("skorna i svaret", () => {
  const tre = (q: string) => deBasta(samtala(exempelskor, [q]).traffar).map((t) => t.sko);
  it("samma sko i flera färger tar inte alla platserna när en annan stämmer nästan lika bra", () => {
    for (const q of ["Något bekvämt till kontoret under 1500 kronor", "sommarskor", "skor till fest", "Jag går till jobbet i regn och slask varje dag.", "bekväma skor att stå i hela dagen"]) {
      const s = tre(q);
      expect(s, q).toHaveLength(3);
      expect(new Set(s.map((x) => x.kategori)).size, `${q}: ${s.map((x) => x.namn)}`).toBeGreaterThan(1);
    }
  });
  it("den bästa står först, och en sämre sko går aldrig före för omväxlingens skull", () => {
    expect(tre("Något bekvämt till kontoret under 1500 kronor").map((s) => s.kategori)).toEqual(["sneakers", "ballerinor", "sneakers"]);
    expect(tre("Bröllop på gräs i juni. Jag står inte ut i klack. Under 1 500 kronor.").map((s) => s.namn)).toEqual(["Torg", "Kvarter", "Vals"]);
  });
  it("ber kunden om en sort får den sorten alla platserna", () => expect(tre("sneakers").every((s) => s.kategori === "sneakers")).toBe(true));
  it("färre träffar än tre går bra", () => { expect(tre("vita sneakers")).toHaveLength(1); expect(deBasta([])).toEqual([]); });
});

describe("leverantörernas namn", () => {
  const bas = exempelskor.find((s) => s.typ === "sneaker")!;
  const sko = (namn: string, mer: Partial<Sko> = {}): Sko => ({ ...bas, handle: namn, namn, leverantor: "Lagret", ...mer });
  const skor = [
    sko("Åsa"), sko("Åsa OLIVE", { farg: "gron" }), sko("L'Atelier Nº 7"), sko("Ö-Vik"), sko("Air Max 2090"), sko("Oak&Tide Dalarö Low-top sneaker Black Rubber Sole", { farg: "svart", leverantor: "Oak&Tide" }),
    sko("Ros", { leverantor: "Oak&Tide", typ: "stovel", kategori: "stovlar" }), sko("Slut", { storlekar: bas.storlekar.map((s) => ({ ...s, iLager: false })) }),
    ...Array.from({ length: 12 }, (_, i) => sko(`Modell${String.fromCharCode(97 + i)} Rubber Sole Restock`)),
  ];
  const forst = (q: string) => sokLista(skor, q)[0]?.namn;
  it("hittar varje sko på sitt eget namn", () => { for (const s of skor) expect(forst(s.namn), s.namn).toBe(s.namn); });
  it.each([["latelier", "L'Atelier Nº 7"], ["atelier nr 7", "L'Atelier Nº 7"], ["ö vik", "Ö-Vik"], ["övik", "Ö-Vik"], ["o-vik", "Ö-Vik"], ["dalarö low top", "Oak&Tide Dalarö Low-top sneaker Black Rubber Sole"], ["air max 2090", "Air Max 2090"], ["dalaro svart", "Oak&Tide Dalarö Low-top sneaker Black Rubber Sole"], ["modelc", "Modellc Rubber Sole Restock"]])("%s är %s", (q, namn) => expect(forst(q)).toBe(namn));
  it("ett märke visar bara det märket, även tillsammans med en sort", () => {
    expect(sokLista(skor, "oak & tide").map((s) => s.leverantor)).toEqual(["Oak&Tide", "Oak&Tide"]);
    expect(sokLista(skor, "Oak&Tide stövlar").map((s) => s.namn)).toEqual(["Ros"]);
  });
  it("ord som står i många namn räknas inte som ett namn", () => {
    expect(sokLista(skor, "restock")).toEqual([]);
    expect(sokLista(skor, "svarta sneakers").every((s) => s.farg === "svart")).toBe(true);
  });
  it("en slutsåld sko syns när man skriver namnet, men föreslås aldrig", () => {
    expect(forst("slut")).toBe("Slut");
    expect(sokLista(skor, "sneakers").some((s) => s.namn === "Slut")).toBe(false);
    expect(samtala(skor, ["slut"]).traffar).toEqual([]);
  });
});
