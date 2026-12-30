'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const root = path.resolve(__dirname, '..');
const expected = '64699fdff58356482ab93effe6f3601d267b442306a0e10d8a0c29a5091d78c4';
const bytes = (rel) => fs.readFileSync(path.join(root, rel));
for (const rel of ['data/igroteka.sqlite3', 'seed-data/igroteka.sqlite3']) {
  const buf = bytes(rel);
  if (crypto.createHash('sha256').update(buf).digest('hex') !== expected) throw new Error('Demo DB hash mismatch: ' + rel);
  const db = new DatabaseSync(path.join(root, rel), {readOnly:true});
  try {
    for (const table of ['games','trash']) {
      const n = db.prepare('SELECT COUNT(*) AS n FROM ' + table).get().n;
      if (n !== 0) throw new Error('Private library rows detected in ' + rel + ': ' + table);
    }
    if (db.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok') throw new Error('SQLite corruption');
  } finally { db.close(); }
}
const interFonts = {
  "app/shared/fonts/Inter-Bold.woff2": "01191e5d895aab8717f1aa2424b83f29b06735a8f61a67add5b107434d0e7187",
  "app/shared/fonts/Inter-Medium.woff2": "d6e2531976fa618cede5863027366e4011760b0610d7136a8f7d7ed149c26348",
  "app/shared/fonts/Inter-Regular.woff2": "413a527c0ed1833fea654b2bb065bda9ebe46bc1f585cf2d481f8a79dbc51610",
  "app/shared/fonts/Inter-SemiBold.woff2": "07d609457ea2e93be9e7b5dd8e9a9a156d2e80144bcd94cf0adf05c553da053b"
};
for (const [file,hash] of Object.entries(interFonts)) {
  if (crypto.createHash('sha256').update(bytes(file)).digest('hex') !== hash) throw new Error('Inter font mismatch: '+file);
}
const license = bytes('app/shared/fonts/OFL.txt').toString('utf8');
if (!license.includes('Copyright 2019 The Inter project authors') || !license.includes('SIL OPEN FONT LICENSE Version 1.1')) throw new Error('Missing Inter license');
console.log('Igroteka privacy check OK: clean database, verified Inter fonts and license.');
