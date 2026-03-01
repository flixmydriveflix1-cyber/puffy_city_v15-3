// ════════════════════════════════════════════════════════════════
//  BirdSystem.js  —  Many types of birds flying in the sky
//
//  Bird types (all built from 3D geometry):
//    • sparrow    — small, brown, fast flapper, flocks
//    • seagull    — white, glides wide circles
//    • parrot     — colourful, medium speed
//    • hawk       — large, soars slow lazy circles
//    • swallow    — tiny, dart-fast, sharp turns
//    • crow       — black, medium, straight flights
//    • flamingo   — pink, slow, S-neck silhouette
// ════════════════════════════════════════════════════════════════

class BirdSystem {
  constructor(game) {
    this.game   = game;
    this.birds  = [];
    this._flocks = [];

    this._spawnAll();
  }

  // ── Build one bird mesh ───────────────────────────────────────
  _makeBirdMesh(cfg) {
    const g   = new THREE.Group();
    const mat = (c, e=0) => new THREE.MeshLambertMaterial({ color:c, emissive:e });

    const sc = cfg.size || 1;

    // Body
    const bodyGeo = new THREE.SphereGeometry(0.28*sc, 6, 4);
    bodyGeo.scale(1.8, 0.9, 1);
    const body = new THREE.Mesh(bodyGeo, mat(cfg.bodyColor));
    body.castShadow = false;
    g.add(body);

    // Head
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.18*sc, 6, 4),
      mat(cfg.headColor || cfg.bodyColor)
    );
    head.position.set(0.38*sc, 0.08*sc, 0);
    g.add(head);

    // Beak
    const beak = new THREE.Mesh(
      new THREE.ConeGeometry(0.05*sc, 0.22*sc, 4),
      mat(cfg.beakColor || 0xffaa00)
    );
    beak.rotation.z = -Math.PI / 2;
    beak.position.set(0.60*sc, 0.06*sc, 0);
    g.add(beak);

    // Tail
    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.06*sc, 0.30*sc, 4),
      mat(cfg.tailColor || cfg.bodyColor)
    );
    tail.rotation.z = Math.PI / 2;
    tail.position.set(-0.60*sc, 0, 0);
    g.add(tail);

    // Wings (two groups, pivot at body centre)
    const wingGeoL = new THREE.BufferGeometry();
    const wingGeoR = new THREE.BufferGeometry();
    // Wing shape: triangle-ish flat plane
    const wl = cfg.wingSpan * sc;
    const verts = new Float32Array([
       0,  0,  0,
       0,  0, -wl,
      -0.5*sc, 0.05*sc, -wl*0.5,
    ]);
    const vertsR = new Float32Array([
       0,  0,  0,
       0,  0,  wl,
      -0.5*sc, 0.05*sc, wl*0.5,
    ]);
    wingGeoL.setAttribute('position', new THREE.BufferAttribute(verts.slice(), 3));
    wingGeoR.setAttribute('position', new THREE.BufferAttribute(vertsR.slice(), 3));
    wingGeoL.computeVertexNormals();
    wingGeoR.computeVertexNormals();

    const wingMat = mat(cfg.wingColor || cfg.bodyColor);
    wingMat.side = THREE.DoubleSide;

    const wingL = new THREE.Mesh(wingGeoL, wingMat);
    const wingR = new THREE.Mesh(wingGeoR, wingMat.clone());
    g.add(wingL); g.add(wingR);

    // Special: flamingo neck/legs
    if (cfg.type === 'flamingo') {
      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04*sc, 0.04*sc, 0.6*sc, 5),
        mat(cfg.bodyColor)
      );
      neck.position.set(0.3*sc, 0.4*sc, 0);
      neck.rotation.z = 0.5;
      g.add(neck);
    }

    g._wingL = wingL;
    g._wingR = wingR;
    g._animPhase = Math.random() * Math.PI * 2;
    g._type = cfg.type;

    return g;
  }

  // ── Bird type definitions ─────────────────────────────────────
  _getBirdConfig(type) {
    const configs = {
      sparrow:  { type:'sparrow',  size:0.5, wingSpan:1.2, bodyColor:0x8B6914, headColor:0x6B3A10, wingColor:0x7a5a10, beakColor:0xFFAA44, flapSpeed:12, glideRatio:0.1, speed:14, altitude:[12,20], count:15 },
      seagull:  { type:'seagull',  size:1.1, wingSpan:2.0, bodyColor:0xfafafa, headColor:0xeeeeee, wingColor:0xdddddd, beakColor:0xffcc44, flapSpeed:3,  glideRatio:0.7, speed:9,  altitude:[18,35], count:8  },
      parrot:   { type:'parrot',   size:0.9, wingSpan:1.6, bodyColor:0x22cc44, headColor:0xff4400, wingColor:0x1aaa33, beakColor:0xffdd00, flapSpeed:8,  glideRatio:0.3, speed:11, altitude:[10,22], count:6  },
      hawk:     { type:'hawk',     size:1.6, wingSpan:2.8, bodyColor:0x8B4513, headColor:0x5c2a00, wingColor:0x6a3510, beakColor:0xffcc00, flapSpeed:1.5,glideRatio:0.9, speed:7,  altitude:[25,50], count:4  },
      swallow:  { type:'swallow',  size:0.4, wingSpan:1.0, bodyColor:0x002244, headColor:0x002244, wingColor:0x001133, beakColor:0xff8800, flapSpeed:16, glideRatio:0.05,speed:18, altitude:[8,18],  count:10 },
      crow:     { type:'crow',     size:0.95,wingSpan:1.7, bodyColor:0x111111, headColor:0x111111, wingColor:0x222222, beakColor:0x333333, flapSpeed:5,  glideRatio:0.4, speed:10, altitude:[12,25], count:7  },
      flamingo: { type:'flamingo', size:1.3, wingSpan:2.2, bodyColor:0xff88aa, headColor:0xff6688, wingColor:0xff99bb, beakColor:0xff2244, flapSpeed:2.5,glideRatio:0.6, speed:8,  altitude:[10,20], count:4  },
    };
    return configs[type] || configs.sparrow;
  }

  // ── Spawn all birds ───────────────────────────────────────────
  _spawnAll() {
    const types = ['sparrow','seagull','parrot','hawk','swallow','crow','flamingo'];
    for (const type of types) {
      const cfg = this._getBirdConfig(type);
      for (let i = 0; i < cfg.count; i++) {
        this._spawnBird(type, cfg, i);
      }
    }
  }

  _spawnBird(type, cfg, idx) {
    const mesh = this._makeBirdMesh(cfg);

    // Random starting position in a wide circle around origin
    const angle  = Math.random() * Math.PI * 2;
    const radius = 30 + Math.random() * 80;
    const alt    = cfg.altitude[0] + Math.random() * (cfg.altitude[1] - cfg.altitude[0]);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    mesh.position.set(x, alt, z);
    this.game.scene.add(mesh);

    // Sparrows form loose flocks (share a centre point)
    let flockCenter = null;
    if (type === 'sparrow') {
      const fi = Math.floor(idx / 4);
      if (!this._flocks[fi]) {
        this._flocks[fi] = {
          x: x + (Math.random()-0.5)*5,
          z: z + (Math.random()-0.5)*5,
          angle: Math.random()*Math.PI*2,
          speed: cfg.speed,
        };
      }
      flockCenter = this._flocks[fi];
    }

    const bird = {
      mesh, type, cfg,
      x, y: alt, z,
      // Flight path: orbit angle + drifting
      orbitAngle:  angle,
      orbitRadius: radius,
      orbitSpeed:  (Math.random()*.5+.5) * (Math.random()<.5?1:-1) * 0.008,
      orbitAltitude: alt,
      altDrift:    0,
      altTimer:    Math.random() * 5,
      // Banking/roll
      bankAngle:   0,
      // Flock reference (sparrows)
      flockCenter,
      // Animation
      animT:       Math.random() * Math.PI * 2,
      flapPhase:   Math.random() * Math.PI * 2,
      // For hawks: lazy thermal soar
      soarAngle:   Math.random() * Math.PI * 2,
    };
    this.birds.push(bird);
  }

  // ── Update ────────────────────────────────────────────────────
  update(dt) {
    const camX = this.game.camTarget.x;
    const camZ = this.game.camTarget.z;

    for (const b of this.birds) {
      this._updateBird(b, dt, camX, camZ);
      this._animateBird(b, dt);
    }

    // Drift flock centres
    for (const fl of this._flocks) {
      if (!fl) continue;
      fl.angle += fl.speed * 0.0006 * dt;
      fl.x = Math.cos(fl.angle) * 60 + camX;
      fl.z = Math.sin(fl.angle) * 60 + camZ;
    }
  }

  _updateBird(b, dt, camX, camZ) {
    const cfg = b.cfg;

    if (b.type === 'hawk') {
      // Hawk: slow lazy thermal soar in tight circles
      b.soarAngle += cfg.speed * dt * 0.04;
      const r = 18 + Math.sin(b.soarAngle * 0.3) * 5;
      b.x = camX + Math.cos(b.soarAngle) * r + Math.sin(b.soarAngle * 0.7) * 15;
      b.z = camZ + Math.sin(b.soarAngle) * r + Math.cos(b.soarAngle * 0.5) * 10;
      b.y = b.orbitAltitude + Math.sin(b.soarAngle * 0.4) * 4;
      b.bankAngle = -0.3;
    } else if (b.type === 'sparrow' && b.flockCenter) {
      // Sparrow: cluster around flock centre with jitter
      b.animT += dt * 2;
      const jx = Math.sin(b.animT * 1.3 + b.flapPhase) * 3;
      const jz = Math.cos(b.animT * 0.9 + b.flapPhase) * 3;
      b.x = b.flockCenter.x + jx;
      b.z = b.flockCenter.z + jz;
      b.y = b.orbitAltitude + Math.sin(b.animT * 0.8) * 1.5;
      b.bankAngle = Math.sin(b.animT) * 0.2;
    } else if (b.type === 'swallow') {
      // Swallow: fast darting zigzag
      b.orbitAngle += cfg.orbitSpeed * 3;
      b.animT += dt * 3;
      b.x = camX + Math.cos(b.orbitAngle) * b.orbitRadius + Math.sin(b.animT * 2.1) * 8;
      b.z = camZ + Math.sin(b.orbitAngle) * b.orbitRadius + Math.cos(b.animT * 1.7) * 8;
      b.y = b.orbitAltitude + Math.sin(b.animT * 1.5) * 2;
      b.bankAngle = Math.sin(b.animT * 2) * 0.4;
    } else {
      // Default: smooth orbit around camera with gentle altitude drift
      b.orbitAngle += b.orbitSpeed * cfg.speed * dt;
      b.altTimer   += dt;
      if (b.altTimer > 4) {
        b.altTimer = 0;
        b.altDrift = (Math.random() - 0.5) * 4;
      }
      b.y = b.orbitAltitude + Math.sin(b.altTimer * 0.4) * 2 + b.altDrift * 0.02;
      b.y = Math.max(cfg.altitude[0] * 0.7, Math.min(cfg.altitude[1] * 1.2, b.y));
      b.x = camX + Math.cos(b.orbitAngle) * b.orbitRadius;
      b.z = camZ + Math.sin(b.orbitAngle) * b.orbitRadius;
      // Bank into turns
      b.bankAngle += (b.orbitSpeed > 0 ? -0.25 : 0.25 - b.bankAngle) * dt * 3;
    }

    // Apply position & orient bird along flight direction
    b.mesh.position.set(b.x, b.y, b.z);

    // Face direction of movement
    const velX = b.mesh.position.x - (b._prevX || b.x);
    const velZ = b.mesh.position.z - (b._prevZ || b.z);
    if (Math.abs(velX) > 0.001 || Math.abs(velZ) > 0.001) {
      b.mesh.rotation.y = Math.atan2(velX, velZ);
    }
    b.mesh.rotation.z = b.bankAngle;
    b._prevX = b.x; b._prevZ = b.z;
  }

  _animateBird(b, dt) {
    b.flapPhase += dt * b.cfg.flapSpeed;
    const flapAmp = b.cfg.glideRatio < 0.5
      ? (0.5 + 0.5 * Math.sin(b.flapPhase * 0.3)) // mix flap & glide
      : 0.15; // mostly glide — small constant movement

    const wingAngle = Math.sin(b.flapPhase) * 0.8 * (1 - b.cfg.glideRatio) + flapAmp * 0.3;

    if (b.mesh._wingL) {
      b.mesh._wingL.rotation.z =  wingAngle;
      b.mesh._wingR.rotation.z = -wingAngle;
    }
  }
}
