// Copyright (C) 2017-2026 Smart code 203358507
/* eslint-disable no-console */

// Builds the Samsung TV (Tizen) package of the web app:
//   node scripts/build-tizen.js [--skip-build] [--profile <certificate profile>]
// 1. production build of the web app (build/);
// 2. copy into dist-tizen/app with config.xml and the icon, and load the
//    Samsung TV APIs (webapis.js: AVPlay player, voice) in index.html;
// 3. if the Tizen CLI is installed, sign and package it as a .wgt.

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { stripWebOnly } = require('./tv-html');

const ROOT = path.join(__dirname, '..');
const BUILD = path.join(ROOT, 'build');
const OUT = path.join(ROOT, 'dist-tizen');
const APP = path.join(OUT, 'app');
const WEBAPIS = '<script src="$WEBAPIS/webapis/webapis.js"></script>';

const args = process.argv.slice(2);
const skipBuild = args.includes('--skip-build');
const profileIndex = args.indexOf('--profile');
const profile = profileIndex !== -1 ? args[profileIndex + 1] : process.env.TIZEN_PROFILE;

const run = (command, cwd = ROOT) => execSync(command, { cwd, stdio: 'inherit' });

const works = (command) => {
    try {
        execSync(command, { stdio: 'ignore' });
        return true;
    } catch {
        return false;
    }
};

// Tizen Studio 6 ships `tz` (tools/tizen-core) instead of the old `tizen` CLI.
const findTz = () => {
    const exe = process.platform === 'win32' ? 'tz.exe' : 'tz';
    const candidates = [
        process.env.TIZEN_STUDIO && path.join(process.env.TIZEN_STUDIO, 'tools', 'tizen-core', exe),
        process.platform === 'win32' ? 'C:\\tizen-studio\\tools\\tizen-core\\tz.exe' : path.join(require('os').homedir(), 'tizen-studio', 'tools', 'tizen-core', 'tz'),
    ].filter(Boolean);
    const found = candidates.find((candidate) => fs.existsSync(candidate));
    if (found) return `"${found}"`;
    return works('tz --version') ? 'tz' : null;
};

// Zip of the app folder with the files at the root (what `tz pack` re-signs).
const zipApp = (target) => {
    fs.rmSync(target, { force: true });
    const entries = fs.readdirSync(APP).map((entry) => `"${entry}"`).join(' ');
    if (process.platform === 'linux') {
        run(`zip -qr "${target}" ${entries}`, APP);
    } else {
        // bsdtar (Windows 10+, macOS) picks the zip format from the extension with -a.
        // On Windows, by full path: Git Bash's GNU tar may come first in PATH.
        const tar = process.platform === 'win32' ? `"${path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe')}"` : 'tar';
        const zip = `${target}.zip`;
        run(`${tar} -a -c -f "${zip}" ${entries}`, APP);
        fs.renameSync(zip, target);
    }
};

// Loads webapis.js before the app scripts (it only exists on the TV).
const injectWebapis = (html) => html.includes('$WEBAPIS') ? html : html.replace(/<head>/i, `<head>\n    ${WEBAPIS}`);

const main = () => {
    // Tizen apps run from file:// (fetch cannot read the .wasm there) and Samsung
    // TVs up to 2022 have browsers older than Chrome 96: the TV core (core-legacy/,
    // same as LG) reads the .wasm by XHR and has no reference types.
    const legacyCore = path.join(ROOT, 'core-legacy');
    if (!fs.existsSync(path.join(legacyCore, 'stremio_core_web_bg.wasm'))) {
        throw new Error('core-legacy/ not found: run node scripts/build-core-legacy.js first (see scripts/build-webos.js)');
    }
    if (!skipBuild) execSync('node node_modules/webpack/bin/webpack.js --mode production', { cwd: ROOT, stdio: 'inherit', env: { ...process.env, CORE_WEB_DIR: legacyCore, LEGACY_CSS: '1' } });
    if (!fs.existsSync(path.join(BUILD, 'index.html'))) throw new Error('build/index.html not found: run without --skip-build');

    fs.rmSync(OUT, { recursive: true, force: true });
    fs.cpSync(BUILD, APP, { recursive: true });
    // Store screenshots and iOS splash images are not used on the TV.
    fs.rmSync(path.join(APP, 'screenshots'), { recursive: true, force: true });
    fs.rmSync(path.join(APP, 'images', 'splash'), { recursive: true, force: true });
    // Source maps only make the package bigger on the TV.
    for (const file of fs.readdirSync(APP, { recursive: true })) {
        if (String(file).endsWith('.map')) fs.rmSync(path.join(APP, String(file)));
    }
    const index = path.join(APP, 'index.html');
    fs.writeFileSync(index, injectWebapis(stripWebOnly(fs.readFileSync(index, 'utf8'))));
    fs.copyFileSync(path.join(ROOT, 'tizen', 'config.xml'), path.join(APP, 'config.xml'));
    fs.copyFileSync(path.join(ROOT, 'assets', 'images', 'icon_512x512.png'), path.join(APP, 'icon.png'));
    console.log(`Tizen app ready in ${path.relative(ROOT, APP)}`);

    const signed = path.join(OUT, 'StremioFork.wgt');
    const tz = findTz();
    if (tz !== null) {
        const unsigned = path.join(OUT, 'unsigned.wgt');
        zipApp(unsigned);
        run(`${tz} pack -t wgt ${profile ? `-s "${profile}" ` : ''}-b "${unsigned}" -o "${signed}"`);
        fs.rmSync(unsigned, { force: true });
    } else if (works('tizen version')) {
        run(`tizen package -t wgt ${profile ? `-s "${profile}" ` : ''}-o "${OUT}" -- "${APP}"`);
        // Named after the app (with a space); a fixed name is easier to install.
        const built = fs.readdirSync(OUT).find((file) => file.endsWith('.wgt'));
        if (built && built !== 'StremioFork.wgt') fs.renameSync(path.join(OUT, built), signed);
    } else {
        console.log('Tizen CLI not found: install Tizen Studio (see README) and run again to get the .wgt.');
        return;
    }
    console.log(`Package: ${path.relative(ROOT, signed)}`);
};

if (require.main === module) {
    try {
        main();
    } catch (error) {
        console.error(error.message);
        process.exit(1);
    }
}

module.exports = { injectWebapis };
