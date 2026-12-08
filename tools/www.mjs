// Copies the built page into www/, the webDir of the Capacitor app (capacitor.config.json). No dependencies.
import { mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
mkdirSync(join(root, 'www'), { recursive: true });
copyFileSync(join(root, 'index.html'), join(root, 'www/index.html'));
console.log('www/index.html copied');
