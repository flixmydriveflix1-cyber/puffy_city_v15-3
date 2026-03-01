// ════════════════════════════════════════════════════════════════
//  NPCManager.js  —  3D procedural NPC characters + speech bubbles
// ════════════════════════════════════════════════════════════════

class NPCManager {
  constructor(game) {
    this.game = game;
    this.npcs = [];
    this._bubble     = null;
    this._activeNPC  = null;
    this._bubbleTimer = 0;
    this._buildBubble();
    this._spawnAll();
  }

  // ── Speech bubble DOM ─────────────────────────────────────────
  _buildBubble() {
    const el = document.createElement('div');
    el.id = 'npc-bubble';
    el.style.cssText = 'position:fixed;z-index:2000;pointer-events:none;opacity:0;transition:opacity .25s;display:flex;flex-direction:column;align-items:center;transform:translateX(-50%)';
    el.innerHTML = `
      <div id="npc-bubble-inner" style="
        background:rgba(255,255,255,.97);border:2.5px solid rgba(60,40,20,.3);
        border-radius:16px;padding:9px 16px;font-family:'Exo 2',sans-serif;
        font-size:13px;font-weight:600;color:#1a1a1a;max-width:210px;
        text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.3);line-height:1.5;
      "></div>
      <div style="width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-top:11px solid rgba(255,255,255,.97);margin-top:-1px"></div>`;
    document.body.appendChild(el);
    this._bubble = el;
  }

