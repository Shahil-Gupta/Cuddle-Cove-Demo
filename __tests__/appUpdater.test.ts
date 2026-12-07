import {
  getDirectApkDownloadUrl,
  isLikelyApkBase64Header,
  isLikelyApkFileHeader,
  parseVersionToNumber,
  pickBestApkAsset,
} from '../src/utils/appUpdater';

describe('appUpdater helpers', () => {
  test('orders semver versions including letter suffixes', () => {
    expect(parseVersionToNumber('1.3.2e')).toBeGreaterThan(parseVersionToNumber('v1.3.2d'));
    expect(parseVersionToNumber('v1.3.2d')).toBeGreaterThan(parseVersionToNumber('1.3.2b'));
    expect(parseVersionToNumber('1.3.3')).toBeGreaterThan(parseVersionToNumber('1.3.2z'));
    expect(parseVersionToNumber('2.0.0')).toBeGreaterThan(parseVersionToNumber('1.9.9z'));
  });

  test('picks arm64 apk over universal or generic apk', () => {
    const picked = pickBestApkAsset([
      { name: 'app-universal-v1.3.2d-releases.apk', browser_download_url: 'https://github.com/u.apk' },
      { name: 'app-arm64-v8a-v1.3.2d-releases.apk', browser_download_url: 'https://github.com/a.apk' },
    ]);
    expect(picked?.browser_download_url).toBe('https://github.com/a.apk');
  });

  test('falls back to universal or any apk when arm64 is absent', () => {
    const universal = pickBestApkAsset([
      { name: 'notes.txt', browser_download_url: 'https://github.com/notes.txt' },
      { name: 'app-universal.apk', browser_download_url: 'https://github.com/u.apk' },
    ]);
    expect(universal?.browser_download_url).toBe('https://github.com/u.apk');
  });

  test('matches device supportedAbis before falling back', () => {
    const assets = [
      { name: 'app-arm64-v8a-v1.3.2s-releases.apk', browser_download_url: 'https://github.com/arm64.apk' },
      { name: 'app-x86_64-v1.3.2s-releases.apk', browser_download_url: 'https://github.com/x86_64.apk' },
    ];
    expect(pickBestApkAsset(assets, ['x86_64'])?.browser_download_url).toBe('https://github.com/x86_64.apk');
    expect(pickBestApkAsset(assets, ['arm64-v8a', 'armeabi-v7a'])?.browser_download_url).toBe(
      'https://github.com/arm64.apk',
    );
  });

  test('preserves GitHub URLs and converts Google Drive links to direct usercontent download', () => {
    const gh = 'https://github.com/Shahil-Gupta/release_apk_file/releases/download/v1.3.2d/app-arm64.apk';
    expect(getDirectApkDownloadUrl(gh)).toBe(gh);

    const drive = 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view?usp=sharing';
    expect(getDirectApkDownloadUrl(drive)).toBe(
      'https://drive.usercontent.google.com/download?id=1AbCdEfGhIjKlMnOpQrStUvWxYz&export=download&confirm=t',
    );
  });

  test('validates APK PK zip magic bytes and rejects HTML pages', () => {
    expect(isLikelyApkFileHeader('PK\x03\x04\x14\x00')).toBe(true);
    expect(isLikelyApkFileHeader('PK\x03\x04\x00\x00\x86\x09')).toBe(true);
    expect(isLikelyApkFileHeader('<!DOCTYPE html><html>...')).toBe(false);
    expect(isLikelyApkFileHeader('<html><body>Error</body></html>')).toBe(false);
    expect(isLikelyApkFileHeader('')).toBe(false);
  });

  test('validates base64-encoded APK header bytes and rejects HTML', () => {
    // Base64 of actual APK header starting with 50 4B 03 04 00 00 00 00 08 00 ...
    expect(isLikelyApkBase64Header('UEsDBAAAAAAI')).toBe(true);
    expect(isLikelyApkBase64Header('UEsFBgAAAAAA')).toBe(true);
    expect(isLikelyApkBase64Header('PCFET0NUWVBF')).toBe(false); // <!DOCTYPE
    expect(isLikelyApkBase64Header('PGh0bWw+')).toBe(false); // <html>
    expect(isLikelyApkBase64Header('')).toBe(false);
  });
});
