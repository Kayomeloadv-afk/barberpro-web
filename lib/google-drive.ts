import AsyncStorage from '@react-native-async-storage/async-storage';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

// Configurações do Google OAuth
const GOOGLE_CLIENT_ID_WEB = ''; // Será configurado via secrets
const GOOGLE_CLIENT_ID_IOS = '';
const GOOGLE_CLIENT_ID_ANDROID = '';

// Scopes necessários para o Google Drive
const SCOPES = [
  'https://www.googleapis.com/auth/drive.file', // Acesso a arquivos criados pelo app
  'https://www.googleapis.com/auth/drive.appdata', // Acesso à pasta de dados do app
];

// Chaves de armazenamento
const GOOGLE_TOKEN_KEY = '@barberpro_google_token';
const GOOGLE_USER_KEY = '@barberpro_google_user';

// Tipos
export interface GoogleUser {
  id: string;
  email: string;
  name: string;
  picture?: string;
}

export interface GoogleTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
}

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  createdTime: string;
  modifiedTime: string;
  size?: string;
}

export interface GoogleDriveSettings {
  enabled: boolean;
  autoSync: boolean;
  lastSyncAt?: string;
  connectedEmail?: string;
}

const DRIVE_SETTINGS_KEY = '@barberpro_drive_settings';

/**
 * Obtém configurações do Google Drive
 */
export async function getDriveSettings(): Promise<GoogleDriveSettings> {
  try {
    const settingsJson = await AsyncStorage.getItem(DRIVE_SETTINGS_KEY);
    if (settingsJson) {
      return JSON.parse(settingsJson);
    }
  } catch (error) {
    console.error('Erro ao carregar configurações do Drive:', error);
  }
  return {
    enabled: false,
    autoSync: false,
  };
}

/**
 * Salva configurações do Google Drive
 */
export async function saveDriveSettings(settings: GoogleDriveSettings): Promise<void> {
  await AsyncStorage.setItem(DRIVE_SETTINGS_KEY, JSON.stringify(settings));
}

/**
 * Obtém tokens salvos
 */
export async function getStoredTokens(): Promise<GoogleTokens | null> {
  try {
    const tokensJson = await AsyncStorage.getItem(GOOGLE_TOKEN_KEY);
    if (tokensJson) {
      const tokens = JSON.parse(tokensJson) as GoogleTokens;
      // Verificar se o token ainda é válido
      if (tokens.expiresAt > Date.now()) {
        return tokens;
      }
      // Token expirado, tentar refresh
      if (tokens.refreshToken) {
        return await refreshAccessToken(tokens.refreshToken);
      }
    }
  } catch (error) {
    console.error('Erro ao obter tokens:', error);
  }
  return null;
}

/**
 * Salva tokens
 */
async function saveTokens(tokens: GoogleTokens): Promise<void> {
  await AsyncStorage.setItem(GOOGLE_TOKEN_KEY, JSON.stringify(tokens));
}

/**
 * Obtém usuário salvo
 */
export async function getStoredUser(): Promise<GoogleUser | null> {
  try {
    const userJson = await AsyncStorage.getItem(GOOGLE_USER_KEY);
    if (userJson) {
      return JSON.parse(userJson);
    }
  } catch (error) {
    console.error('Erro ao obter usuário:', error);
  }
  return null;
}

/**
 * Salva usuário
 */
async function saveUser(user: GoogleUser): Promise<void> {
  await AsyncStorage.setItem(GOOGLE_USER_KEY, JSON.stringify(user));
}

/**
 * Limpa dados de autenticação
 */
export async function clearGoogleAuth(): Promise<void> {
  await AsyncStorage.multiRemove([GOOGLE_TOKEN_KEY, GOOGLE_USER_KEY]);
  const settings = await getDriveSettings();
  await saveDriveSettings({
    ...settings,
    enabled: false,
    connectedEmail: undefined,
  });
}

/**
 * Refresh do access token
 */
