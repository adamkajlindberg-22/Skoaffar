import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { SKOMARKE } from "@/lib/butik";
import { arFranShopify } from "@/lib/server/signatur";

export const runtime = "nodejs";

/** Shopify hör av sig när en sko läggs till, ändras, tas bort eller får nytt lager. Då hämtas skorna om direkt. */
export async function POST(req: Request) {
  const hemlighet = process.env.SHOPIFY_WEBHOOKHEMLIGHET;
  if (!hemlighet) return NextResponse.json({ fel: "stangt" }, { status: 503 });
  if (Number(req.headers.get("content-length") ?? 0) > 2_000_000) return NextResponse.json({ fel: "stort" }, { status: 413 });
  const kropp = Buffer.from(await req.arrayBuffer());
  if (!arFranShopify(kropp, req.headers.get("x-shopify-hmac-sha256"), hemlighet)) return NextResponse.json({ fel: "signatur" }, { status: 401 });
  if (/^(products|inventory_levels|collections)\//.test(req.headers.get("x-shopify-topic") ?? "")) revalidateTag(SKOMARKE, { expire: 0 });
  return NextResponse.json({ ok: true });
}
