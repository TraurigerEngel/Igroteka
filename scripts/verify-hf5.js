'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert').strict;
const root = path.resolve(__dirname, '..');
const sha = rel => crypto.createHash('sha256').update(fs.readFileSync(path.join(root,rel))).digest('hex');
const expected = {
  "app/shared/fonts/Inter-Bold.woff2": "01191e5d895aab8717f1aa2424b83f29b06735a8f61a67add5b107434d0e7187",
  "app/shared/fonts/Inter-Medium.woff2": "d6e2531976fa618cede5863027366e4011760b0610d7136a8f7d7ed149c26348",
  "app/shared/fonts/Inter-Regular.woff2": "413a527c0ed1833fea654b2bb065bda9ebe46bc1f585cf2d481f8a79dbc51610",
  "app/shared/fonts/Inter-SemiBold.woff2": "07d609457ea2e93be9e7b5dd8e9a9a156d2e80144bcd94cf0adf05c553da053b",
  "src-tauri/src/posters.rs": "fe3506adbaa9453991419515963b347e1975038a98b2462e0ffbd25ad1f516a0",
  "app/core.js": "cba22ca9a4b5dfa72f55ecfd80b39884105b6a88f9dca11c8debdf9227176bb9",
  "app/favicon.ico": "5ebb4ded9afce831918599f03bb6a4e59a5bb221d0974aa60122a748757dfd1f",
  "app/games.js": "d98856b3222a06280c481e51e06904e50218d14ded6a7418bdff63249e738516",
  "app/index.html": "3323b3592ce4e566e75a1c0add52394741b7b4ff921abd35de8bed1b308442bc",
  "app/runtime.js": "c378a810678fe460a2a96ace27d072add1ee4eb94b6ad78c7dfbda12c5036281",
  "app/shared/browser-guard.js": "29af1be55af2623f956e7fbf65bcb3d20e541f4cc1749564a5a2c87310dc157f",
  "app/shared/fonts.css": "7c7fae41e1714a58c15c7782e04c84738598c0650a868cc88f16d5daf88e8ceb",
  "app/shared/igroteka-bridge.js": "5563a07fb60f4786368c9a18d4587e00dd6d473642b2d6f5c38f8dc990471a53",
  "app/shared/lucide-icons.js": "37cafb460b5111689ffd6f612c83d4bfc7bdd9a32f2dc871ac70c272ea97bbf0",
  "app/shared/modal-system.css": "2d21dd6bad13cf769cb6f69d790ab750a73aa449da04751f3dd4b98da724e2cd",
  "app/shared/modal-system.js": "05d85699ae0288824665da972f8324d625a3d2b3407ff38c927ac78ececc9a88",
  "app/shared/route-transition.css": "9f7373bbfa890b73507892e2274bf405940e39efa397858431e5ade21def23dd",
  "app/shared/route-transition.js": "2ebebf9d96f210a728ebbd1eaa9ac9e1ef51d4cc387fb15d7116e945c3867e30",
  "app/shared/startup-preview.css": "382b60e3398486c6b16cd9d6c6e347e3b233f21092c30d9e15afdf3d5f2151d8",
  "app/shared/tauri-titlebar.css": "54b422ed569f0e840654bdb95b05e94fac3e7e595e2cb2c066fe5f2c80133f5a",
  "app/shared/themed-select.css": "e4cd613b03244cab7cb115b0b19800ac1e9bcdc0dbcfa6a51574de877370d694",
  "app/shared/themed-select.js": "0910d91227fcb16b6381b54152e574bce5eb7edecd16ad37bea4c99d18b6eb1a",
  "app/styles.css": "9aff32ade54d1a324d26a01209b9dc2ab9e58fdfea842d6fdc3a16adc7d601a0",
  "app/trash.js": "34e81cce5db437e30c0b619d9e5a27b2a2833349955af9a87211d24ec7daadab",
  "data/igroteka.sqlite3": "64699fdff58356482ab93effe6f3601d267b442306a0e10d8a0c29a5091d78c4",
  "seed-data/igroteka.sqlite3": "64699fdff58356482ab93effe6f3601d267b442306a0e10d8a0c29a5091d78c4",
  "src-tauri/src/lib.rs": "dfe33fab257c1a72460a3dffe995a4d3b778f78ac18db14f0c5947f7d15e39ec",
  "src-tauri/src/main.rs": "70ba3d16c29c73267bcb728274ee2d84dc9e2633694dae2c4c5f5e313878743a",
  "src-tauri/src/storage.rs": "39f187ffc369c87b4827289f29d79d35879ed38c1ec93360c982edc0dd5b2a0b"
};
for (const [rel, hash] of Object.entries(expected)) {
  assert.equal(sha(rel),hash,`Igroteka freeze violation: ${rel}`);
}
const configs = {
  "src-tauri/tauri.conf.json": {
    "$schema": "https://schema.tauri.app/config/2",
    "app": {
      "security": {
        "csp": null
      },
      "windows": [
        {
          "backgroundColor": "#020203",
          "decorations": false,
          "devtools": true,
          "height": 820,
          "label": "main",
          "limitNavigationsToAppBoundDomains": true,
          "maximized": true,
          "minHeight": 620,
          "minWidth": 780,
          "shadow": false,
          "center": true,
          "resizable": false,
          "title": "Игротека",
          "url": "index.html",
          "visible": false,
          "width": 1040,
          "zoomHotkeysEnabled": false
        }
      ],
      "withGlobalTauri": true
    },
    "build": {
      "frontendDist": "../app"
    },
    "bundle": {
      "active": false,
      "icon": [
        "icons/icon.ico"
      ]
    },
    "identifier": "com.lostheaven.igroteka",
    "productName": "Игротека",
    "version": "1.0.0"
  },
  "src-tauri/tauri.release.conf.json": {
    "$schema": "https://schema.tauri.app/config/2",
    "app": {
      "security": {
        "csp": {
          "base-uri": "'self'",
          "connect-src": "ipc: http://ipc.localhost",
          "default-src": "'self' customprotocol: asset:",
          "font-src": "'self' data:",
          "form-action": "'self'",
          "frame-src": "'none'",
          "img-src": "'self' asset: http://asset.localhost data: blob:",
          "object-src": "'none'",
          "style-src": "'self' 'unsafe-inline'"
        },
        "freezePrototype": true,
        "headers": {
          "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
          "X-Content-Type-Options": "nosniff"
        }
      },
      "windows": [
        {
          "backgroundColor": "#020203",
          "decorations": false,
          "devtools": false,
          "height": 820,
          "label": "main",
          "limitNavigationsToAppBoundDomains": true,
          "maximized": true,
          "minHeight": 620,
          "minWidth": 780,
          "shadow": false,
          "center": true,
          "resizable": false,
          "title": "Игротека",
          "url": "index.html",
          "visible": false,
          "width": 1040,
          "zoomHotkeysEnabled": false
        }
      ]
    },
    "version": "1.0.0"
  }
};
for (const [rel, baseline] of Object.entries(configs)) {
  const conf = JSON.parse(fs.readFileSync(path.join(root,rel),'utf8'));
  assert.equal(conf.version,'1.3.1',`Igroteka Tauri version mismatch: ${rel}`);
  const withoutVersion = {...conf,version:baseline.version};
  assert.deepEqual(withoutVersion,baseline,`Igroteka rejected native config/geometry change: ${rel}`);
}
assert.ok(!fs.existsSync(path.join(root,'PREVIEW-ONLY.txt')),'Preview marker must not exist in Preview release source');
assert.ok(!fs.existsSync(path.join(root,'BUILD-PREVIEW.ps1')),'Preview build script must not exist in Preview release source');
assert.ok(!fs.existsSync(path.join(root,'README-PREVIEW.md')),'Preview docs must not exist in Preview release source');
assert.ok(!fs.existsSync(path.join(root,'scripts/verify-startup-titlebar-preview.js')),'Obsolete preview verifier must not exist');
const make = fs.readFileSync(path.join(root,'MAKE-FINAL-RELEASE.ps1'),'ascii');
const build = fs.readFileSync(path.join(root,'BUILD-RELEASE.ps1'),'ascii');
for (const code of [make,build]) {
  assert.ok(code.includes('Refusing to overwrite'),'Release scripts must refuse overwrite');
}
const db = fs.readFileSync(path.join(root,'data/igroteka.sqlite3'));
const seed = fs.readFileSync(path.join(root,'seed-data/igroteka.sqlite3'));
assert.ok(db.equals(seed),'canonical live/seed byte identity');
assert.doesNotMatch(fs.readFileSync(path.join(root,'app/index.html'),'utf8'),/igrotekaStartupSplash|route-transition/);
for(const rel of Object.keys(expected).filter(x=>/\.(?:js|css)$/.test(x)&&!x.includes('route-transition'))){
  assert.doesNotMatch(fs.readFileSync(path.join(root,rel),'utf8'),/prefers-reduced-motion|STARTUP_HOLD_MS|STARTUP_FADE_MS/,rel);
}
console.log('HF5 Preview: source hashes, native geometry, clean database and motion guards OK');
