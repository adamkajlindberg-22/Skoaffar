export async function oppnaKassa(url: string, _klart: () => void, _betald: () => Promise<boolean>): Promise<void> {
  if (url.startsWith("https://")) window.open(url, "_blank", "noopener");
}
