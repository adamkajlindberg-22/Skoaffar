/** Ett felbesked kan hamna under skärmkanten på telefonen, och då ser det ut som att ingenting hände. Sätt den här som ref, så rullas beskedet fram när det kommer. */
export const synligt = (e: HTMLElement | null) => e?.scrollIntoView({ block: "nearest" });
