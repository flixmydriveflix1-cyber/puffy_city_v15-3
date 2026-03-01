// ════════════════════════════════════════════════════════════════
//  ShopScene.js  —  Catalogo 3D automatico
// ════════════════════════════════════════════════════════════════
//
//  HOW TO ADD NEW OBJECTS (zero code changes!):
//
//  Struttura cartelle:
//  assets/sprites/3d/
//    index.json          ← ["albero","isola","roccia"]
//    albero/
//      index.json        ← ["albero1","albero2"]
//      albero1/
//        info.json       ← {"frames":12,"scale":5.5,"label":"Albero 1","price":50,"ads":1}
//        1.png ... 12.png
//      albero2/
//        info.json
//        1.png ... 12.png
//    isola/
//      index.json        ← ["isola1"]
//      isola1/
//        info.json
//        1.png ... N.png
//
//  Oppure esegui:  bash update_catalog.sh  (fa tutto in automatico)
//
// ════════════════════════════════════════════════════════════════

const CATALOG_3D_BASE = 'assets/sprites/3d/';

const CAT_ICONS = {
  albero:   '🌳',
  isola:    '🏝',
  roccia:   '🪨',
  fiore:    '🌸',
  casa:     '🏠',
  cactus:   '🌵',
  fungo:    '🍄',
  mattone:  '🧱',
  recinzione: '🪵',
  strada:   '🛤️',
  acqua:    '💧',
  negozio:  '🏪',
  ponte:    '🌉',
};

class ShopScene {
  constructor(game) {
    this.game     = game;
    this._open    = false;
    this._built   = false;
    this._locked  = false;
    this._adProg  = {};
    this._catalog = [];
    this._catLabels = {};
    this._loaded  = false;
    this._prevR = null;
    this._prevS = null;
    this._prevC = null;
  }

  // ── Carica catalogo da catalog.json ─────────────────────────
  // catalog.json è generato da scan.js — eseguilo dopo aver
  // aggiunto nuovi oggetti in assets/sprites/3d/
  async _loadCatalog() {
    if (this._loaded) return;
    this._catalog = [];
    this._catLabels = {};

    try {
      const r = await fetch('catalog.json');
      if (!r.ok) throw new Error('catalog.json non trovato');
      const items = await r.json();
      for (const item of items) {
        if (!this._catLabels[item.cat]) {
          const icon = CAT_ICONS[item.cat] || '\u{1F4E6}';
          this._catLabels[item.cat] = item.category || (icon + ' ' + item.cat.charAt(0).toUpperCase() + item.cat.slice(1));
        }
        item.type   = item.type   || (item.glbPath ? 'glb' : 'photo');
        item.frames = item.frames || 1;
        item.scale  = item.scale  || 5;
        item.price  = item.price  ?? 50;
        item.ads    = item.ads    ?? 1;
        if (item.type === 'photo' && item.basePath && !item.sprite)
          item.sprite = item.basePath + '1.png';
        this._catalog.push(item);
      }
      console.log('[Shop] ' + this._catalog.length + ' objects loaded');
    } catch(e) {
      console.error('[Shop] Error:', e.message);
      console.warn('[Shop] Run: node scan.js  in the game folder');
    }
    this._loaded = true;
  }


  // ── Preview WebGL renderer ───────────────────────────────────
  _initPreviewRenderer() {
    if (this._prevR || !window.THREE) return;
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    this._prevR = new THREE.WebGLRenderer({ canvas: c, antialias: false, alpha: true });
    this._prevR.setPixelRatio(1);
    this._prevR.setSize(128, 128);
    this._prevR.setClearAlpha(0);
    this._prevS = new THREE.Scene();
    this._prevS.add(new THREE.AmbientLight(0xffffff, 1.0));
    const sun = new THREE.DirectionalLight(0xfff0cc, 1.1);
    sun.position.set(4, 8, 5);
    this._prevS.add(sun);
    this._prevC = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  }

