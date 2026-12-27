/** Städer man kan välja utan att dela sin plats. Fyll på när Kardua öppnar i fler länder. */
export const stader = {
  stockholm: ["Stockholm", 59.33, 18.07], goteborg: ["Göteborg", 57.71, 11.97], malmo: ["Malmö", 55.6, 13.0], uppsala: ["Uppsala", 59.86, 17.64], linkoping: ["Linköping", 58.41, 15.62],
  orebro: ["Örebro", 59.27, 15.21], vasteras: ["Västerås", 59.61, 16.55], norrkoping: ["Norrköping", 58.59, 16.18], helsingborg: ["Helsingborg", 56.05, 12.69], jonkoping: ["Jönköping", 57.78, 14.16],
  umea: ["Umeå", 63.83, 20.26], lund: ["Lund", 55.7, 13.19], boras: ["Borås", 57.72, 12.94], sundsvall: ["Sundsvall", 62.39, 17.31], gavle: ["Gävle", 60.67, 17.14], halmstad: ["Halmstad", 56.67, 12.86],
  vaxjo: ["Växjö", 56.88, 14.81], karlstad: ["Karlstad", 59.38, 13.5], kalmar: ["Kalmar", 56.66, 16.36], visby: ["Visby", 57.64, 18.3], ostersund: ["Östersund", 63.18, 14.64], lulea: ["Luleå", 65.58, 22.15], kiruna: ["Kiruna", 67.86, 20.23],
  kopenhamn: ["København", 55.68, 12.57], oslo: ["Oslo", 59.91, 10.75], helsingfors: ["Helsinki", 60.17, 24.94], berlin: ["Berlin", 52.52, 13.4], london: ["London", 51.51, -0.13],
} as const satisfies Record<string, readonly [string, number, number]>;

export type Stad = keyof typeof stader;
export const arStad = (s: string | null | undefined): s is Stad => !!s && Object.hasOwn(stader, s);
