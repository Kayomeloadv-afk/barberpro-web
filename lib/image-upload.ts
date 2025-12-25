import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform, Alert } from 'react-native';

// Diretório para salvar imagens localmente
const IMAGE_DIR = FileSystem.documentDirectory + 'images/';

// Garantir que o diretório existe
async function ensureImageDir() {
  const dirInfo = await FileSystem.getInfoAsync(IMAGE_DIR);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(IMAGE_DIR, { intermediates: true });
  }
}

// Solicitar permissões de câmera e galeria
export async function requestPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return true;
  }

  const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
  const { status: mediaStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (cameraStatus !== 'granted' || mediaStatus !== 'granted') {
    Alert.alert(
      'Permissão Necessária',
      'Precisamos de acesso à câmera e galeria para adicionar fotos.'
    );
    return false;
  }

  return true;
}

// Opções de origem da imagem
export type ImageSource = 'camera' | 'gallery';

// Selecionar imagem da câmera ou galeria
export async function pickImage(source: ImageSource): Promise<string | null> {
  const hasPermission = await requestPermissions();
  if (!hasPermission) return null;

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  };

  let result: ImagePicker.ImagePickerResult;

  if (source === 'camera') {
    result = await ImagePicker.launchCameraAsync(options);
  } else {
    result = await ImagePicker.launchImageLibraryAsync(options);
  }

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  
  // Na web, retornar a URI diretamente
  if (Platform.OS === 'web') {
    return asset.uri;
  }

  // No mobile, salvar localmente para persistência
  try {
    await ensureImageDir();
    const filename = `img_${Date.now()}.jpg`;
    const destPath = IMAGE_DIR + filename;
    
    await FileSystem.copyAsync({
      from: asset.uri,
      to: destPath,
    });

    return destPath;
  } catch (error) {
    console.error('Erro ao salvar imagem:', error);
    return asset.uri; // Fallback para URI original
  }
}

// Mostrar opções de seleção de imagem
export function showImagePickerOptions(
  onSelect: (source: ImageSource) => void,
  onCancel?: () => void
) {
  Alert.alert(
    'Adicionar Foto',
    'Escolha a origem da imagem',
    [
      {
        text: 'Câmera',
        onPress: () => onSelect('camera'),
      },
      {
        text: 'Galeria',
        onPress: () => onSelect('gallery'),
      },
      {
        text: 'Cancelar',
        style: 'cancel',
        onPress: onCancel,
      },
    ]
  );
}

// Deletar imagem local
export async function deleteLocalImage(uri: string): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  
  try {
    if (uri.startsWith(IMAGE_DIR)) {
      await FileSystem.deleteAsync(uri, { idempotent: true });
    }
    return true;
  } catch (error) {
    console.error('Erro ao deletar imagem:', error);
    return false;
  }
}

// Verificar se uma URI de imagem é válida
export async function isValidImageUri(uri: string | undefined): Promise<boolean> {
  if (!uri) return false;
  
  if (Platform.OS === 'web') {
    return uri.startsWith('http') || uri.startsWith('data:') || uri.startsWith('blob:');
  }

  try {
    const info = await FileSystem.getInfoAsync(uri);
    return info.exists;
  } catch {
    return false;
  }
}

// Componente helper para exibir imagem com placeholder
export function getImageSource(uri: string | undefined, placeholder?: string) {
  if (uri) {
    return { uri };
  }
  return placeholder ? { uri: placeholder } : null;
}
