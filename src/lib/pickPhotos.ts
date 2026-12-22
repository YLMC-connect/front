import * as ImagePicker from "expo-image-picker";
import { Alert } from "react-native";

/** 앨범에서 사진을 최대 `limit` 장 고른다. 권한이 없으면 안내하고, 고르지 않으면 빈 목록. */
export async function pickPhotos(
  limit: number,
  { multiple = true }: { multiple?: boolean } = {},
): Promise<string[]> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    Alert.alert(
      "사진 접근 권한이 필요해요",
      "사진을 첨부하려면 갤러리 접근을 허용해주세요.",
    );
    return [];
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    allowsMultipleSelection: multiple,
    mediaTypes: ["images"],
    // quality 는 기본값(1)으로 둔다. 압축은 업로드 직전 resizeImageForUpload 가 한 번만 한다
    selectionLimit: Math.max(1, limit),
  });
  if (result.canceled) return [];
  return result.assets.map((asset) => asset.uri).filter(Boolean);
}
