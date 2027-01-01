import "server-only";

/** Kakorna skickas bara över https. Undantaget är en provkörning på den egna datorn: där slänger Safari och telefonerna dem annars. */
export const baraHttps = process.env.NODE_ENV === "production" && !/^http:\/\/localhost(:\d+)?$/.test(process.env.KARDUA_ADRESS ?? "");
