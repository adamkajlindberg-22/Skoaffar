import { Spacer, Text, VStack } from "@expo/ui/swift-ui";
import { containerBackground, font, foregroundStyle, frame, lineLimit, widgetURL } from "@expo/ui/swift-ui/modifiers";
import { createWidget, type Widget, type WidgetEnvironment } from "expo-widgets";
import { t } from "@/lib/texter";
import type { Widgettext } from "./typer";

/* Widgeten körs för sig själv, utan resten av appen. Därför står färgerna utskrivna här: kalk, natt och dis ur @kardua/design. */
function Vy({ dag, rubrik, rad }: Widgettext, { widgetFamily }: WidgetEnvironment) {
  "widget";
  const liten = widgetFamily === "systemSmall";
  return (
    <VStack alignment="leading" spacing={6} modifiers={[frame({ maxWidth: 1000, maxHeight: 1000, alignment: "topLeading" }), containerBackground("#F6F7F5", "widget"), widgetURL("kardua://hyllan/dagens")]}>
      <Text modifiers={[font({ size: 14, weight: "medium" }), foregroundStyle("#4A5474")]}>{dag}</Text>
      <Text modifiers={[font({ size: liten ? 19 : 26, weight: "semibold" }), foregroundStyle("#050F33"), lineLimit(liten ? 4 : 2)]}>{rubrik}</Text>
      <Spacer />
      {rad && !liten ? <Text modifiers={[font({ size: 14 }), foregroundStyle("#4A5474"), lineLimit(2)]}>{rad}</Text> : null}
    </VStack>
  );
}

export const DagensSkor: Widget<Widgettext> | null = createWidget<Widgettext>("DagensSkor", Vy, { dag: t("dagens.titel"), rubrik: t("app.widget.oppna"), rad: "" });
