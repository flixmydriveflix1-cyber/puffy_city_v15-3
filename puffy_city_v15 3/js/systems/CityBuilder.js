// ════════════════════════════════════════════════════════════════
//  CityBuilder.js v15 — Professional grid city, bug-free
//  Block grid: blocks are BLOCK x BLOCK with ROAD between them
//  Block center offset = BLOCK + ROAD = STEP
// ════════════════════════════════════════════════════════════════
class CityBuilder {
  constructor(scene, mapManager) {
    this.scene = scene;
    this.mm    = mapManager;
    this.BLOCK = 30;
    this.ROAD  = 10;
    this.STEP  = 40;  // BLOCK + ROAD
    this._build();
  }

  /* ─── primitives ─────────────────────────────────────────────── */
  _box(w, h, d, col, x, y, z, ry = 0) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshPhongMaterial({ color: col, shininess: 30, specular: 0x222222 })
    );
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    this.scene.add(m);
    return m;
  }
  _cyl(rt, rb, h, col, x, y, z, seg = 16) {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(rt, rb, h, seg),
      new THREE.MeshPhongMaterial({ color: col, shininess: 30, specular: 0x222222 })
    );
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    this.scene.add(m);
    return m;
  }
  _sph(r, col, x, y, z) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(r, 12, 8),
      new THREE.MeshPhongMaterial({ color: col, shininess: 30, specular: 0x222222 })
    );
    m.position.set(x, y, z);
    m.castShadow = true;
    this.scene.add(m);
    return m;
  }
  _cone(r, h, col, x, y, z, seg = 8) {
    const m = new THREE.Mesh(
      new THREE.ConeGeometry(r, h, seg),
      new THREE.MeshPhongMaterial({ color: col, shininess: 30, specular: 0x222222 })
    );
    m.position.set(x, y, z);
    m.castShadow = true;
    this.scene.add(m);
    return m;
  }
  _glass(w, h, d, col, x, y, z) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5 })
    );
    m.position.set(x, y, z);
    this.scene.add(m);
    return m;
  }

  /* ─── register building AABB with dog collision ───────────────── */
  _coll(cx, cz, hw, hd) {
    const reg = () => {
      const dog = window.GS?.game3d?.dog;
      if (dog) dog.registerCollider(cx, cz, hw, hd);
      else setTimeout(reg, 800);
    };
    reg();
  }

  /* ─── GLB loader — ground anchored ───────────────────────────── */
  _glb(path, x, z, scale = 1, ry = 0) {
    if (!THREE.GLTFLoader) return;
    new THREE.GLTFLoader().load(path, (gltf) => {
      const root = gltf.scene;
      root.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
      const b  = new THREE.Box3().setFromObject(root);
      const sz = new THREE.Vector3(); b.getSize(sz);
      const s  = scale / Math.max(sz.x, sz.y, sz.z, 1);
      root.scale.setScalar(s);
      const b2 = new THREE.Box3().setFromObject(root);
      root.position.set(x, -b2.min.y, z);
      root.rotation.y = ry;
      this.scene.add(root);
    }, undefined, () => {});
  }

  /* ─── decorative elements ─────────────────────────────────────── */
  _tree(x, z, h = 5, col = 0x2d7a22) {
    this._cyl(0.25, 0.38, h, 0x8b5e3c, x, h / 2, z, 7);
    this._sph(1.3 + h * 0.14, col, x, h + 1.1, z);
  }
  _pine(x, z, h = 8) {
    this._cyl(0.18, 0.28, h, 0x7a4a20, x, h / 2, z, 6);
    for (let i = 0; i < 3; i++) {
      const y = h * (0.38 + i * 0.24), r = 1.6 - i * 0.4;
      this._cone(r, 2.5, 0x1a5c10, x, y, z, 8);
    }
  }
  _palm(x, z) {
    const h = 7 + Math.random() * 3;
    this._cyl(0.18, 0.26, h, 0xaa8833, x, h / 2, z, 8);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      this._box(3.5, 0.18, 0.4, 0x2a8a1a, x + Math.cos(a) * 1.8, h + 0.2, z + Math.sin(a) * 1.8, a);
    }
  }
  _bench(x, z, ry = 0) {
    this._box(2.2, 0.14, 0.5, 0xaa8844, x, 0.6, z, ry);
    this._box(2.2, 0.6, 0.1, 0xaa8844, x, 0.66, z + 0.21, ry);
    [-0.95, 0.95].forEach(s => this._box(0.1, 0.55, 0.48, 0x886633, x + s * 1.0 * Math.cos(ry), 0.28, z + s * 1.0 * Math.sin(ry), ry));
  }
  _lamp(x, z) {
    this._cyl(0.05, 0.08, 4.5, 0x333344, x, 2.25, z, 6);
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffbb })
    );
    glow.position.set(x, 4.7, z);
    this.scene.add(glow);
  }
  _fountain(x, z) {
    this._cyl(3.8, 4.2, 0.55, 0xccbbaa, x, 0.28, z, 32);
    this._cyl(2.4, 2.4, 0.3, 0x4488ff, x, 0.6, z, 24);
    this._cyl(0.18, 0.28, 2.8, 0xccbbaa, x, 1.4, z, 8);
    this._sph(0.42, 0x66aaff, x, 3.0, z);
  }
  _traffLight(x, z) {
    this._cyl(0.08, 0.10, 3.8, 0x222222, x, 1.9, z, 6);
    this._box(0.45, 1.3, 0.35, 0x111111, x, 4.2, z);
    [[0.4, 0xff2200], [0, 0xffaa00], [-0.4, 0x22cc22]].forEach(([oy, col]) => {
      this._sph(0.1, col, x, 4.2 + oy, z + 0.18);
    });
  }

  /* ─── Building blocks (each fits inside BLOCK x BLOCK) ────────── */

  _plazaBlock(bx, bz) {
    // Stone plaza floor
    const pf = new THREE.Mesh(
      new THREE.PlaneGeometry(28, 28),
      new THREE.MeshPhongMaterial({ color: 0xd6cbb8 , shininess: 25 })
    );
    pf.rotation.x = -Math.PI / 2; pf.position.set(bx, 0.04, bz);
    pf.receiveShadow = true; this.scene.add(pf);
    this._fountain(bx, bz);
    // Obelisk
    this._cyl(0.28, 0.9, 16, 0x998855, bx, 8, bz + 10, 4);
    this._cone(0.65, 2, 0xffcc33, bx, 17, bz + 10, 4);
    // Corner trees & lamps
    [[-10, -10], [10, -10], [-10, 10], [10, 10]].forEach(([ox, oz]) => {
      this._tree(bx + ox, bz + oz, 6);
      this._lamp(bx + ox * 0.6, bz + oz * 0.6);
    });
    [[6, 0], [-6, 0], [0, 6], [0, -6]].forEach(([ox, oz]) => this._bench(bx + ox, bz + oz));
  }

  _residentialBlock(bx, bz) {
    const houses = [
      { ox: -7, oz: -7, w: 10, d: 9, h: 6, c: 0xe8d5b0, r: 0x8b2222 },
      { ox:  7, oz: -7, w: 9,  d: 9, h: 7, c: 0xd4b896, r: 0x992233 },
      { ox: -7, oz:  7, w: 10, d: 8, h: 5.5, c: 0xddc8a0, r: 0x7a1f1f },
      { ox:  7, oz:  7, w: 9,  d: 9, h: 7, c: 0xc8aa80, r: 0xaa3333 },
    ];
    houses.forEach(hd => {
      const x = bx + hd.ox, z = bz + hd.oz;
      this._box(hd.w, hd.h, hd.d, hd.c, x, hd.h / 2, z);
      this._cone(Math.max(hd.w, hd.d) * 0.6, 3.2, hd.r, x, hd.h + 1.6, z, 4);
      this._box(1.1, 2.0, 0.14, 0x6b3a1f, x, 1.0, z - hd.d / 2 - 0.04);
      [-2.2, 2.2].forEach(wx => this._glass(1.3, 1.1, 0.12, 0xaadeff, x + wx, hd.h * 0.58, z - hd.d / 2 - 0.04));
      this._box(0.65, 1.8, 0.65, 0x666655, x + hd.w / 4, hd.h + 2.2, z + hd.d / 4);
      this._sph(1.0, 0x228822, x - hd.w / 2 - 1.0, 0.5, z);
      this._coll(x, z, hd.w / 2 + 0.4, hd.d / 2 + 0.4);
    });
    // Path between houses
    this._box(3.5, 0.13, 28, 0xb8a882, bx, 0.07, bz);
    this._box(28, 0.13, 3.5, 0xb8a882, bx, 0.07, bz);
  }

  _officeBlock(bx, bz, h = 28) {
    this._box(22, h, 22, 0x5a6f88, bx, h / 2, bz);
    this._box(24, 1.2, 24, 0x4a5f78, bx, h + 0.6, bz);
    const wmat = new THREE.MeshPhongMaterial({ color: 0x88ccff, transparent: true, opacity: 0.55, shininess: 200, specular: 0xffffff });
    const rows = Math.floor(h / 3.5), cols = 4;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const wx = bx - 8 + c * 5.5, wy = 2.5 + r * 3.5 + 1.0;
      [bz - 11.1, bz + 11.1].forEach(wz => {
        const wn = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.0, 0.14), wmat);
        wn.position.set(wx, wy, wz); this.scene.add(wn);
      });
      [bx - 11.1, bx + 11.1].forEach(wx2 => {
        const wn = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.0, 3.0), wmat);
        wn.position.set(wx2, wy, bz - 8 + c * 5.5); this.scene.add(wn);
      });
    }
    this._coll(bx, bz, 11.5, 11.5);
  }

  _hotelBlock(bx, bz) {
    this._box(18, 38, 18, 0x8877aa, bx, 19, bz);
    this._box(20, 1.4, 20, 0x7766aa, bx, 38.7, bz);
    this._glass(16, 38, 0.15, 0xccddff, bx, 19, bz - 9.1);
    this._glass(16, 38, 0.15, 0xccddff, bx, 19, bz + 9.1);
    this._glass(0.15, 38, 16, 0xccddff, bx - 9.1, 19, bz);
    this._glass(0.15, 38, 16, 0xccddff, bx + 9.1, 19, bz);
    // Canopy
    this._box(10, 0.4, 4, 0x5566aa, bx, 3.0, bz - 10.5);
    // Rooftop pool
    this._box(10, 0.4, 6, 0x22aacc, bx, 39.5, bz);
    this._coll(bx, bz, 9.5, 9.5);
  }

  _commercialBlock(bx, bz) {
    this._box(26, 14, 26, 0x7799cc, bx, 7, bz);
    this._box(28, 1.3, 28, 0x6688bb, bx, 14.65, bz);
    this._glass(24, 14, 0.18, 0x99ddff, bx, 7, bz - 13.1);
    this._glass(24, 14, 0.18, 0x99ddff, bx, 7, bz + 13.1);
    this._glass(0.18, 14, 24, 0x99ddff, bx - 13.1, 7, bz);
    this._glass(0.18, 14, 24, 0x99ddff, bx + 13.1, 7, bz);
    // Sign board
    this._box(14, 2.2, 0.28, 0xff6622, bx, 14 + 1.8, bz - 13.2);
    // Entrance canopy
    this._box(10, 0.38, 3.8, 0x3355aa, bx, 2.8, bz - 14.9);
    this._coll(bx, bz, 13.5, 13.5);
  }

  _townHallBlock(bx, bz) {
    this._box(26, 11, 22, 0xeedd99, bx, 5.5, bz);
    this._box(26, 1.3, 22, 0xddcc88, bx, 11.65, bz);
    [-9, -4.5, 0, 4.5, 9].forEach(ox => this._cyl(0.8, 1.0, 10, 0xf0e0b0, bx + ox, 5, bz - 11.1));
    // Dome
    const dg = new THREE.Mesh(
      new THREE.SphereGeometry(6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshPhongMaterial({ color: 0x997733 , shininess: 25 })
    );
    dg.position.set(bx, 12.4, bz); dg.castShadow = true; this.scene.add(dg);
    // Flagpole
    this._cyl(0.1, 0.1, 7.5, 0x888888, bx, 15, bz);
    this._box(2.8, 0.14, 1.8, 0xff2200, bx + 1.4, 18.5, bz);
    this._coll(bx, bz, 13.5, 11.5);
  }

  _hospitalBlock(bx, bz) {
    this._box(28, 14, 22, 0xfafafa, bx, 7, bz);
    this._box(28, 1.0, 22, 0xdddddd, bx, 14.5, bz);
    // Red cross
    const rm = new THREE.MeshBasicMaterial({ color: 0xdd1111 });
    const ch = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.0, 0.4), rm);
    ch.position.set(bx, 16, bz - 11.1); this.scene.add(ch);
    const cv = new THREE.Mesh(new THREE.BoxGeometry(1.0, 3.5, 0.4), rm);
    cv.position.set(bx, 16, bz - 11.1); this.scene.add(cv);
    // Windows
    const wm = new THREE.MeshPhongMaterial({ color: 0x99ccee, transparent: true, opacity: 0.5, shininess: 180, specular: 0xeeeeff });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
      const wn = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 0.2), wm);
      wn.position.set(bx - 10 + c * 5, 3 + r * 4, bz - 11.1); this.scene.add(wn);
    }
    this._box(8, 0.34, 4, 0xeeeeee, bx, 2.8, bz - 13.2);
    this._coll(bx, bz, 14.5, 11.5);
  }

  _churchBlock(bx, bz) {
    this._box(18, 13, 26, 0xf5f0e8, bx, 6.5, bz);
    this._box(5.5, 22, 5.5, 0xf5f0e8, bx - 9, 11, bz - 10);
    this._cone(4.2, 5, 0x884422, bx - 9, 22.5, bz - 10, 8);
    const rw = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 16),
      new THREE.MeshBasicMaterial({ color: 0xff9966, side: THREE.DoubleSide })
    );
    rw.position.set(bx, 8.5, bz - 13.1); rw.rotation.y = Math.PI; this.scene.add(rw);
    this._coll(bx, bz, 9.5, 13.5);
    this._coll(bx - 9, bz - 10, 3.5, 3.5);
  }

  _parkBlock(bx, bz) {
    const gf = new THREE.Mesh(
      new THREE.PlaneGeometry(28, 28),
      new THREE.MeshPhongMaterial({ color: 0x3a9a28 , shininess: 25 })
    );
    gf.rotation.x = -Math.PI / 2; gf.position.set(bx, 0.05, bz);
    gf.receiveShadow = true; this.scene.add(gf);
    // Pond
    this._cyl(5, 5.5, 0.3, 0x2255dd, bx, 0.16, bz, 24);
    const pk = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6, 0.25, 24), new THREE.MeshPhongMaterial({ color: 0xaa9955 , shininess: 25 }));
    pk.position.set(bx, 0.09, bz); this.scene.add(pk);
    // Ring path
    const path = new THREE.Mesh(
      new THREE.RingGeometry(6.0, 7.5, 32),
      new THREE.MeshPhongMaterial({ color: 0xd4c89a, side: THREE.DoubleSide , shininess: 25 })
    );
    path.rotation.x = -Math.PI / 2; path.position.set(bx, 0.06, bz); this.scene.add(path);
    // Trees ring
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      const tx = bx + Math.cos(a) * 11, tz = bz + Math.sin(a) * 11;
      i % 3 === 0 ? this._pine(tx, tz, 9) : this._tree(tx, tz, 5 + Math.random() * 3);
      this._lamp(bx + Math.cos(a) * 8, bz + Math.sin(a) * 8);
    }
    [[5.5, 0], [-5.5, 0], [0, 5.5], [0, -5.5]].forEach(([ox, oz]) => this._bench(bx + ox, bz + oz));
  }

  _industrialBlock(bx, bz) {
    this._box(24, 10, 20, 0x777766, bx, 5, bz);
    for (let i = 0; i < 6; i++) this._box(24, 0.55, 2, 0x888877, bx, 10.3, bz - 8 + i * 2.5);
    this._cyl(1.1, 1.4, 18, 0x555544, bx + 10, 9, bz, 8);
    this._cyl(1.4, 0.7, 2, 0x444433, bx + 10, 18.5, bz, 8);
    this._box(8, 0.28, 4, 0x666655, bx - 8, 0.14, bz - 12);
    this._coll(bx, bz, 12.5, 10.5);
  }

  _skyscraperBlock(bx, bz, h = 45, col = 0x445566) {
    const W = 16, D = 16;
    this._box(W, h, D, col, bx, h / 2, bz);
    this._box(W + 1.5, 1.5, D + 1.5, 0x334455, bx, h + 0.75, bz);
    // Antenna
    this._cyl(0.08, 0.08, 8, 0xaaaaaa, bx, h + 5, bz, 4);
    // Glass curtain all 4 sides
    const wm2 = new THREE.MeshPhongMaterial({ color: 0x99ddff, transparent: true, opacity: 0.5, shininess: 200, specular: 0xffffff });
    const rows = Math.floor(h / 3.0);
    for (let r = 0; r < rows; r++) {
      const wy = 2 + r * 3.0 + 1.1;
      for (let c = 0; c < 4; c++) {
        const offset = -5.5 + c * 3.8;
        [bz - D / 2 - 0.08, bz + D / 2 + 0.08].forEach(wz => {
          const wn = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.0, 0.12), wm2);
          wn.position.set(bx + offset, wy, wz); this.scene.add(wn);
        });
        [bx - W / 2 - 0.08, bx + W / 2 + 0.08].forEach(wx => {
          const wn = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.0, 2.8), wm2);
          wn.position.set(wx, wy, bz + offset); this.scene.add(wn);
        });
      }
    }
    this._coll(bx, bz, W / 2 + 0.5, D / 2 + 0.5);
  }

  /* ─── Roads ───────────────────────────────────────────────────── */
  _roads() {
    const S  = this.STEP, R = this.ROAD;
    const rM = new THREE.MeshPhongMaterial({ color: 0x1e1e1e , shininess: 25 });
    const swM = new THREE.MeshPhongMaterial({ color: 0xc2b090 , shininess: 25 });
    const lM  = new THREE.MeshPhongMaterial({ color: 0xffffff , shininess: 25 });

    for (let i = -3; i <= 3; i++) {
      // Horizontal road (runs along X)
      const rh = new THREE.Mesh(new THREE.BoxGeometry(280, 0.13, R), rM);
      rh.position.set(0, 0.065, i * S); rh.receiveShadow = true; this.scene.add(rh);
      // Vertical road (runs along Z)
      const rv = new THREE.Mesh(new THREE.BoxGeometry(R, 0.13, 280), rM);
      rv.position.set(i * S, 0.065, 0); rv.receiveShadow = true; this.scene.add(rv);
      // Sidewalks
      [-1, 1].forEach(s => {
        const swH = new THREE.Mesh(new THREE.BoxGeometry(280, 0.18, 2.4), swM);
        swH.position.set(0, 0.09, i * S + s * (R / 2 + 1.2)); swH.receiveShadow = true; this.scene.add(swH);
        const swV = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 280), swM);
        swV.position.set(i * S + s * (R / 2 + 1.2), 0.09, 0); swV.receiveShadow = true; this.scene.add(swV);
      });
      // Lane dashes (horizontal)
      for (let d = -7; d <= 7; d++) {
        const dsh = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.13, 0.35), lM);
        dsh.position.set(d * 20, 0.066, i * S); this.scene.add(dsh);
        const dsv = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.13, 4.5), lM);
        dsv.position.set(i * S, 0.066, d * 20); this.scene.add(dsv);
      }
    }
    // Traffic lights at inner intersections
    [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].forEach(([ci, cj]) => {
      this._traffLight(ci * S + R / 2 + 1.5, cj * S + R / 2 + 1.5);
    });
  }

  /* ─── Main build ──────────────────────────────────────────────── */
  _build() {
    this._roads();

    const S = this.STEP;
    const layout = [
      // Center
      { c: 0,  r: 0,  type: 'plaza' },
      // Inner ring (distance 1 from center)
      { c: -1, r: 0,  type: 'townhall' },
      { c:  1, r: 0,  type: 'hospital' },
      { c:  0, r: -1, type: 'church' },
      { c:  0, r:  1, type: 'park' },
      { c: -1, r: -1, type: 'office' },
      { c:  1, r: -1, type: 'hotel' },
      { c: -1, r:  1, type: 'commercial' },
      { c:  1, r:  1, type: 'office2' },
      // Mid ring (distance 2)
      { c: -2, r:  0, type: 'residential' },
      { c:  2, r:  0, type: 'residential' },
      { c:  0, r: -2, type: 'residential' },
      { c:  0, r:  2, type: 'park' },
      { c: -2, r: -1, type: 'skyscraper' },
      { c:  2, r: -1, type: 'skyscraper2' },
      { c: -2, r:  1, type: 'industrial' },
      { c:  2, r:  1, type: 'residential' },
      { c: -1, r: -2, type: 'residential' },
      { c:  1, r: -2, type: 'residential' },
      { c: -1, r:  2, type: 'park' },
      { c:  1, r:  2, type: 'residential' },
      // Far corners
      { c: -2, r: -2, type: 'industrial' },
      { c:  2, r: -2, type: 'residential' },
      { c: -2, r:  2, type: 'park' },
      { c:  2, r:  2, type: 'residential' },
      // Outer ring
      { c: -3, r:  0, type: 'residential' },
      { c:  3, r:  0, type: 'residential' },
      { c:  0, r: -3, type: 'residential' },
      { c:  0, r:  3, type: 'park' },
      { c: -3, r: -1, type: 'residential' },
      { c:  3, r: -1, type: 'residential' },
      { c: -3, r:  1, type: 'industrial' },
      { c:  3, r:  1, type: 'residential' },
      { c: -1, r: -3, type: 'residential' },
      { c:  1, r: -3, type: 'residential' },
      { c: -1, r:  3, type: 'residential' },
      { c:  1, r:  3, type: 'residential' },
    ];

    for (const b of layout) {
      const bx = b.c * S, bz = b.r * S;
      switch (b.type) {
        case 'plaza':        this._plazaBlock(bx, bz);          break;
        case 'townhall':     this._townHallBlock(bx, bz);        break;
        case 'hospital':     this._hospitalBlock(bx, bz);        break;
        case 'church':       this._churchBlock(bx, bz);          break;
        case 'park':         this._parkBlock(bx, bz);            break;
        case 'commercial':   this._commercialBlock(bx, bz);      break;
        case 'hotel':        this._hotelBlock(bx, bz);           break;
        case 'office':       this._officeBlock(bx, bz, 32);      break;
        case 'office2':      this._officeBlock(bx, bz, 24);      break;
        case 'skyscraper':   this._skyscraperBlock(bx, bz, 50, 0x334455); break;
        case 'skyscraper2':  this._skyscraperBlock(bx, bz, 42, 0x443355); break;
        case 'residential':  this._residentialBlock(bx, bz);     break;
        case 'industrial':   this._industrialBlock(bx, bz);      break;
      }
    }

    // Street lamps on all roads
    for (let i = -3; i <= 3; i++) {
      for (let d = -3; d <= 3; d++) {
        const roadOffset = this.ROAD / 2 + 2;
        this._lamp(i * S - roadOffset, d * S + S / 3);
        this._lamp(i * S - roadOffset, d * S - S / 3);
      }
    }

    // ── GLB landmark models — all real files from assets/sprites/3d/models1/ ──
    const SG = this.STEP;
    // Skyscrapers outer ring
    this._glb('assets/sprites/3d/models1/Skyscraper.glb',          -2*SG+8,  -3*SG+8, 50, 0);
    this._glb('assets/sprites/3d/models1/Skyscraper (1).glb',       2*SG-8,  -3*SG+8, 45, 0.4);
    this._glb('assets/sprites/3d/models1/Skyscraper (2).glb',      -3*SG+8,  -2*SG+8, 48, 0.8);
    this._glb('assets/sprites/3d/models1/Skyscraper (3).glb',       3*SG-8,  -1*SG+8, 42, 0);
    this._glb('assets/sprites/3d/models1/Skyscraper (4).glb',      -3*SG+8,   2*SG-8, 44, 1.2);
    this._glb('assets/sprites/3d/models1/Skyscrapers.glb',          3*SG-8,   2*SG-8, 30, 0);
    // Mid-city buildings
    this._glb('assets/sprites/3d/models1/Big Building.glb',        -2*SG+8,   2*SG-8, 36, 0);
    this._glb('assets/sprites/3d/models1/Large Building.glb',       2*SG-8,   2*SG-8, 34, Math.PI);
    this._glb('assets/sprites/3d/models1/Large Building copy.glb', -2*SG+8,   0,      32, 0.5);
    this._glb('assets/sprites/3d/models1/Building.glb',             1*SG+8,  -2*SG+8, 28, 0);
    this._glb('assets/sprites/3d/models1/Building (1).glb',        -1*SG-8,  -2*SG+8, 28, Math.PI);
    this._glb('assets/sprites/3d/models1/Apartment building.glb',   2*SG-8,   0,      26, 0);
    // Special structures
    this._glb('assets/sprites/3d/models1/Castle.glb',               0,        3*SG,   20, 0);
    this._glb('assets/sprites/3d/models1/Farm.glb',                -3*SG+8,   3*SG-8, 16, 0);
    this._glb('assets/sprites/3d/models1/Barracks.glb',             3*SG-8,  -3*SG+8, 16, 0);
    this._glb('assets/sprites/3d/models1/Urban Park v1.glb',        0,        1*SG,   24, 0);
    this._glb('assets/sprites/3d/models1/Bridge.glb',               3*SG,     0,      20, Math.PI/2);
    // Parked vehicles
    this._glb('assets/sprites/3d/models1/Car.glb',                 -SG/2+5,  -this.ROAD/2-3, 8, 0);
    this._glb('assets/sprites/3d/models1/CAR Model.glb',            SG/2-5,  -this.ROAD/2-3, 7, Math.PI);
    this._glb('assets/sprites/3d/models1/Bus.glb',                  0,        SG/2,          10, Math.PI/2);
    this._glb('assets/sprites/3d/models1/Jeep.glb',                -SG+5,    this.ROAD/2+3,   7, 0.2);
    this._glb('assets/sprites/3d/models1/Motorcycle.glb',           SG-5,    this.ROAD/2+3,   5, -0.3);
    this._glb('assets/sprites/3d/models1/Buggy.glb',               -2*SG+5,  this.ROAD/2+3,   6, 0);
    // Street props
    this._glb('assets/sprites/3d/models1/Traffic light.glb',        SG/2+2,  -SG/2+2,  6, 0);
    this._glb('assets/sprites/3d/models1/Stop sign.glb',           -SG/2-2,  -SG/2+2,  4, 0);
    // Animals in parks
    this._glb('assets/sprites/3d/models1/Deer.glb',                 3,        1*SG+8,  5, 0);
    this._glb('assets/sprites/3d/models1/Deer (1).glb',             8,        1*SG+5,  5, 0.8);
    this._glb('assets/sprites/3d/models1/Horse.glb',               -3*SG+10,  3*SG-10, 7, 0);
    this._glb('assets/sprites/3d/models1/Cow.glb',                 -3*SG+16,  3*SG-10, 6, 0.4);
    this._glb('assets/sprites/3d/models1/Stag.glb',                 2*SG-14,  1*SG+8,  6, 1.0);
    // Nature
    this._glb('assets/sprites/3d/models1/Rock.glb',                -2*SG+14,  2*SG-5,  4, 0);
    this._glb('assets/sprites/3d/models1/Rock (1).glb',             2*SG-14,  2*SG-5,  4, 0.5);
    this._glb('assets/sprites/3d/models1/Mountains.glb',           -3*SG-10, -3*SG-10, 30, 0);
    this._glb('assets/sprites/3d/models1/Low-poly landscape.glb',   3*SG+10,  3*SG+10, 25, 0);
    // Catalog items
    this._glb('assets/sprites/3d/albero/albero_obj/model.glb',      5,        1*SG+12, 10, 0);
    this._glb('assets/sprites/3d/albero/albero_obj/model.glb',     -5,        1*SG+12, 10, 0.5);
    this._glb('assets/sprites/3d/casa/log_cabin/model.glb',        -3*SG+14,  3*SG-16, 12, 0);
    this._glb('assets/sprites/3d/mattone/brick_wall/model.glb',     2*SG-12,  2*SG-12,  5, 0);
  }
}