async function refreshAccessToken(refreshToken: string): Promise<GoogleTokens | null> {
  try {
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: getClientId(),
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }).toString(),
    });

    if (!response.ok) {
      throw new Error('Falha ao renovar token');
    }

    const data = await response.json();
    const tokens: GoogleTokens = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || refreshToken,
      expiresAt: Date.now() + (data.expires_in * 1000),
    };

    await saveTokens(tokens);
    return tokens;
  } catch (error) {
    console.error('Erro ao renovar token:', error);
    return null;
  }
}

/**
 * Obtém o Client ID correto para a plataforma
 */
function getClientId(): string {
  if (Platform.OS === 'ios') {
    return GOOGLE_CLIENT_ID_IOS || GOOGLE_CLIENT_ID_WEB;
  } else if (Platform.OS === 'android') {
    return GOOGLE_CLIENT_ID_ANDROID || GOOGLE_CLIENT_ID_WEB;
  }
  return GOOGLE_CLIENT_ID_WEB;
}

/**
 * Inicia o fluxo de autenticação com Google
 */
export async function signInWithGoogle(): Promise<{ user: GoogleUser; tokens: GoogleTokens } | null> {
  try {
    WebBrowser.maybeCompleteAuthSession();

    const redirectUri = AuthSession.makeRedirectUri({
      scheme: 'barberpro',
      path: 'oauth/google',
    });

    const discovery = {
      authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenEndpoint: 'https://oauth2.googleapis.com/token',
      revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
    };

    const request = new AuthSession.AuthRequest({
      clientId: getClientId(),
      scopes: SCOPES,
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      usePKCE: true,
      extraParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    });

    const result = await request.promptAsync(discovery);

    if (result.type === 'success' && result.params.code) {
      // Trocar código por tokens
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: getClientId(),
          code: result.params.code,
          code_verifier: request.codeVerifier || '',
          grant_type: 'authorization_code',
          redirect_uri: redirectUri,
        }).toString(),
      });

      if (!tokenResponse.ok) {
        throw new Error('Falha ao obter tokens');
      }

      const tokenData = await tokenResponse.json();
      const tokens: GoogleTokens = {
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token,
        expiresAt: Date.now() + (tokenData.expires_in * 1000),
      };

      // Obter informações do usuário
      const userResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: {
          Authorization: `Bearer ${tokens.accessToken}`,
        },
      });

      if (!userResponse.ok) {
        throw new Error('Falha ao obter dados do usuário');
      }

      const userData = await userResponse.json();
      const user: GoogleUser = {
        id: userData.id,
        email: userData.email,
        name: userData.name,
        picture: userData.picture,
      };

      // Salvar dados
      await saveTokens(tokens);
      await saveUser(user);

      // Atualizar configurações
      const settings = await getDriveSettings();
      await saveDriveSettings({
        ...settings,
        enabled: true,
        connectedEmail: user.email,
      });

      return { user, tokens };
    }

    return null;
  } catch (error) {
    console.error('Erro na autenticação Google:', error);
    return null;
  }
}

/**
 * Verifica se está conectado ao Google Drive
 */
export async function isConnectedToGoogleDrive(): Promise<boolean> {
  const tokens = await getStoredTokens();
  return tokens !== null;
}

// ==================== GOOGLE DRIVE API ====================

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const BACKUP_FOLDER_NAME = 'BarberPro Backups';

/**
 * Obtém ou cria a pasta de backups no Drive
 */
async function getOrCreateBackupFolder(accessToken: string): Promise<string> {
  // Buscar pasta existente
  const searchResponse = await fetch(
    `${DRIVE_API_BASE}/files?q=name='${BACKUP_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false&fields=files(id,name)`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (searchResponse.ok) {
    const searchData = await searchResponse.json();
    if (searchData.files && searchData.files.length > 0) {
      return searchData.files[0].id;
    }
  }

  // Criar nova pasta
  const createResponse = await fetch(`${DRIVE_API_BASE}/files`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: BACKUP_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });

  if (!createResponse.ok) {
    throw new Error('Falha ao criar pasta de backups');
  }

  const createData = await createResponse.json();
  return createData.id;
}

