/** Uppgifter som lagen kräver och som bara grundaren kan lämna. Saknas de står det på sidan. */
export const foretag = {
  namn: process.env.KARDUA_BOLAG || null,
  orgnr: process.env.KARDUA_ORGNR || null,
  adress: process.env.KARDUA_POSTADRESS || null,
  mejl: process.env.KARDUA_KUNDMEJL || null,
  telefon: process.env.KARDUA_TELEFON || null,
};
export const foretagKlart = Boolean(foretag.namn && foretag.orgnr && foretag.adress && foretag.mejl && foretag.telefon);
