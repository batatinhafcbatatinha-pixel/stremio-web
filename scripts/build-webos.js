// Copyright (C) 2017-2026 Smart code 203358507
/* eslint-disable no-console */

// Builds the LG TV (webOS) package of the web app:
//   node scripts/build-webos.js [--skip-build]
// 1. production build of the web app (build/), with the core built for
//    older TV browsers (core-legacy/, see scripts/build-core-legacy.js);
// 2. copy into dist-webos/app with appinfo.json, the icons and webOS.js (the
//    media service bridge WebOsVideo uses), loaded first in index.html;
// 3. if the webOS CLI (ares) is installed, package it as an .ipk.
// Install on a TV in Developer Mode: ares-install -d <tv> dist-webos/*.ipk

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { stripWebOnly } = require('./tv-html');

const ROOT = path.join(__dirname, '..');
const BUILD = path.join(ROOT, 'build');
const OUT = path.join(ROOT, 'dist-webos');
const APP = path.join(OUT, 'app');
const BRIDGE = '<script src="webOS.js"></script>';

const run = (command) => execSync(command, { cwd: ROOT, stdio: 'inherit' });

const hasAres = () => {
    try {
        execSync('ares-package --version', { stdio: 'ignore' });
        return true;
    } catch {
        return false;
    }
};

const injectBridge = (html) => html.includes(BRIDGE) ? html : html.replace(/<head>/i, `<head>\n    ${BRIDGE}`);

const main = () => {
    // LG webOS 22-23 runs Chrome 94: the core without reference types (core-legacy/).
    const legacyCore = path.join(ROOT, 'core-legacy');
    if (!fs.existsSync(path.join(legacyCore, 'stremio_core_web_bg.wasm'))) {
        throw new Error('core-legacy/ not found: run node scripts/build-core-legacy.js first (older LG TVs need it)');
    }
    if (!process.argv.includes('--skip-build')) {
        execSync('node node_modules/webpack/bin/webpack.js --mode production', { cwd: ROOT, stdio: 'inherit', env: { ...process.env, CORE_WEB_DIR: legacyCore, LEGACY_CSS: '1' } });
    }
    if (!fs.existsSync(path.join(BUILD, 'index.html'))) throw new Error('build/index.html not found: run without --skip-build');

    fs.rmSync(OUT, { recursive: true, force: true });
    fs.cpSync(BUILD, APP, { recursive: true });
    fs.rmSync(path.join(APP, 'screenshots'), { recursive: true, force: true });
    fs.rmSync(path.join(APP, 'images', 'splash'), { recursive: true, force: true });
    for (const file of fs.readdirSync(APP, { recursive: true })) {
        if (String(file).endsWith('.map')) fs.rmSync(path.join(APP, String(file)));
    }
    const index = path.join(APP, 'index.html');
    fs.writeFileSync(index, injectBridge(stripWebOnly(fs.readFileSync(index, 'utf8'))));
    fs.copyFileSync(path.join(ROOT, 'webos', 'webOS.js'), path.join(APP, 'webOS.js'));
    fs.copyFileSync(path.join(ROOT, 'webos', 'appinfo.json'), path.join(APP, 'appinfo.json'));
    fs.copyFileSync(path.join(ROOT, 'assets', 'images', 'icon_512x512.png'), path.join(APP, 'largeIcon.png'));
    fs.copyFileSync(path.join(ROOT, 'assets', 'images', 'icon_512x512.png'), path.join(APP, 'icon.png'));
    console.log(`webOS app ready in ${path.relative(ROOT, APP)}`);

    if (!hasAres()) {
        console.log('webOS CLI not found: npm install -g @webos-tools/cli, then run again to get the .ipk.');
        return;
    }
    run(`ares-package --no-minify -o "${OUT}" "${APP}"`);
};

if (require.main === module) {
    try {
        main();
    } catch (error) {
        console.error(error.message);
        process.exit(1);
    }
}

module.exports = { injectBridge };