  // ── Build a 3D character mesh procedurally ────────────────────
  _buildCharacterMesh(cfg) {
    const g = new THREE.Group();

    const mat = (col) => new THREE.MeshLambertMaterial({ color: col });
    const box = (w,h,d,col,x,y,z,parent) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat(col));
      m.position.set(x,y,z); m.castShadow=true; (parent||g).add(m); return m;
    };
    const cyl = (rt,rb,h,col,x,y,z,parent) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,8), mat(col));
      m.position.set(x,y,z); m.castShadow=true; (parent||g).add(m); return m;
    };
    const sph = (r,col,x,y,z,parent) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r,8,8), mat(col));
      m.position.set(x,y,z); m.castShadow=true; (parent||g).add(m); return m;
    };

    const sc  = cfg.scale || 1.0;
    const skin = cfg.skinColor  || 0xf5c5a3;
    const hair = cfg.hairColor  || 0x3d2200;
    const top  = cfg.topColor   || 0x4466cc;
    const bot  = cfg.botColor   || 0x222244;
    const shoe = cfg.shoeColor  || 0x221100;

    // Legs (animated groups)
    const legL = new THREE.Group(); legL.position.set(-0.18*sc, 0.7*sc, 0); g.add(legL);
    const legR = new THREE.Group(); legR.position.set( 0.18*sc, 0.7*sc, 0); g.add(legR);
    box(0.22*sc, 0.55*sc, 0.22*sc, bot, 0, -0.27*sc, 0, legL);
    box(0.22*sc, 0.55*sc, 0.22*sc, bot, 0, -0.27*sc, 0, legR);
    // Shoes
    box(0.24*sc, 0.14*sc, 0.30*sc, shoe, 0.02*sc, -0.60*sc, 0.04*sc, legL);
    box(0.24*sc, 0.14*sc, 0.30*sc, shoe, 0.02*sc, -0.60*sc, 0.04*sc, legR);

    // Torso
    box(0.52*sc, 0.60*sc, 0.28*sc, top, 0, 1.12*sc, 0);

    // Arms (animated groups)
    const armL = new THREE.Group(); armL.position.set(-0.38*sc, 1.32*sc, 0); g.add(armL);
    const armR = new THREE.Group(); armR.position.set( 0.38*sc, 1.32*sc, 0); g.add(armR);
    box(0.20*sc, 0.52*sc, 0.20*sc, skin, 0, -0.26*sc, 0, armL);
    box(0.20*sc, 0.52*sc, 0.20*sc, top,  0, -0.26*sc, 0, armR);
    // Hands
    sph(0.11*sc, skin, 0, -0.56*sc, 0, armL);
    sph(0.11*sc, skin, 0, -0.56*sc, 0, armR);

    // Head
    const head = new THREE.Group(); head.position.set(0, 1.62*sc, 0); g.add(head);
    sph(0.26*sc, skin, 0, 0, 0, head);
    // Eyes
    sph(0.05*sc, 0x111111, -0.10*sc, 0.06*sc,  0.24*sc, head);
    sph(0.05*sc, 0x111111,  0.10*sc, 0.06*sc,  0.24*sc, head);
    // Mouth smile
    box(0.14*sc, 0.03*sc, 0.05*sc, 0xcc4444, 0, -0.08*sc, 0.24*sc, head);

    // Hair/hat depending on type
    if (cfg.hat === 'cap') {
      cyl(0.27*sc, 0.27*sc, 0.06*sc, hair, 0, 0.26*sc, 0, head);
      cyl(0.14*sc, 0.14*sc, 0.20*sc, hair, 0, 0.38*sc, 0, head);
    } else if (cfg.hat === 'wizard') {
      cyl(0.28*sc, 0.28*sc, 0.06*sc, hair,    0, 0.26*sc, 0, head);
      cyl(0.02*sc, 0.22*sc, 0.45*sc, hair,    0, 0.55*sc, 0, head);
    } else if (cfg.hat === 'bonnet') {
      sph(0.29*sc, hair, 0, 0.16*sc, 0, head);
    } else {
      // Simple hair blob
      sph(0.28*sc, hair, 0, 0.16*sc, 0, head);
    }

    // Store animated parts
    g._legL = legL; g._legR = legR;
    g._armL = armL; g._armR = armR;
    g._head = head;
    g._animPhase = Math.random() * Math.PI * 2;

    return g;
  }

  // ── NPC definitions ───────────────────────────────────────────
  _spawnAll() {
    const defs = [
      { name:'Farmer Joe',   x:  6, z: -7,  wander:false, coins: 0,  speed:0,
        skin:0xd4956a, hair:0x4a2800, top:0x4a7c3f, bot:0x5c4020, hat:'cap',
        lines:["Welcome to the village! 🌿","Keep Puffy happy and healthy!","There are gems hidden in the woods 💎","Beautiful day isn't it? ☀️","Come back anytime!"] },

      { name:'Maria',        x: 16, z: 10,  wander:true,  coins:10,  speed:1.3,
        skin:0xf5c5a3, hair:0x8b1a1a, top:0xe84393, bot:0x9b2255, hat:'bonnet',
        lines:["Oh hi Puffy! 🐾","I lost my hat somewhere...","Here, take these coins! 🪙","You're so cute! 🥰","Come visit again!"] },

      { name:'Tom',          x:-18, z:  8,  wander:true,  coins: 5,  speed:1.8,
        skin:0xe8b090, hair:0xcc8800, top:0x3355cc, bot:0x223388, hat:'cap',
        lines:["Race you to the tree! 🌳","I collect gems. Cool huh? 💎","My dog runs SUPER fast","Watch out for puddles!","Gotta run!"] },

      { name:'Old Ben',      x: 22, z:-16,  wander:true,  coins:15,  speed:0.7,
        skin:0xd9a882, hair:0xdddddd, top:0x7a6040, bot:0x3a3020, hat:'cap',
        lines:["Back in my day...", "I've been here 40 years 🌾","Explore the east woods!","Take care of Puffy 🐶","These old bones..."] },

      { name:'Luna',         x:-14, z:-22,  wander:true,  coins: 8,  speed:1.5,
        skin:0xffd0b5, hair:0x220066, top:0x9933cc, bot:0x551188, hat:'wizard',
        lines:["Puffy is SO cute!! 🥰","I'm searching for rare flowers...","Did you see the sunset? 🌅","Here's a little gift! 🎁","The stars are so pretty ✨"] },

      { name:'Chef Marco',   x: -8, z: 20,  wander:true,  coins:12,  speed:1.1,
        skin:0xc8956a, hair:0x1a0a00, top:0xffffff, bot:0xaaaaaa, hat:'cap',
        lines:["I cook the best stew! 🍲","Have you tried the forest mushrooms?","Food gives you energy! 🍖","My secret is love and herbs 🌿","Mangia! Eat up!"] },

      { name:'The Wanderer', x: 38, z: 26,  wander:true,  coins:25,  speed:2.2,
        skin:0x9a7055, hair:0x111111, top:0x331155, bot:0x221133, hat:'wizard',
        lines:["A great adventure awaits 🗺️","Collect all gems for secrets...","The north holds treasures","Trust your dog 🐕","Seek what is hidden..."] },

      { name:'Lily',         x:-30, z:-10,  wander:true,  coins: 6,  speed:1.4,
        skin:0xffe0c8, hair:0xffbb00, top:0xff6699, bot:0xff3366, hat:'bonnet',
        lines:["Flowers are blooming! 🌸","Do you like butterflies? 🦋","I found a secret path!","Puffy needs a bath 😄","This field is magical ✨"] },
    ];

    for (const d of defs) this._spawnNPC(d);
  }

  _spawnNPC(def) {
    const mesh = this._buildCharacterMesh({
      scale: 1.8, skinColor: def.skin, hairColor: def.hair,
      topColor: def.top, botColor: def.bot, hat: def.hat || 'cap',
    });
    mesh.position.set(def.x, 0, def.z);
    this.game.scene.add(mesh);

    // Name tag DOM
    const tag = document.createElement('div');
    tag.style.cssText = 'position:fixed;z-index:1900;pointer-events:none;font-family:Rajdhani,sans-serif;font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#fff;text-shadow:0 1px 5px rgba(0,0,0,.9),0 0 8px rgba(0,0,0,.5);transform:translateX(-50%);opacity:0;transition:opacity .2s;white-space:nowrap';
    tag.textContent = def.name;
    document.body.appendChild(tag);

    this.npcs.push({
      ...def, mesh, tag,
      wx: def.x, wz: def.z,
      _facing: Math.random() * Math.PI * 2,
      _wanderTimer: Math.random() * 4,
      _wanderDx: 0, _wanderDz: 0, _wanderDur: 0,
      _talking: false, _lineIndex: 0,
      _talkCooldown: 3 + Math.random() * 5,
      _coinsGiven: false,
      _animT: Math.random() * Math.PI * 2,
      _moving: false,
    });
  }

  // ── Update ────────────────────────────────────────────────────
  update(dt) {
    const dogX = this.game.dog?.getX() ?? 0;
    const dogZ = this.game.dog?.getZ() ?? 0;

    if (this._activeNPC && this._bubbleTimer > 0) {
      this._bubbleTimer -= dt;
      if (this._bubbleTimer <= 0) this._hideBubble();
    }

    for (const npc of this.npcs) {
      this._updateNPC(npc, dt, dogX, dogZ);
      this._updateAnim(npc, dt);
      this._updateTag(npc, dogX, dogZ);
    }
    if (this._activeNPC) this._positionBubble(this._activeNPC);
  }

  _updateNPC(npc, dt, dogX, dogZ) {
    const dx = dogX - npc.wx, dz = dogZ - npc.wz;
    const dist = Math.hypot(dx, dz);

    if (npc._talkCooldown > 0) npc._talkCooldown -= dt;

    if (dist < 5.5 && npc._talkCooldown <= 0 && !npc._talking)
      this._startTalk(npc, dogX, dogZ);

    // Wander
    npc._moving = false;
    if (npc.wander && !npc._talking && npc.speed > 0) {
      npc._wanderTimer -= dt;
      if (npc._wanderTimer <= 0) {
        const angle = Math.random() * Math.PI * 2;
        npc._wanderDx  = Math.cos(angle) * npc.speed;
        npc._wanderDz  = Math.sin(angle) * npc.speed;
        npc._wanderDur  = 1.5 + Math.random() * 3;
        npc._wanderTimer = npc._wanderDur + 1.5 + Math.random() * 3;
        npc._facing = angle;
      }
      if (npc._wanderDur > 0) {
        npc._wanderDur -= dt;
        npc._moving = true;
        const nx = npc.wx + npc._wanderDx * dt;
        const nz = npc.wz + npc._wanderDz * dt;
        if (Math.abs(nx) < 110 && Math.abs(nz) < 110) {
          npc.wx = nx; npc.wz = nz;
        } else {
          npc._wanderDx *= -1; npc._wanderDz *= -1;
          npc._facing += Math.PI;
        }
        npc.mesh.position.set(npc.wx, 0, npc.wz);
      }
    }

    // Face player when nearby, else face movement direction
    if (dist < 8) {
      npc._facing = Math.atan2(dx, dz);
    }
    npc.mesh.rotation.y = npc._facing;
  }

  _updateAnim(npc, dt) {
    const spd = npc._moving ? (npc.speed > 1.5 ? 5 : 3.5) : 0;
    npc._animT += dt * spd;
    const t = npc._animT;
    const amp = npc._moving ? 0.45 : 0.04;

    if (npc.mesh._legL) {
      npc.mesh._legL.rotation.x =  Math.sin(t) * amp;
      npc.mesh._legR.rotation.x = -Math.sin(t) * amp;
      npc.mesh._armL.rotation.x = -Math.sin(t) * amp * 0.7;
      npc.mesh._armR.rotation.x =  Math.sin(t) * amp * 0.7;
    }
    // Idle head bob
    if (npc.mesh._head && !npc._moving) {
      npc.mesh._head.rotation.y = Math.sin(t * 0.4) * 0.15;
    }
  }

  _startTalk(npc, dogX, dogZ) {
    npc._talking = true;
    npc._facing = Math.atan2(dogX - npc.wx, dogZ - npc.wz);
    npc.mesh.rotation.y = npc._facing;

    if (!npc._coinsGiven && npc.coins > 0 && this.game.stats) {
      this.game.stats.coins += npc.coins;
      window.updateHUD?.(this.game.stats);
      const p = new THREE.Vector3(npc.wx, 2.5, npc.wz);
      p.project(this.game.camera);
      const sx=(p.x*.5+.5)*innerWidth, sy=(-p.y*.5+.5)*innerHeight;
      window.showCoinPop?.(sx, sy-30, `+${npc.coins}🪙`);
      npc._coinsGiven = true;
    }

    const line = npc.lines[npc._lineIndex % npc.lines.length];
    npc._lineIndex++;
    this._showBubble(npc, `${npc.name}: ${line}`);

    const dur = (3.2 + line.length * 0.05) * 1000;
    setTimeout(() => {
      npc._talking = false;
      npc._talkCooldown = 10 + Math.random() * 8;
    }, dur);
  }

  _showBubble(npc, text) {
    this._activeNPC   = npc;
    this._bubbleTimer = 3.5 + text.length * 0.04;
    document.getElementById('npc-bubble-inner').textContent = text;
    this._bubble.style.opacity = '1';
    this._positionBubble(npc);
  }

  _hideBubble() {
    this._bubble.style.opacity = '0';
    this._activeNPC = null;
  }

  _positionBubble(npc) {
    const p = new THREE.Vector3(npc.wx, 2.2, npc.wz);
    p.project(this.game.camera);
    if (p.z > 1) { this._bubble.style.opacity='0'; return; }
    this._bubble.style.left = ((p.x*.5+.5)*innerWidth)  + 'px';
    this._bubble.style.top  = ((-p.y*.5+.5)*innerHeight - 12) + 'px';
  }

  _updateTag(npc, dogX, dogZ) {
    const dist = Math.hypot(dogX - npc.wx, dogZ - npc.wz);
    if (dist > 20) { npc.tag.style.opacity='0'; return; }
    const p = new THREE.Vector3(npc.wx, 2.6, npc.wz);
    p.project(this.game.camera);
    if (p.z > 1) { npc.tag.style.opacity='0'; return; }
    npc.tag.style.left    = ((p.x*.5+.5)*innerWidth) + 'px';
    npc.tag.style.top     = ((-p.y*.5+.5)*innerHeight) + 'px';
    npc.tag.style.opacity = Math.min(1, (20-dist)/8).toString();
  }

  getAll() {
    return this.npcs.map(n => ({ x: n.wx*100, y: n.wz*100, type:'npc' }));
  }
}
