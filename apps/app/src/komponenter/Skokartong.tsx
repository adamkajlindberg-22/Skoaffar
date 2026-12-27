import Svg, { Path, Rect } from "react-native-svg";
import { useLjus } from "./Ljus";

/** En skokartong för skor utan foto, så att platsen på hyllan aldrig gapar tom. Står med botten mot hyllplanet. */
export function Skokartong({ bredd, hojd }: { bredd: number; hojd: number }) {
  const ljus = useLjus();
  const b = Math.min(bredd * 0.7, hojd * 1.45);
  return (
    <Svg width={b} height={b * 0.52} viewBox="0 0 200 104" aria-hidden>
      <Path d="M8 28H192V104H8Z" fill={ljus.kant} />
      <Path d="M0 0H200V30H0Z" fill={ljus.tyst} />
      <Rect x={26} y={48} width={64} height={36} rx={2} fill={ljus.botten} />
      <Path d="M36 60H80M36 72H64" stroke={ljus.tyst} strokeWidth={4} />
    </Svg>
  );
}
