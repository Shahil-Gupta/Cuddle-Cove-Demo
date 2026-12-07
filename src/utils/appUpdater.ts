import { NativeModules, Platform } from 'react-native';

export interface InstalledAppVersion {
  versionName: string;
  versionCode: number;
  supportedAbis?: string[];
}

export interface GitHubReleaseAsset {
  name?: string;
  browser_download_url?: string;
}

export interface ApkVerificationResult {
  valid: boolean;
  reason?: string;
  versionName?: string;
  versionCode?: number;
}

type NativeApkInstaller = {
  getAppVersion?: () => Promise<{
    versionName?: string;
    versionCode?: number;
    supportedAbis?: string[];
  }>;
  verifyApkFile?: (filePath: string) => Promise<ApkVerificationResult>;
  canInstallPackages?: () => Promise<boolean>;
  openInstallPermissionSettings?: () => Promise<boolean>;
  installApk?: (filePath: string) => Promise<{ status?: string }>;
};

const nativeInstaller: NativeApkInstaller | undefined =
  Platform.OS === 'android' ? NativeModules.ApkInstallerModule : undefined;

export const normalizeVersionLabel = (raw: string): string =>
  (raw || '').replace(/^v/i, '').trim();

/**
 * Converts version names like "1.3.2d", "v1.3.2e", "1.4.0" into a comparable integer.
 */
export const parseVersionToNumber = (vName: string): number => {
  const clean = normalizeVersionLabel(vName);
  const match = clean.match(/^(\d+)(?:\.(\d+))?(?:\.(\d+))?([a-zA-Z])?/);
  if (!match) return 0;

  const major = parseInt(match[1], 10) || 0;
  const minor = parseInt(match[2] || '0', 10) || 0;
  const patch = parseInt(match[3] || '0', 10) || 0;
  const suffixChar = match[4] ? match[4].toLowerCase().charCodeAt(0) - 96 : 0;
  const clampedSuffix = suffixChar >= 1 && suffixChar <= 26 ? suffixChar : 0;

  return major * 1_000_000 + minor * 10_000 + patch * 100 + clampedSuffix;
};

export const pickBestApkAsset = (
  assets: GitHubReleaseAsset[] = [],
  supportedAbis: string[] = [],
): GitHubReleaseAsset | null => {
  if (!Array.isArray(assets) || assets.length === 0) return null;
  const apkAssets = assets.filter((a) => a.name?.toLowerCase().endsWith('.apk'));
  if (apkAssets.length === 0) return null;

  for (const abi of supportedAbis) {
    const cleanAbi = (abi || '').toLowerCase().trim();
    if (!cleanAbi) continue;
    const exactMatch = apkAssets.find((a) => a.name?.toLowerCase().includes(cleanAbi));
    if (exactMatch) return exactMatch;
    if (cleanAbi === 'arm64-v8a') {
      const arm64Fallback = apkAssets.find((a) => a.name?.toLowerCase().includes('arm64'));
      if (arm64Fallback) return arm64Fallback;
    }
  }

  const arm64Apk = apkAssets.find((a) => a.name?.toLowerCase().includes('arm64'));
  const universalApk = apkAssets.find((a) => a.name?.toLowerCase().includes('universal'));
  return arm64Apk || universalApk || apkAssets[0] || null;
};

export const getDirectApkDownloadUrl = (url: string): string => {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  if (trimmed.includes('drive.google.com') || trimmed.includes('docs.google.com')) {
    const fileMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/id=([a-zA-Z0-9_-]+)/);
    if (fileMatch && fileMatch[1]) {
      return `https://drive.usercontent.google.com/download?id=${fileMatch[1]}&export=download&confirm=t`;
    }
  }
  return trimmed;
};

export const isLikelyApkFileHeader = (headerText: string): boolean => {
  if (!headerText) return false;
  const trimmed = headerText.trimStart();
  if (
    trimmed.startsWith('<!DOCTYPE') ||
    trimmed.startsWith('<html') ||
    trimmed.startsWith('<HTML')
  ) {
    return false;
  }
  return headerText.startsWith('PK');
};

/**
 * Validates the first bytes of a downloaded APK when read as base64
 * (avoids UTF-8 decoding failures on binary ZIP header bytes).
 */
export const isLikelyApkBase64Header = (base64Header: string): boolean => {
  if (!base64Header) return false;
  const clean = base64Header.trim();
  // 'PK' = 0x50 0x4B -> top 12 bits are 010100 000100 ('U', 'E'), next 4 bits 1011 ('s'..'v')
  return /^UE[s-v]/.test(clean);
};

export const getInstalledAppVersion = async (
  fallback: InstalledAppVersion,
): Promise<InstalledAppVersion> => {
  if (!nativeInstaller?.getAppVersion) return fallback;
  try {
    const info = await nativeInstaller.getAppVersion();
    const versionName = normalizeVersionLabel(info?.versionName || '') || fallback.versionName;
    const versionCode =
      typeof info?.versionCode === 'number' && info.versionCode > 0
        ? info.versionCode
        : fallback.versionCode;
    const supportedAbis = Array.isArray(info?.supportedAbis) ? info.supportedAbis : undefined;
    return { versionName, versionCode, supportedAbis };
  } catch {
    return fallback;
  }
};

export const verifyDownloadedApk = async (
  filePath: string,
): Promise<ApkVerificationResult> => {
  if (!nativeInstaller?.verifyApkFile) {
    return { valid: true };
  }
  try {
    return await nativeInstaller.verifyApkFile(filePath);
  } catch (e: any) {
    return { valid: false, reason: e?.message || 'Could not verify downloaded APK.' };
  }
};

export const canInstallApkPackages = async (): Promise<boolean> => {
  if (!nativeInstaller?.canInstallPackages) return false;
  try {
    return await nativeInstaller.canInstallPackages();
  } catch {
    return false;
  }
};

export const openInstallPermissionSettings = async (): Promise<boolean> => {
  if (!nativeInstaller?.openInstallPermissionSettings) return false;
  return nativeInstaller.openInstallPermissionSettings();
};

export const installDownloadedApk = async (
  filePath: string,
): Promise<'STARTED' | 'PERMISSION_REQUIRED'> => {
  if (!nativeInstaller?.installApk) {
    throw new Error('In-app APK installer is unavailable on this build.');
  }
  const res = await nativeInstaller.installApk(filePath);
  return res?.status === 'PERMISSION_REQUIRED' ? 'PERMISSION_REQUIRED' : 'STARTED';
};
