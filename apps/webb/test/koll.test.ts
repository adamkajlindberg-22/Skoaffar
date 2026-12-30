import { describe, expect, it } from "vitest";
import { exempelskor, type Faltbrist, type Helsko } from "@kardua/shopify";
import { granskaMiljo, granskaSkor, granskaTexter, rapport, utanEngelska } from "../koll/granska";

const klar = {
  KARDUA_ADRESS: "https://kardua.exempel", KARDUA_HEMLIGHET: "x".repeat(40), KARDUA_OPPEN: "1", KARDUA_BOLAG: "a", KARDUA_ORGNR: "a", KARDUA_POSTADRESS: "a", KARDUA_KUNDMEJL: "a", KARDUA_TELEFON: "a",
  SHOPIFY_DOMAN: "prov.myshopify.com", SHOPIFY_STOREFRONT_PRIVAT: "hemlig-ett", SHOPIFY_KUNDKLIENT: "a", SHOPIFY_WEBHOOKHEMLIGHET: "a", SUPABASE_URL: "a", SUPABASE_HEMLIG_NYCKEL: "hemlig-tva",
  RESEND_API_KEY: "a", KARDUA_AVSANDARE: "Kardua <hej@kardua.exempel>", ANTHROPIC_API_KEY: "a", FASHN_API_KEY: "a", FAL_KEY: "a", KARDUA_VADERKONTAKT: "a",
};
const stopp = (p: { slag: string; vad: string }[]) => p.filter((x) => x.slag === "stopp").map((x) => x.vad);

describe("startkontrollen", () => {
  it("hindrar inget när allt är ifyllt", () => {
    const p = granskaMiljo(klar);
    expect(p.every((x) => x.slag === "bra")).toBe(true);
    expect(rapport(p)).toContain("Inget hindrar butiken från att öppna.");
  });
  it("skriver namnen på det som saknas, aldrig värdena", () => {
    const text = rapport(granskaMiljo({ ...klar, KARDUA_TELEFON: "", SHOPIFY_DOMAN: "hemlig-tre" }));
    expect(text).toContain("KARDUA_TELEFON");
    expect(text).not.toMatch(/hemlig-/);
  });
  it.each([
    ["KARDUA_ADRESS", "http://kardua.exempel"], ["KARDUA_ADRESS", "https://kardua.exempel/"], ["KARDUA_HEMLIGHET", "kort"], ["KARDUA_AVSANDARE", "hej@kardua.exempel"],
    ["KARDUA_PROVKOP", "1"], ["KARDUA_FRAGETAK", "tusen"], ["ANTHROPIC_API_KEY", ""],
  ])("stannar på %s = %s", (namn, varde) => expect(stopp(granskaMiljo({ ...klar, [namn]: varde })).join()).toContain(namn));

  it("hittar löften om text som ska skrivas senare, men inte dem som bara syns när en inställning saknas", () => {
    expect(stopp(granskaTexter({ fil: { a: ["Priset står i kassan. Vilka länder skriver vi innan butiken öppnar."], textsidor: { fyllsI: "Fylls i innan butiken öppnar" } } }))).toEqual(["Ofärdig text i fil: a.0"]);
    expect(granskaTexter({ fil: { a: "Butiken öppnar klockan nio" } })[0]!.slag).toBe("bra");
  });

  const riktig = (s: Helsko, handle = s.handle): Helsko => ({ ...s, handle, exempel: false });
  const brist = (falt: Faltbrist["falt"], slag: Faltbrist["slag"], handle = "a"): Faltbrist => ({ handle, namn: handle, falt, slag });
  it("stannar på exempelskor, dolda skor och uppgifter som lagen kräver", () => {
    expect(stopp(granskaSkor([], []))).toHaveLength(1);
    expect(stopp(granskaSkor([riktig(exempelskor[0]!), exempelskor[1]!], [])).join()).toContain("1 exempelskor");
    const p = granskaSkor([riktig(exempelskor[0]!)], [brist("skotyp", "stopp"), brist("tillverkare", "saknas"), brist("tillverkare", "saknas", "b"), brist("innermatt", "saknas"), brist("klackhojd", "saknas")]);
    expect(stopp(p)).toEqual(["1 skor visas inte. De saknar skotyp.", "2 skor saknar tillverkarens kontaktuppgifter."]);
    expect(p.filter((x) => x.slag === "bor").map((x) => x.vad)).toEqual(["1 skor saknar innermått."]);
  });
  it("ser när beskrivningen inte är översatt", () => {
    const s = riktig(exempelskor[0]!), samma = { ...s, beskrivning: { sv: "Text", en: "Text" } };
    expect(utanEngelska([samma], [samma])).toHaveLength(1);
    expect(utanEngelska([samma], [{ ...samma, beskrivning: { sv: "Words", en: "Words" } }])).toHaveLength(0);
  });
});
