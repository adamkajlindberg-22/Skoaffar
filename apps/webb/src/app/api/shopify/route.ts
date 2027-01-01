import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { kanHamtaOm, SKOMARKE } from "@/lib/butik";
import { sagTill } from "@/lib/server/bevakning";
import { lasKropp } from "@/lib/server/kropp";
import { arFranShopify } from "@/lib/server/signatur";

export const runtime = "nodejs";

/** Shopify hör av sig när en sko läggs till, ändras, tas bort eller får nytt lager. Då hämtas skorna om direkt. */
export async function POST(req: Request) {
  const hemlighet = process.env.SHOPIFY_WEBHOOKHEMLIGHET;
  if (!hemlighet) return NextResponse.json({ fel: "stangt" }, { status: 503 });
  const kropp = await lasKropp(req, 5_000_000);
  if (kropp === "stor") return NextResponse.json({ fel: "stort" }, { status: 413 });
  if (!arFranShopify(kropp, req.headers.get("x-shopify-hmac-sha256"), hemlighet)) return NextResponse.json({ fel: "signatur" }, { status: 401 });
  const amne = req.headers.get("x-shopify-topic") ?? "";
  if (/^(products|variants|inventory_levels|collections)\//.test(amne)) {
    if (!(await kanHamtaOm())) return NextResponse.json({ fel: "shopify" }, { status: 503 });
    revalidateTag(SKOMARKE, { expire: 0 });
  }
  /* Någon kan vänta på storleken. Går ett mejl inte i väg svarar vi med ett fel, och då skickar Shopify samma meddelande igen lite senare. */
  try {
    const { handle, product_id: id } = JSON.parse(kropp.toString("utf8")) as { handle?: string; product_id?: number };
    const kvar = /^products\/(create|update)$/.test(amne) && handle ? await sagTill({ handle }) : amne === "variants/in_stock" && id ? await sagTill({ id: `gid://shopify/Product/${id}` }) : 0;
    if (kvar) return NextResponse.json({ fel: "mejl" }, { status: 503 });
  } catch (e) {
    console.error("bevakning", e instanceof Error ? e.message : e);
    return NextResponse.json({ fel: "bevakning" }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
