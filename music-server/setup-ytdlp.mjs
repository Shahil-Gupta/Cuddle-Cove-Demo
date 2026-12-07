import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const binDir = path.join(__dirname, 'bin');

const isWindows = process.platform === 'win32';
const binaryName = isWindows ? 'yt-dlp.exe' : 'yt-dlp';
const targetPath = path.join(binDir, binaryName);
const downloadUrl = isWindows
  ? 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe'
  : 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp';

async function main() {
  fs.mkdirSync(binDir, { recursive: true });
  console.log(`Downloading ${binaryName} from ${downloadUrl}...`);

  const res = await fetch(downloadUrl, { redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`Download failed with HTTP ${res.status} ${res.statusText}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  fs.writeFileSync(targetPath, Buffer.from(arrayBuffer));

  if (!isWindows) {
    fs.chmodSync(targetPath, 0o755);
  }

  console.log(`Saved ${binaryName} to ${targetPath}`);
}

main().catch((err) => {
  console.error('Failed to download yt-dlp:', err);
  process.exit(1);
});