  _drawPreview(targetCanvas, item) {
    if (!targetCanvas) return;

    // For GLB: try preview.png first, then render the model live
    if (item.type === 'glb') {
      const img = new Image();
      img.onload = () => {
        const ctx = targetCanvas.getContext('2d');
        ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
        ctx.drawImage(img, 0, 0, targetCanvas.width, targetCanvas.height);
      };
      img.onerror = () => this._drawGLBPreview(targetCanvas, item);
      img.src = item.basePath + 'preview.png';
      return;
    }

    // Photo billboard — original code
    this._initPreviewRenderer();
    if (!this._prevR) return;
    const loader = new THREE.TextureLoader();
    loader.load(item.sprite, (tex) => {
      tex.minFilter = THREE.LinearFilter;
      while (this._prevS.children.length > 2)
        this._prevS.remove(this._prevS.children[this._prevS.children.length - 1]);
      const aspect = tex.image.width / tex.image.height;
      const h = 1.8, w = h * aspect;
      const geo = new THREE.PlaneGeometry(w, h);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = h * 0.5;
      this._prevS.add(mesh);
      const sGeo = new THREE.CircleGeometry(w * 0.28, 20);
      const sMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18 });
      const shadow = new THREE.Mesh(sGeo, sMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.01;
      this._prevS.add(shadow);
      const dist = Math.max(w, h) * 1.5;
      this._prevC.position.set(0, h * 0.52, dist);
      this._prevC.lookAt(0, h * 0.52, 0);
      this._prevR.render(this._prevS, this._prevC);
      const ctx = targetCanvas.getContext('2d');
      ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      ctx.drawImage(this._prevR.domElement, 0, 0, targetCanvas.width, targetCanvas.height);
      geo.dispose(); mat.dispose(); sGeo.dispose(); sMat.dispose(); tex.dispose();
    });
  }

  _drawGLBPreview(targetCanvas, item) {
    // Live 3D render of the GLB model for the shop thumbnail
    if (!window.THREE?.GLTFLoader) return;
    this._initPreviewRenderer();
    if (!this._prevR) return;
    const loader = new THREE.GLTFLoader();
    loader.load(item.glbPath, (gltf) => {
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const center = new THREE.Vector3();
      box.getCenter(center);
      const maxDim = Math.max(size.x, size.y, size.z);
      const sf = maxDim > 0 ? 1.8 / maxDim : 1;
      model.scale.setScalar(sf);
      model.position.sub(center.multiplyScalar(sf));
      model.position.y += size.y * sf * 0.5;
      while (this._prevS.children.length > 2)
        this._prevS.remove(this._prevS.children[this._prevS.children.length - 1]);
      this._prevS.add(model);
      this._prevC.position.set(1.2, 1.4, 2.2);
      this._prevC.lookAt(0, 0.6, 0);
      this._prevR.render(this._prevS, this._prevC);
      const ctx = targetCanvas.getContext('2d');
      ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      ctx.drawImage(this._prevR.domElement, 0, 0, targetCanvas.width, targetCanvas.height);
      model.traverse(c => { c.geometry?.dispose(); });
    }, undefined, () => {
      // fallback: draw a placeholder icon
      const ctx = targetCanvas.getContext('2d');
      ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      ctx.fillStyle = 'rgba(40,80,40,0.5)';
      ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
      ctx.font = '40px serif';
      ctx.textAlign = 'center';
      ctx.fillText('🎲', targetCanvas.width / 2, targetCanvas.height / 2 + 14);
    });
  }

  // ── Panel lifecycle ──────────────────────────────────────────
  togglePanel() {
    if (this._locked) return;
    this._open ? this.hidePanel() : this.showPanel();
  }

  async showPanel() {
    if (this._open || this._locked) return;
    this._locked = true;
    await this._loadCatalog();
    if (!this._built) this._buildPanel();
    else this._rebuildTabs();
    this._adProg = {};
    const ov = document.getElementById('shop-overlay');
    ov.style.display = 'flex';
    ov.offsetHeight;
    ov.classList.add('open');
    document.getElementById('shop-panel').classList.add('open');
    this._open = true;
    this._renderGrid('all');
    document.querySelectorAll('.sh-tab').forEach(t => t.classList.toggle('active', t.dataset.cat === 'all'));
    setTimeout(() => { this._locked = false; }, 350);
  }

  hidePanel() {
    if (!this._open || this._locked) return;
    this._locked = true;
    const ov = document.getElementById('shop-overlay');
    ov.classList.remove('open');
    document.getElementById('shop-panel').classList.remove('open');
    this._open = false;
    setTimeout(() => { ov.style.display = 'none'; this._locked = false; }, 350);
  }

  // ── Build HTML panel ─────────────────────────────────────────
  _buildPanel() {
    const style = document.createElement('style');
    style.textContent = `
      #shop-overlay {
        position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,0.72);
        backdrop-filter:blur(18px);display:none;align-items:center;justify-content:center;
        opacity:0;transition:opacity .3s;
      }
      #shop-overlay.open{opacity:1;}
      #shop-panel {
        width:min(660px,97vw);height:min(800px,93vh);
        background:linear-gradient(170deg,#07120607,#020802);
        border:1.5px solid rgba(77,255,145,.22);border-radius:28px;
        box-shadow:0 40px 100px rgba(0,0,0,.95);
        display:flex;flex-direction:column;overflow:hidden;
        transform:translateY(40px) scale(.93);
        transition:transform .35s cubic-bezier(.16,1,.3,1);
      }
      #shop-panel.open{transform:none;}
      .sh-head{padding:14px 18px;display:flex;align-items:center;gap:10px;
        background:linear-gradient(90deg,rgba(77,255,145,.06),transparent);
        border-bottom:1px solid rgba(77,255,145,.1);flex-shrink:0;}
      .sh-title{font-size:16px;font-weight:900;color:#4dff91;letter-spacing:4px;text-transform:uppercase;flex:1;}
      .sh-coins{background:rgba(255,208,64,.1);border:1px solid rgba(255,208,64,.25);border-radius:9px;padding:5px 12px;font-size:12px;font-weight:900;color:#ffd040;}
      .sh-close{background:none;border:none;color:rgba(255,255,255,.25);font-size:22px;cursor:pointer;padding:4px 8px;line-height:1;transition:color .2s;}
      .sh-close:hover{color:#ff4466;}
      .sh-tabs{display:flex;gap:5px;padding:8px 14px 4px;overflow-x:auto;scrollbar-width:none;flex-shrink:0;}
      .sh-tabs::-webkit-scrollbar{display:none;}
      .sh-tab{padding:5px 14px;border-radius:10px;background:rgba(255,255,255,.03);
        color:rgba(255,255,255,.35);font-family:'Rajdhani',sans-serif;font-size:10px;
        font-weight:700;text-transform:uppercase;letter-spacing:1.5px;
        cursor:pointer;transition:all .16s;white-space:nowrap;border:1px solid transparent;}
      .sh-tab.active{background:rgba(77,255,145,.1);color:#4dff91;border-color:rgba(77,255,145,.22);}
      .sh-grid{flex:1;overflow-y:auto;padding:10px 12px;
        display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:10px;
        scrollbar-width:thin;scrollbar-color:rgba(77,255,145,.1) transparent;}
      .sh-grid::-webkit-scrollbar{width:3px;}
      .sh-grid::-webkit-scrollbar-thumb{background:rgba(77,255,145,.12);border-radius:8px;}
      .sh-item{background:rgba(255,255,255,.02);border:1px solid rgba(255,255,255,.07);
        border-radius:16px;display:flex;flex-direction:column;align-items:center;
        transition:all .18s;overflow:hidden;position:relative;cursor:default;}
      .sh-item:hover{background:rgba(77,255,145,.04);border-color:rgba(77,255,145,.22);
        transform:translateY(-3px);box-shadow:0 10px 26px rgba(0,0,0,.5);}
      .sh-preview{width:100%;aspect-ratio:1;overflow:hidden;
        background:radial-gradient(ellipse at 50% 70%,rgba(20,55,20,.55),rgba(0,0,0,.75));
        border-radius:14px 14px 0 0;border-bottom:1px solid rgba(255,255,255,.05);}
      .sh-canvas{width:100%;height:100%;display:block;}
      .sh-body{padding:7px 7px 10px;width:100%;text-align:center;display:flex;flex-direction:column;gap:3px;}
      .sh-name{font-size:10px;font-weight:700;color:rgba(255,255,255,.9);}
      .sh-cat{font-family:'Rajdhani',sans-serif;font-size:8px;color:rgba(255,255,255,.27);letter-spacing:1px;text-transform:uppercase;}
      .sh-btns{display:flex;gap:4px;justify-content:center;flex-wrap:wrap;margin-top:5px;}
      .btn-coins{background:rgba(255,208,64,.09);color:#ffd040;border:1px solid rgba(255,208,64,.28);
        border-radius:8px;padding:4px 9px;font-family:'Rajdhani',sans-serif;font-size:11px;
        font-weight:700;cursor:pointer;transition:all .13s;}
      .btn-coins:hover{background:rgba(255,208,64,.22);}
      .btn-coins.poor{color:#ff5566;border-color:rgba(255,80,100,.3);background:rgba(255,80,100,.07);}
      .btn-ad{background:rgba(77,255,145,.08);color:#4dff91;border:1.5px solid rgba(77,255,145,.3);
        border-radius:8px;padding:4px 9px;font-size:10px;font-weight:900;cursor:pointer;transition:all .13s;}
      .btn-ad:hover{background:rgba(77,255,145,.18);}
      .btn-ad2{background:rgba(255,140,0,.1);color:#ffa040;border:1.5px solid rgba(255,140,0,.35);
        border-radius:8px;padding:4px 9px;font-size:10px;font-weight:900;cursor:pointer;transition:all .13s;}
      .btn-ad2.step2{background:rgba(77,255,145,.1);color:#4dff91;border-color:rgba(77,255,145,.38);}
      .sh-tag{position:absolute;top:5px;right:5px;border-radius:6px;padding:2px 6px;font-size:8px;font-weight:900;letter-spacing:1px;pointer-events:none;z-index:2;}
      .sh-tag.free{background:#0d3818;color:#6effa0;border:1px solid rgba(77,255,145,.35);}
      .sh-tag.rare{background:#2a1000;color:#ffa050;border:1px solid rgba(255,130,0,.38);}
      .sh-tag.d3{background:#0a1530;color:#60b0ff;border:1px solid rgba(80,150,255,.35);}
      .sh-empty{grid-column:1/-1;text-align:center;padding:60px 20px;
        color:rgba(255,255,255,.28);font-family:Rajdhani,sans-serif;font-size:13px;line-height:2;}
      .sh-empty code{background:rgba(255,255,255,.06);padding:2px 6px;border-radius:4px;font-size:11px;}
    `;
    document.head.appendChild(style);

    const ov = document.createElement('div');
    ov.id = 'shop-overlay';
    ov.innerHTML = `
      <div id="shop-panel">
        <div class="sh-head">
          <div class="sh-title">🛒 Shop</div>
          <div class="sh-coins">🪙 <span id="sh-coin-val">0</span></div>
          <button class="sh-close">✕</button>
        </div>
        <div class="sh-tabs" id="sh-tabs"></div>
        <div class="sh-grid" id="sh-grid"></div>
      </div>`;
    document.body.appendChild(ov);

    ov.querySelector('.sh-close').onclick = () => this.hidePanel();
    ov.onclick = e => { if (e.target === ov) this.hidePanel(); };

    this._rebuildTabs();
    this._built = true;
  }

  _rebuildTabs() {
    const tabsEl = document.getElementById('sh-tabs');
    if (!tabsEl) return;
    tabsEl.innerHTML = '';
    const cats = [{ key: 'all', label: '⭐ Tutti' }];
    const seen = new Set();
    for (const it of this._catalog) {
      if (!seen.has(it.cat)) {
        seen.add(it.cat);
        cats.push({ key: it.cat, label: this._catLabels[it.cat] || it.cat });
      }
    }
    cats.forEach(cat => {
      const t = document.createElement('div');
      t.className = 'sh-tab' + (cat.key === 'all' ? ' active' : '');
      t.dataset.cat = cat.key;
      t.textContent = cat.label;
      t.onclick = () => {
        tabsEl.querySelectorAll('.sh-tab').forEach(x => x.classList.remove('active'));
        t.classList.add('active');
        this._renderGrid(cat.key);
      };
      tabsEl.appendChild(t);
    });
  }

  // ── Render grid ──────────────────────────────────────────────
  _renderGrid(filter) {
    const grid = document.getElementById('sh-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const coins  = this.game?.stats?.coins ?? 0;
    const coinEl = document.getElementById('sh-coin-val');
    if (coinEl) coinEl.textContent = coins;
    const items  = filter === 'all' ? this._catalog : this._catalog.filter(i => i.cat === filter);

    if (!items.length) {
      grid.innerHTML = `<div class="sh-empty">
        Nessun oggetto trovato.<br>
        Aggiungi una cartella in <code>assets/sprites/3d/</code><br>
        e aggiorna i file <code>index.json</code>
      </div>`;
      return;
    }

    items.forEach((item, localIdx) => {
      const idx       = this._catalog.indexOf(item);
      const isFree    = item.price === 0;
      const isRare    = item.ads >= 2;
      const canAfford = coins >= item.price && item.price > 0;
      const watched   = this._adProg[idx] ?? 0;

      const tag = isFree
        ? `<span class="sh-tag free">FREE</span>`
        : isRare
          ? `<span class="sh-tag rare">⭐ RARE</span>`
          : `<span class="sh-tag d3">🎲 3D</span>`;

      let btns = '';
      if (isFree) {
        btns = `<button class="btn-ad" data-act="ad" data-idx="${idx}">📺 Watch Ad</button>`;
      } else {
        btns += `<button class="btn-coins${canAfford ? '' : ' poor'}" data-act="buy" data-idx="${idx}">🪙 ${item.price}</button>`;
        if (item.ads === 1) {
          btns += `<button class="btn-ad" data-act="ad" data-idx="${idx}">📺 Free</button>`;
        } else {
          btns += watched === 0
            ? `<button class="btn-ad2"       data-act="ad" data-idx="${idx}">📺 Ad 1/2</button>`
            : `<button class="btn-ad2 step2" data-act="ad" data-idx="${idx}">📺 Ad 2/2 ✅</button>`;
        }
      }

      const card = document.createElement('div');
      card.className = 'sh-item';
      card.innerHTML = `
        ${tag}
        <div class="sh-preview">
          <canvas class="sh-canvas" width="128" height="128"></canvas>
        </div>
        <div class="sh-body">
          <div class="sh-name">${item.label}</div>
          <div class="sh-cat">${this._catLabels[item.cat] || item.cat} · ${item.type === 'glb' ? '🎲 3D' : item.type === 'shape' ? '🔷 3D Forma' : (item.frames||1) + ' frame'}</div>
          <div class="sh-btns">${btns}</div>
        </div>`;

      card.querySelectorAll('[data-act]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          this._handleAction(btn.dataset.act, parseInt(btn.dataset.idx));
        });
      });

      grid.appendChild(card);
      const cv = card.querySelector('.sh-canvas');
      setTimeout(() => this._drawPreview(cv, item), localIdx * 30);
    });
  }

  // ── Actions ──────────────────────────────────────────────────
  _handleAction(act, idx) {
    const item  = this._catalog[idx];
    const stats = this.game?.stats;
    if (!item) return;

    if (act === 'buy') {
      if (!stats || stats.coins < item.price) {
        window.showNotif?.('notif-coin', '🪙 Monete insufficienti!', 1500);
        return;
      }
      stats.spendCoins(item.price);
      this._startPlace(item);
    } else if (act === 'ad') {
      const needed  = item.price === 0 ? 1 : item.ads;
      const watched = this._adProg[idx] ?? 0;
      window.AdManager?.showRewarded('item', () => {
        const now = watched + 1;
        if (now >= needed) {
          this._adProg[idx] = 0;
          window.showNotif?.('notif-coin', `🎁 ${item.label} sbloccato!`, 2000);
          this._startPlace(item);
        } else {
          this._adProg[idx] = now;
          window.showNotif?.('notif-coin', '📺 Guarda ancora un annuncio!', 3000);
          const activeCat = document.querySelector('.sh-tab.active')?.dataset?.cat ?? 'all';
          this._renderGrid(activeCat);
        }
      });
    }
  }

  _startPlace(item) {
    this.hidePanel();
    this.game?.beginPlace(item);
  }
}
