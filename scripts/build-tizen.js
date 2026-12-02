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

const ROOT = path.join(__dirname, '..');
const BUILD = path.join(ROOT, 'build');
const OUT = path.join(ROOT, 'dist-tizen');
const APP = path.join(OUT, 'app');
const WEBAPIS = '<script src="$WEBAPIS/webapis/webapis.js"></script>';

const args = process.argv.slice(2);
const skipBuild = args.includes('--skip-build');
const profileIndex = args.indexOf('--profile');
const profile = profileIndex !== -1 ? args[profileIndex + 1] : process.env.TIZEN_PROFILE;

const run = (command) => execSync(command, { cwd: ROOT, stdio: 'inherit' });

const hasTizenCli = () => {
    try {
        execSync('tizen version', { stdio: 'ignore' });
        return true;
    } catch {
        return false;
    }
};

// Loads webapis.js before the app scripts (it only exists on the TV).
const injectWebapis = (html) => html.includes('$WEBAPIS') ? html : html.replace(/<head>/i, `<head>\n    ${WEBAPIS}`);

const main = () => {
    if (!skipBuild) run('node node_modules/webpack/bin/webpack.js --mode production');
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
    fs.writeFileSync(index, injectWebapis(fs.readFileSync(index, 'utf8')));
    fs.copyFileSync(path.join(ROOT, 'tizen', 'config.xml'), path.join(APP, 'config.xml'));
    fs.copyFileSync(path.join(ROOT, 'assets', 'images', 'icon_512x512.png'), path.join(APP, 'icon.png'));
    console.log(`Tizen app ready in ${path.relative(ROOT, APP)}`);

    if (!hasTizenCli()) {
        console.log('Tizen CLI not found: install Tizen Studio (see README) and run again to get the .wgt.');
        return;
    }
    run(`tizen package -t wgt ${profile ? `-s "${profile}" ` : ''}-o "${OUT}" -- "${APP}"`);
    // Named after the app (with a space); a fixed name is easier to install.
    const built = fs.readdirSync(OUT).find((file) => file.endsWith('.wgt'));
    if (built && built !== 'StremioFork.wgt') fs.renameSync(path.join(OUT, built), path.join(OUT, 'StremioFork.wgt'));
    console.log(`Package: ${path.relative(ROOT, OUT)}/StremioFork.wgt`);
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
