import { Column, Spacer, Text } from "@expo/ui/jetpack-compose";
import { background, cornerRadius, fillMaxSize, height, openURL, paddingAll } from "@expo/ui/jetpack-compose/modifiers";
import { createWidget, type Widget } from "expo-widgets";
import { t } from "@/lib/texter";
import type { Widgettext } from "./typer";

/* Widgeten körs för sig själv, utan resten av appen. Därför står färgerna utskrivna här: kalk, natt och dis ur @kardua/design. */
function Vy({ dag, rubrik, rad }: Widgettext) {
  "widget";
  return (
    <Column modifiers={[fillMaxSize(), background("#F6F7F5"), cornerRadius(6), openURL("kardua://hyllan/dagens"), paddingAll(16)]}>
      <Text color="#4A5474" style={{ fontSize: 14, fontWeight: "500" }}>{dag}</Text>
      <Spacer modifiers={[height(6)]} />
      <Text color="#050F33" maxLines={3} style={{ fontSize: 22, fontWeight: "600" }}>{rubrik}</Text>
      <Spacer modifiers={[height(8)]} />
      <Text color="#4A5474" maxLines={2} style={{ fontSize: 14 }}>{rad}</Text>
    </Column>
  );
}

export const DagensSkor: Widget<Widgettext> | null = createWidget<Widgettext>("DagensSkor", Vy, { dag: t("dagens.titel"), rubrik: t("app.widget.oppna"), rad: "" });
