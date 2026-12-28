/** Samma städer som sajtens src/lib/stader.ts. Nyckeln skickas till servern, som har läget för varje stad. */
export const stader = {
  stockholm: "Stockholm", goteborg: "Göteborg", malmo: "Malmö", uppsala: "Uppsala", linkoping: "Linköping", orebro: "Örebro", vasteras: "Västerås",
  norrkoping: "Norrköping", helsingborg: "Helsingborg", jonkoping: "Jönköping", umea: "Umeå", lund: "Lund", boras: "Borås", sundsvall: "Sundsvall",
  gavle: "Gävle", halmstad: "Halmstad", vaxjo: "Växjö", karlstad: "Karlstad", kalmar: "Kalmar", visby: "Visby", ostersund: "Östersund",
  lulea: "Luleå", kiruna: "Kiruna", kopenhamn: "København", oslo: "Oslo", helsingfors: "Helsinki", berlin: "Berlin", london: "London",
} as const;

export type Stad = keyof typeof stader;
export const stadlista = Object.entries(stader) as [Stad, string][];
export const arStad = (s: string | null): s is Stad => !!s && Object.hasOwn(stader, s);
