'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert').strict;
const root = path.resolve(__dirname, '..');
const sha = rel => crypto.createHash('sha256').update(fs.readFileSync(path.join(root,rel))).digest('hex');
const expected = {
  "src-tauri/src/posters.rs": "fe3506adbaa9453991419515963b347e1975038a98b2462e0ffbd25ad1f516a0",
  "app/core.js": "0b537af67f4c05bae00a64ade8075a4297ea91efe9aa6f8bcb035cc8d8307c96",
  "app/favicon.ico": "5ebb4ded9afce831918599f03bb6a4e59a5bb221d0974aa60122a748757dfd1f",
  "app/games.js": "373a21810156b0cb79080119dfd6ff5aef651c6ff5ca02bcbcf3d9737550edc7",
  "app/index.html": "bf70d0ca7b1d826dad5b640f3fa7558b86edd4e2715c6eb6ff40edaa826ab78c",
  "app/runtime.js": "177dd3f00a2d09ef17809dfc086bc902419f954e79432e7edb3663abc86db8f4",
  "app/shared/browser-guard.js": "29af1be55af2623f956e7fbf65bcb3d20e541f4cc1749564a5a2c87310dc157f",
  "app/shared/fonts.css": "d4aa16c655671cef39b0c51c7f66e52b85911bcc4e58f161f8ffaaf2f206d1b1",
  "app/shared/igroteka-bridge.js": "5da522040754cb08e2ef54015cde4d07a12b0826f13e3eecc63689c7536fac05",
  "app/shared/lucide-icons.js": "37cafb460b5111689ffd6f612c83d4bfc7bdd9a32f2dc871ac70c272ea97bbf0",
  "app/shared/modal-system.css": "7e882fdb4b47dc9dd37db4a8146c3afa77a6a0fe46ae17cda850fccb5faa72a5",
  "app/shared/modal-system.js": "702f2061ebcff9492751383bfffa2a7e9a47acfe0c0d3f755065db750021fb60",
  "app/shared/route-transition.css": "9f7373bbfa890b73507892e2274bf405940e39efa397858431e5ade21def23dd",
  "app/shared/route-transition.js": "2ebebf9d96f210a728ebbd1eaa9ac9e1ef51d4cc387fb15d7116e945c3867e30",
  "app/shared/startup-preview.css": "382b60e3398486c6b16cd9d6c6e347e3b233f21092c30d9e15afdf3d5f2151d8",
  "app/shared/tauri-titlebar.css": "54b422ed569f0e840654bdb95b05e94fac3e7e595e2cb2c066fe5f2c80133f5a",
  "app/shared/themed-select.css": "e4cd613b03244cab7cb115b0b19800ac1e9bcdc0dbcfa6a51574de877370d694",
  "app/shared/themed-select.js": "0910d91227fcb16b6381b54152e574bce5eb7edecd16ad37bea4c99d18b6eb1a",
  "app/styles.css": "f8fcdf0923c3654897dad89757de27a4f047bdee6f950613e3754139a209746d",
  "app/trash.js": "96392bafd0a5ae476ea0caa7e79c6bd17f52b6b1be1a0cb1f3d83319e0cd0032",
  "data/igroteka.sqlite3": "64699fdff58356482ab93effe6f3601d267b442306a0e10d8a0c29a5091d78c4",
  "seed-data/igroteka.sqlite3": "64699fdff58356482ab93effe6f3601d267b442306a0e10d8a0c29a5091d78c4",
  "src-tauri/src/lib.rs": "797e274ed02d10ebab8e88dbed106a75d1c774956a518fa4a91006fb491090cc",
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
