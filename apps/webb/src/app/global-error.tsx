"use client";

import { useEffect, useState } from "react";
import { laddaOm, nodtext } from "@/lib/nodtext";
import "./globals.css";

/** Sista utvägen, när inte ens sidans ram gick att ladda. */
export default function Fel({ error }: { error: unknown }) {
  const [sprak, sattSprak] = useState<"sv" | "en">("sv");
  useEffect(() => {
    if (location.pathname.startsWith("/en")) sattSprak("en");
    laddaOm(error);
  }, [error]);
  const t = nodtext[sprak];
  return (
    <html lang={sprak}>
      <body>
        <title>Kardua</title>
        <main className="innehall" role="alert" style={{ minHeight: "100vh", display: "grid", gap: 20, alignContent: "center", justifyItems: "start" }}>
          <h1 className="rubrik">{t.trassel}</h1>
          <p className="ingress">{t.trasselText}</p>
          <button type="button" className="knapp" onClick={() => location.reload()}>{t.forsokIgen}</button>
        </main>
      </body>
    </html>
  );
}
