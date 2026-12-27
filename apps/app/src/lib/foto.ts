import { File, Paths } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { nyttId } from "./kund";

export interface Valtfoto { uri: string; bredd: number; hojd: number }

const STORSTA_SIDA = 1600;
const val: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1, exif: false };

/** Ritar om bilden till högst 1600 punkter. Då går den fort att skicka, och plats och tid följer inte med. */
async function krymp(r: ImagePicker.ImagePickerResult): Promise<Valtfoto | null> {
  const a = r.canceled ? null : r.assets[0];
  if (!a) return null;
  const arbete = ImageManipulator.manipulate(a.uri);
  if (Math.max(a.width, a.height) > STORSTA_SIDA) arbete.resize(a.width >= a.height ? { width: STORSTA_SIDA } : { height: STORSTA_SIDA });
  const ritad = await arbete.renderAsync();
  const { uri, width, height } = await ritad.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  return { uri, bredd: width, hojd: height };
}

/** Telefonens egen bildväljare. Appen ser bara bilden kunden pekar på och behöver inget lov till biblioteket. */
export const valjFoto = async () => krymp(await ImagePicker.launchImageLibraryAsync(val));

export async function taFoto(): Promise<Valtfoto | null | "nekad"> {
  const { granted } = await ImagePicker.requestCameraPermissionsAsync();
  return granted ? krymp(await ImagePicker.launchCameraAsync(val)) : "nekad";
}

/** Flyttar bilden från telefonens tillfälliga mapp till appens egen, annars städas den bort. */
export async function sparaFoto({ uri }: Valtfoto): Promise<string> {
  if (process.env.EXPO_OS === "web") return uri;
  const namn = `sko-${nyttId()}.jpg`;
  await new File(uri).copy(new File(Paths.document, namn));
  return namn;
}

/* Bara filnamnet sparas: hela sökvägen ändras varje gång appen uppdateras på iPhone. */
export const fotoUri = (namn: string): string => (process.env.EXPO_OS === "web" ? namn : new File(Paths.document, namn).uri);

export function taBortFoto(namn: string | null): void {
  if (!namn || process.env.EXPO_OS === "web") return;
  try {
    const fil = new File(Paths.document, namn);
    if (fil.exists) fil.delete();
  } catch {}
}
