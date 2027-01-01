import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useEffect } from "react";

interface Navigering { addListener: (handelse: "removed", f: (e: { data: { action: { type: string } } }) => void) => () => void }

/**
 * Den som kom från Fråga eller korgen kommer tillbaka dit, med knappen, ett svep och Androids bakåtknapp.
 * Ett verktyg som öppnades från Fråga ligger i en annan flik än svaret, och korgen stängdes när skon öppnades.
 */
export function useVagTillbaka() {
  const navigering = useNavigation<Navigering>();
  const router = useRouter();
  const { fran } = useLocalSearchParams<{ fran?: string }>();
  useEffect(() => {
    if (fran !== "fraga" && fran !== "korg") return;
    const sluta = navigering.addListener("removed", (e) => {
      if (e.data.action.type !== "GO_BACK" && e.data.action.type !== "POP") return;
      setTimeout(() => (fran === "fraga" ? router.navigate("/fraga") : router.push("/korg")), 0);
    });
    /* Beskedet kommer just efter att sidan har städats undan. */
    return () => queueMicrotask(sluta);
  }, [navigering, router, fran]);
}
