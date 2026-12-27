export async function oppnaKassa(url: string, _: () => void): Promise<void> {
  if (url.startsWith("https://")) window.open(url, "_blank", "noopener");
}
