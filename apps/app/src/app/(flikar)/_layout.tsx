import { TabList, Tabs, TabSlot, TabTrigger } from "expo-router/ui";
import { Flik, flikar, Flikrad } from "@/komponenter/Flikrad";

/* Flikarna måste ligga direkt i TabList, annars hittar routern dem inte. */
export default function Flikar() {
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <TabList asChild>
        <Flikrad>
          {flikar.map((f) => <TabTrigger key={f.namn} name={f.namn} href={f.vag} asChild><Flik ikon={f.ikon} text={f.text} /></TabTrigger>)}
        </Flikrad>
      </TabList>
    </Tabs>
  );
}
