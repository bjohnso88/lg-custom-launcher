// Assembles build/ = dist/ + appinfo.json + icons: the folder ares-package turns into an .ipk.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const appinfo = JSON.parse(readFileSync('appinfo.json', 'utf8'));
appinfo.version = pkg.version; // package.json is the single source of the version

rmSync('build', { recursive: true, force: true });
mkdirSync('build');
cpSync('dist', 'build', { recursive: true });
cpSync('assets/icon.png', 'build/icon.png');
cpSync('assets/largeIcon.png', 'build/largeIcon.png');
writeFileSync('build/appinfo.json', JSON.stringify(appinfo, null, 2) + '\n');
console.log(`staged build/ for ${appinfo.id} ${appinfo.version}`);
