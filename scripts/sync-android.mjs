import { copyFileSync, cpSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const android = resolve(root, 'fitquest-android');

// The Android project keeps a web copy because its Gradle build expects
// node_modules and dist inside fitquest-android. Keep that copy in sync with
// the main application before every APK build.
for (const dir of ['src', 'public']) {
  rmSync(resolve(android, dir), { recursive: true, force: true });
  cpSync(resolve(root, dir), resolve(android, dir), { recursive: true });
}

for (const file of [
  'index.html',
  'vite.config.ts',
  'tsconfig.json',
  'tsconfig.app.json',
  'tsconfig.node.json',
]) {
  copyFileSync(resolve(root, file), resolve(android, file));
}

console.log('Android web source synced from the main project.');
