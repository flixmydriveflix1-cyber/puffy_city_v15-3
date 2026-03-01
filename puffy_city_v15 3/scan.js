// ════════════════════════════════════════════════════════════════
//  scan.js — Puffy Catalog Auto-Generator
//
//  Scansiona TUTTO assets/sprites/3d/ e genera catalog.json.
//  Supporta qualsiasi struttura di cartelle, qualsiasi nome.
//
//  USO:
//    node scan.js
//
//  Oppure fai doppio click su scan.bat (Windows)
//  o scan.sh (Mac/Linux)
// ════════════════════════════════════════════════════════════════

const fs   = require('fs');
const path = require('path');

const BASE    = path.join(__dirname, 'assets', 'sprites', '3d');
const OUT     = path.join(__dirname, 'catalog.json');

// Emoji automatiche per categoria
const CAT_ICONS = {
  albero: '🌳', casa: '🏠', isola: '🏝', roccia: '🪨',
  fiore: '🌸',  cactus: '🌵', fungo: '🍄', mattone: '🧱',
  recinzione: '🪵', strada: '🛤', acqua: '💧', negozio: '🏪',
  ponte: '🌉', muro: '🧱', tetto: '🏗', porta: '🚪',
  finestra: '🪟', scala: '🪜', lampione: '🏮',
};

// Scala default per categoria (puoi cambiare)
const CAT_SCALE = {
  casa: 8, albero: 6, roccia: 4, mattone: 1.5,
  recinzione: 3, porta: 3, finestra: 2, scala: 3,
};

// ── Converte nome cartella in label leggibile ─────────────────
function toLabel(name) {
  return name
    .replace(/_/g, ' ')
    .replace(/-/g, ' ')
    .replace(/([a-z])([0-9])/g, '$1 $2')
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim();
}

// ── Conta frame PNG in una cartella ──────────────────────────
function countFrames(dir) {
  let i = 1;
  while (fs.existsSync(path.join(dir, `${i}.png`))) i++;
  return i - 1;
}

// ── Scansione ricorsiva ───────────────────────────────────────
function scanDir(dir, catName, depth) {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const subdirs = entries.filter(e => e.isDirectory());

  for (const sub of subdirs) {
    const subPath = path.join(dir, sub.name);
    const relPath = path.relative(__dirname, subPath).replace(/\\/g, '/') + '/';

    // ── Controlla se questa cartella è un "oggetto foglia" ────
    const hasGLB  = fs.existsSync(path.join(subPath, 'model.glb'));
    const hasPhoto = fs.existsSync(path.join(subPath, '1.png'));
    const hasSubs = fs.readdirSync(subPath, {withFileTypes:true}).some(e=>e.isDirectory());

    if (!hasGLB && !hasPhoto && hasSubs) {
      // Cartella intermedia — scendi
      const deeper = scanDir(subPath, catName, depth + 1);
      results.push(...deeper);
      continue;
    }

    // Leggi info.json se esiste
    let info = {};
    const infoPath = path.join(subPath, 'info.json');
    if (fs.existsSync(infoPath)) {
      try { info = JSON.parse(fs.readFileSync(infoPath, 'utf8')); } catch(e) {}
    }

    const defaultScale = CAT_SCALE[catName] || 5;
    const label = info.label || toLabel(sub.name);
    const id = catName + '_' + sub.name.replace(/[^a-zA-Z0-9_]/g, '_');

    if (hasGLB) {
      results.push({
        id,
        label,
        cat: catName,
        type: 'glb',
        glbPath: relPath + 'model.glb',
        scale:  info.scale  || defaultScale,
        price:  info.price  ?? 50,
        ads:    info.ads    ?? 1,
      });
      console.log(`  ✅ [GLB]   ${relPath}model.glb  →  "${label}"`);
    } else if (hasPhoto) {
      const frames = info.frames || countFrames(subPath);
      results.push({
        id,
        label,
        cat: catName,
        type: 'photo',
        basePath: relPath,
        frames,
        scale:  info.scale  || defaultScale,
        price:  info.price  ?? 50,
        ads:    info.ads    ?? 1,
      });
      console.log(`  ✅ [FOTO]  ${relPath}  →  "${label}" (${frames} frames)`);
    }
  }
  return results;
}

// ── Main ──────────────────────────────────────────────────────
console.log('');
console.log('🔍 Scansione assets/sprites/3d/ ...');
console.log('');

if (!fs.existsSync(BASE)) {
  console.error('❌ Cartella non trovata:', BASE);
  process.exit(1);
}

const catalog = [];

// Ogni cartella di primo livello = una categoria
const categories = fs.readdirSync(BASE, { withFileTypes: true })
  .filter(e => e.isDirectory())
  .map(e => e.name);

for (const cat of categories) {
  console.log(`📁 Categoria: ${CAT_ICONS[cat] || '📦'} ${cat}`);
  const items = scanDir(path.join(BASE, cat), cat, 0);
  catalog.push(...items);
  if (items.length === 0) console.log('   (vuota)');
}

// Scrivi catalog.json
fs.writeFileSync(OUT, JSON.stringify(catalog, null, 2), 'utf8');

console.log('');
console.log(`✅ catalog.json generato con ${catalog.length} oggetti`);
console.log(`📄 ${OUT}`);
console.log('');
console.log('Ricarica il gioco per vedere gli aggiornamenti.');
console.log('');
