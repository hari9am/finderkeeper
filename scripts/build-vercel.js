import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const isWindows = process.platform === 'win32';

function run(cmd) {
  console.log(`Running: ${cmd}`);
  execSync(cmd, { stdio: 'inherit' });
}

// 1. Build the frontend
run('npx vite build');

// 2. Build the server
// Note: We use --outfile=dist/server.js to match what api/index.ts expects
run('npx esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outfile=dist/server.js --external:@rollup/* --external:vite --external:./vite');

// 3. Prepare public directory for Vercel
// Vercel serves the 'public' directory as static assets by default
if (fs.existsSync('public')) {
  fs.rmSync('public', { recursive: true, force: true });
}
fs.mkdirSync('public', { recursive: true });

// Copy all files from dist/public to public
// We use a recursive copy that works on both Windows and Linux
const copyRecursiveSync = function(src, dest) {
  const exists = fs.existsSync(src);
  const stats = exists && fs.statSync(src);
  const isDirectory = exists && stats.isDirectory();
  if (isDirectory) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest);
    }
    fs.readdirSync(src).forEach(function(childItemName) {
      copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
    });
  } else {
    fs.copyFileSync(src, dest);
  }
};

console.log('Copying static assets to public...');
copyRecursiveSync('dist/public', 'public');

console.log('✅ Build complete! Static assets are in public/');
