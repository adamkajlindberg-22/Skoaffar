/**
 * Ett foto från telefonen, rättvänt. Äldre Safari känner inte till valet "from-image" och säger nej till hela anropet.
 * Då läses fotot som en vanlig bild, som alltid vänds rätt, och ritas av.
 */
export async function lasBild(fil: Blob): Promise<ImageBitmap> {
  try { return await createImageBitmap(fil, { imageOrientation: "from-image" }); } catch { /* prova den andra vägen */ }
  const adress = URL.createObjectURL(fil);
  try {
    const img = new Image();
    img.src = adress;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    c.getContext("2d")!.drawImage(img, 0, 0);
    return await createImageBitmap(c);
  } finally {
    URL.revokeObjectURL(adress);
  }
}