/**
 * Faz upload de um backup para o Google Drive
 */
export async function uploadBackupToDrive(
  backupContent: string,
  fileName: string
): Promise<DriveFile | null> {
  try {
    const tokens = await getStoredTokens();
    if (!tokens) {
      throw new Error('Não conectado ao Google Drive');
    }

    const folderId = await getOrCreateBackupFolder(tokens.accessToken);

    // Criar metadados do arquivo
    const metadata = {
      name: fileName,
      parents: [folderId],
      mimeType: 'application/json',
    };

    // Upload multipart
    const boundary = '-------314159265358979323846';
    const delimiter = `\r\n--${boundary}\r\n`;
    const closeDelimiter = `\r\n--${boundary}--`;

    const multipartRequestBody =
      delimiter +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      JSON.stringify(metadata) +
      delimiter +
      'Content-Type: application/json\r\n\r\n' +
      backupContent +
      closeDelimiter;

    const response = await fetch(
      `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,createdTime,modifiedTime,size`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokens.accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartRequestBody,
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'Falha no upload');
    }

    const fileData = await response.json();

    // Atualizar última sincronização
    const settings = await getDriveSettings();
    await saveDriveSettings({
      ...settings,
      lastSyncAt: new Date().toISOString(),
    });

    return {
      id: fileData.id,
      name: fileData.name,
      mimeType: fileData.mimeType,
      createdTime: fileData.createdTime,
      modifiedTime: fileData.modifiedTime,
      size: fileData.size,
    };
  } catch (error) {
    console.error('Erro ao fazer upload para o Drive:', error);
    return null;
  }
}

/**
 * Lista backups salvos no Google Drive
 */
export async function listDriveBackups(): Promise<DriveFile[]> {
  try {
    const tokens = await getStoredTokens();
    if (!tokens) {
      return [];
    }

    const folderId = await getOrCreateBackupFolder(tokens.accessToken);

    const response = await fetch(
      `${DRIVE_API_BASE}/files?q='${folderId}' in parents and trashed=false&orderBy=createdTime desc&fields=files(id,name,mimeType,createdTime,modifiedTime,size)`,
      {
        headers: {
          Authorization: `Bearer ${tokens.accessToken}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error('Falha ao listar arquivos');
    }

    const data = await response.json();
    return data.files || [];
  } catch (error) {
    console.error('Erro ao listar backups do Drive:', error);
    return [];
  }
}

/**
 * Baixa um backup do Google Drive
 */
export async function downloadBackupFromDrive(fileId: string): Promise<string | null> {
  try {
    const tokens = await getStoredTokens();
    if (!tokens) {
      throw new Error('Não conectado ao Google Drive');
    }

    const response = await fetch(
      `${DRIVE_API_BASE}/files/${fileId}?alt=media`,
      {
        headers: {
          Authorization: `Bearer ${tokens.accessToken}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error('Falha ao baixar arquivo');
    }

    return await response.text();
  } catch (error) {
    console.error('Erro ao baixar backup do Drive:', error);
    return null;
  }
}

/**
 * Exclui um backup do Google Drive
 */
export async function deleteBackupFromDrive(fileId: string): Promise<boolean> {
  try {
    const tokens = await getStoredTokens();
    if (!tokens) {
      throw new Error('Não conectado ao Google Drive');
    }

    const response = await fetch(
      `${DRIVE_API_BASE}/files/${fileId}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${tokens.accessToken}`,
        },
      }
    );

    return response.ok || response.status === 204;
  } catch (error) {
    console.error('Erro ao excluir backup do Drive:', error);
    return false;
  }
}

/**
 * Formata data do Drive para exibição
 */
export function formatDriveDate(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Formata tamanho do arquivo do Drive
 */
export function formatDriveFileSize(sizeStr?: string): string {
  if (!sizeStr) return 'N/A';
  const size = parseInt(sizeStr, 10);
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
