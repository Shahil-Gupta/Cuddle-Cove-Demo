declare const process: any;

/**
 * Centralized Environment Configuration Manager
 * Safely reads environment variables with fallbacks.
 */

export const ENV = {
  CLOUDINARY_CLOUD_NAME:
    (typeof process !== 'undefined' && process?.env?.CLOUDINARY_CLOUD_NAME) || '',
  CLOUDINARY_UPLOAD_PRESET:
    (typeof process !== 'undefined' && process?.env?.CLOUDINARY_UPLOAD_PRESET) || '',
  DEFAULT_MUSIC_SERVER_URL:
    (typeof process !== 'undefined' && process?.env?.MUSIC_SERVER_URL) || 'http://127.0.0.1:8787',
};

export default ENV;
