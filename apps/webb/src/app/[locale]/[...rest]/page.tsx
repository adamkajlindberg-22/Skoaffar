import { setRequestLocale } from "next-intl/server";
import Finnsinte from "../not-found";

/** Adresser som inte finns. Proxyn har redan svarat 404, så sidan kan komma färdig från servern. */
export default async function Resten({ params }: PageProps<"/[locale]/[...rest]">) {
  setRequestLocale((await params).locale as "sv");
  return <Finnsinte />;
}
