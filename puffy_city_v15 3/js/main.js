// ════════════════════════════════════════════════════════════════
//  main.js  —  World Builder con Puffy il cane
// ════════════════════════════════════════════════════════════════

class Game3D {
  constructor(container) {
    this.container = container;
    this.clock     = { prev: performance.now() };

    // Camera
    this.camAngle  = Math.PI * 0.75;
    this.camPitch  = 0.55;
    this.camDist   = 65;
    this.camTarget = new THREE.Vector3(0, 0, 0);

    // Input
    this._orbitDrag = false;
    this._panDrag   = false;
    this._lastX = 0; this._lastY = 0;
    this._touches   = {};
    this._rc     = new THREE.Raycaster();
    this._ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._mouse  = new THREE.Vector2();

    // Placement
    this._placing        = false;
    this._placeItem      = null;
    this._placeGhost     = null;
    this._placeRot       = 0;
    this._placeScaleMult = 1.0;

    // Move mode
    this._movingObj  = null;
    this._moveGhost  = null;

    // World
    this.mapManager  = null;
    this.shop        = null;
    this.stats       = null;
    this.coinSpawner = null;
    this.dog         = null;
    this.npcManager  = null;
    this.birdSystem  = null;
    this._groundMesh = null;
    this._gridMesh   = null;
    this._groundX = 0; this._groundZ = 0;
    this._saveTmr = 0;
    this._mmTmr   = 0;
    this._clouds  = [];

    // GTA/POV mode
    this._povMode   = false;
    this._gtaCamX   = null;
    this._gtaCamZ   = null;
    this._povPitch  = 0;    // vertical aim: -0.65=up, +0.65=down

    // Day/Night cycle  (0=dawn, 0.25=noon, 0.5=dusk, 0.75=midnight)
    this._dayTime   = 0.22;   // start near dawn
    this._daySpeed  = 0.0008; // full cycle in ~21 min real time
    this._sunLight  = null;
    this._moonLight = null;
    this._skyDome   = null;

    // Missions
    this._missions  = [];
    this._activeMission = null;

    this._init();
  }

  _init() {
    this._setupRenderer();
    this._setupScene();
    this._setupCamera();
    this._setupLights();
    this._setupGround();
    this._setupSky();
    this._setupInput();
    this._buildWorld();
    this._setupContextMenu();
    this.stats       = new StatsManager(this);
    this.coinSpawner = new CoinSpawner(this);
    this.dog         = new DogController(this);
    this.vehicleSystem = new VehicleSystem(this);
    this.npcManager  = new NPCManager(this);
    this.birdSystem  = new BirdSystem(this);
    this.shop        = new ShopScene(this);
    window.GS.game3d = this;
    window.setLoadProg?.(100);
    setTimeout(() => window.hideLoading?.(), 400);
    this._loop();
  }

  _setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      logarithmicDepthBuffer: true,
      precision: 'highp'
    });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2.5));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type    = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping       = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.35;
    this.renderer.outputEncoding    = THREE.sRGBEncoding;
    this.renderer.physicallyCorrectLights = true;
    this.container.appendChild(this.renderer.domElement);
    addEventListener('resize', () => {
      this.camera.aspect = innerWidth / innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(innerWidth, innerHeight);
    });
  }

  _setupScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x6ab8f0);
    this.scene.fog = new THREE.FogExp2(0x6ab8f0, 0.0025);  // reduced fog density
  }

  _setupCamera() {
    this.camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 1200);
    this._applyCamera();
  }

  _applyCamera() {
    const t  = this.camTarget;

    if (this._povMode && this.dog) {
      const dogX = this.dog.getX(), dogZ = this.dog.getZ();
      const fwdX = Math.sin(this.camAngle), fwdZ = Math.cos(this.camAngle);
      const camDist = 9, camH = 3.2;
      const idealX = dogX - fwdX * camDist, idealZ = dogZ - fwdZ * camDist;
      if (this._gtaCamX === null || this._gtaCamX === undefined) {
        this._gtaCamX = idealX; this._gtaCamZ = idealZ;
      }
      this._gtaCamX += (idealX - this._gtaCamX) * 0.18;
      this._gtaCamZ += (idealZ - this._gtaCamZ) * 0.18;
      this.camera.position.set(this._gtaCamX, camH, this._gtaCamZ);
      // Vertical aiming: _povPitch (-0.65=look up, +0.65=look down)
      const pitch = this._povPitch || 0;
      const lookDist = 25;
      this.camera.lookAt(dogX + fwdX * lookDist, 1.4 - pitch * lookDist, dogZ + fwdZ * lookDist);
      if (this.scene.fog) this.scene.fog.density = 0.003;
      return;
    }
    this._gtaCamX = null; this._gtaCamZ = null;
    if (this.scene.fog) this.scene.fog.density = 0.0025;

    const sp = Math.sin(this.camPitch), cp = Math.cos(this.camPitch);
    const sa = Math.sin(this.camAngle), ca = Math.cos(this.camAngle);
    this.camera.position.set(
      t.x + this.camDist * sa * sp,
      Math.max(2, this.camDist * cp + 1.5),
      t.z + this.camDist * ca * sp
    );
    this.camera.lookAt(t.x, t.y + 1.5, t.z);
  }

  _setupLights() {
    // Ambient — warm, gentle
    this._ambLight = new THREE.AmbientLight(0xfff6ee, 0.35);
    this.scene.add(this._ambLight);

    // Primary sun — warm directional with sharp shadows
    this.sun = new THREE.DirectionalLight(0xfff0cc, 2.8);
    this.sun.position.set(400, 500, -200);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.width  = 4096;
    this.sun.shadow.mapSize.height = 4096;
    this.sun.shadow.camera.near   = 1;
    this.sun.shadow.camera.far    = 1200;
    this.sun.shadow.camera.left   = -350;
    this.sun.shadow.camera.right  = 350;
    this.sun.shadow.camera.top    = 350;
    this.sun.shadow.camera.bottom = -350;
    this.sun.shadow.bias    = -0.00015;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun);

    // Moon — cool blue low-intensity
    this._moonLight = new THREE.DirectionalLight(0x8899ee, 0);
    this._moonLight.position.set(-300, 200, 200);
    this.scene.add(this._moonLight);

    // Sky fill — cool blue bounce from sky
    const skyFill = new THREE.DirectionalLight(0x6699cc, 0.55);
    skyFill.position.set(-80, 120, 60);
    this.scene.add(skyFill);

    // Ground bounce — warm subtle
    const groundBounce = new THREE.DirectionalLight(0xbb9955, 0.18);
    groundBounce.position.set(0, -50, 0);
    this.scene.add(groundBounce);

    // Hemisphere for smooth gradient sky/ground light
    this.scene.add(new THREE.HemisphereLight(0x88ccff, 0x55aa33, 0.6));
  }

  _setupGround() {
    const TILE = 800;
    // High-res ground with procedural texture baked into vertex colors
    const geo = new THREE.PlaneGeometry(TILE, TILE, 120, 120);
    const pos = geo.attributes.position;
    const colors = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getY(i); // PlaneGeometry y = z
      // Blend grass / asphalt near roads
      const nearRoadX = Math.abs(((x % 40) + 40) % 40 - 20) < 6;
      const nearRoadZ = Math.abs(((z % 40) + 40) % 40 - 20) < 6;
      const nearRoad  = nearRoadX || nearRoadZ;
      if (nearRoad) {
        // Asphalt
        const v = 0.12 + Math.random() * 0.04;
        colors.push(v, v, v);
      } else {
        // Grass — varied green
        const r = Math.random();
        colors.push(0.10 + r * 0.06, 0.42 + r * 0.18, 0.08 + r * 0.06);
      }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), 3));
    this._groundMesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({
      vertexColors: true,
    }));
    this._groundMesh.rotation.x = -Math.PI / 2;
    this._groundMesh.receiveShadow = true;
    this.scene.add(this._groundMesh);
    // Very subtle grid — barely visible
    this._gridMesh = new THREE.GridHelper(TILE, 160, 0x000000, 0x000000);
    this._gridMesh.material.opacity = 0.012;
    this._gridMesh.material.transparent = true;
    this._gridMesh.position.y = 0.015;
    this.scene.add(this._gridMesh);
  }

  _moveGround(x, z) {
    const snap = 200;
    const sx = Math.round(x / snap) * snap, sz = Math.round(z / snap) * snap;
    if (sx !== this._groundX || sz !== this._groundZ) {
      this._groundMesh.position.set(sx, 0, sz);
      this._gridMesh.position.set(sx, 0.01, sz);
      this._groundX = sx; this._groundZ = sz;
    }
  }

  _setupSky() {
    // Sky dome with gradient shader
    const domeGeo = new THREE.SphereGeometry(900, 32, 16);
    domeGeo.scale(-1, 1, 1);
    this._skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color(0x0a2a88) },
        bot: { value: new THREE.Color(0x5aaae0) }
      },
      vertexShader: 'varying vec3 vPos;void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 top,bot;varying vec3 vPos;void main(){float t=clamp((normalize(vPos).y+.05)/1.05,0.,1.);gl_FragColor=vec4(mix(bot,top,pow(t,.6)),1.);}',
    });
    this._skyDome = new THREE.Mesh(domeGeo, this._skyMat);
    this.scene.add(this._skyDome);

    // Sun sphere (moves with day-night cycle)
    this._sunSphere = new THREE.Mesh(
      new THREE.SphereGeometry(14, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfffacc })
    );
    this.scene.add(this._sunSphere);

    // Moon sphere
    this._moonSphere = new THREE.Mesh(
      new THREE.SphereGeometry(9, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xddddee, transparent: true, opacity: 0 })
    );
    this.scene.add(this._moonSphere);

    // Clouds
    const cloudTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const ctx = c.getContext('2d');
      for (let i = 0; i < 6; i++) {
        const ox = 60 + Math.random() * 136, oy = 80 + Math.random() * 96;
        const g = ctx.createRadialGradient(ox, oy, 4, ox, oy, 55 + Math.random() * 50);
        g.addColorStop(0, 'rgba(255,255,255,.92)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
      }
      return new THREE.CanvasTexture(c);
    })();
    for (let i = 0; i < 28; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: cloudTex, transparent: true,
        opacity: 0.55 + Math.random() * 0.3, depthWrite: false
      }));
      const sc = 40 + Math.random() * 70; sp.scale.set(sc, sc * 0.35, 1);
      const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 380;
      sp.position.set(Math.cos(a) * d, 65 + Math.random() * 60, Math.sin(a) * d);
      this.scene.add(sp);
      this._clouds.push({ s: sp, speed: 0.15 + Math.random() * 0.25, r: d, a, by: sp.position.y });
    }
  }

  _buildWorld() {
    this.mapManager  = new MapManager(this.scene, {});
    this.cityBuilder = new CityBuilder(this.scene, this.mapManager);
    this.mapManager.initChunks(0, 0);
  }

  _buildHouse() {
    const g = new THREE.Group();
    const box = (w, h, d, col, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: col }));
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m);
    };
    box(8.5,.5,8.5,0xc8a860,0,.25,0);
    box(8,3.5,.3,0xf8e8c8,0,2,-4.15); box(8,3.5,.3,0xf8e8c8,0,2,4.15);
    box(.3,3.5,8,0xf8e8c8,-4.15,2,0); box(.3,3.5,8,0xf8e8c8,4.15,2,0);
    box(1.6,2.4,.18,0x6b3a1f,0,1.4,-4.24);
    box(1.4,1.1,.18,0xaad8ff,-2.3,2.6,-4.24); box(1.4,1.1,.18,0xaad8ff,2.3,2.6,-4.24);
    box(1.4,1.1,.18,0xaad8ff,-4.24,2.6,0);    box(1.4,1.1,.18,0xaad8ff,4.24,2.6,0);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.5,3.5,4), new THREE.MeshLambertMaterial({color:0x882222}));
    roof.position.set(0,5.6,0); roof.rotation.y = Math.PI/4; roof.castShadow = true; g.add(roof);
    box(.9,2,.9,0x885533,1.8,5.8,-1.8); box(.95,.25,.95,0x664422,1.8,6.9,-1.8);
    box(3,.2,1,0xd4a864,0,.1,-5);
    box(.2,2.2,.2,0xfff8e8,-1.2,1.1,-4.6); box(.2,2.2,.2,0xfff8e8,1.2,1.1,-4.6);
    return g;
  }

  // Pan camera (right drag / 2-finger drag)
  _panCamera(dx, dy) {
    const sa = Math.sin(this.camAngle), ca = Math.cos(this.camAngle);
    const speed = this.camDist * 0.0018;
    this.camTarget.x += (-ca * dx - sa * dy) * speed;
    this.camTarget.z += (sa * dx - ca * dy) * speed;
  }

  _setupInput() {
    const el = this.renderer.domElement;

    addEventListener('keydown', e => {
      // Prevent arrow keys from scrolling the page
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.code === 'Escape') {
        if (this._placing)   this.cancelPlace();
        if (this._movingObj) this._cancelMoveGhost();
      }
      if (this._placing) {
        if (e.code === 'KeyR') { this._placeRot += Math.PI / 12; this._syncPlacePanelUI(); this._updateGhostTransform(); }
        if (e.code === 'KeyE') { this._placeRot -= Math.PI / 12; this._syncPlacePanelUI(); this._updateGhostTransform(); }
      }
    });

    el.addEventListener('mousedown', e => {
      if (this._placing || this._movingObj) return;
      if (e.button === 0) this._orbitDrag = true;
      if (e.button === 1 || e.button === 2) { this._panDrag = true; e.preventDefault(); }
      this._lastX = e.clientX; this._lastY = e.clientY;
    });
    addEventListener('mouseup', () => { this._orbitDrag = false; this._panDrag = false; });
    el.addEventListener('contextmenu', e => e.preventDefault());

    addEventListener('mousemove', e => {
      if (this._placing) { this._movePlaceGhost(e.clientX, e.clientY); return; }
      if (this._movingObj) {
        const pt = this._groundPoint(e.clientX, e.clientY);
        if (pt && this._moveGhost) this._moveGhost.position.set(pt.x, 0, pt.z);
        return;
      }
      // ── Pointer lock (POV FPS mode) ──
      if (document.pointerLockElement === el) {
        const mx = e.movementX, my = e.movementY;
        const sens = 0.0025;
        // POV: mouse right = turn right = camAngle DECREASES (screen-right=-X when facing +Z)
        this.camAngle -= mx * sens;
        // Vertical pitch: clamp between looking up (-1) and looking down (+1)
        this._povPitch = Math.max(-0.65, Math.min(0.65, (this._povPitch || 0) + my * sens));
        return;
      }
      const dx = e.clientX - this._lastX, dy = e.clientY - this._lastY;
      this._lastX = e.clientX; this._lastY = e.clientY;
      if (this._orbitDrag) {
        // Overhead: right drag = camAngle decreases (standard orbit)
        // POV drag without pointer lock: also decreases
        this.camAngle -= dx * 0.006;
        if (!this._povMode) {
          this.camPitch = Math.max(0.10, Math.min(1.42, this.camPitch + dy * 0.006));
        } else {
          this._povPitch = Math.max(-0.65, Math.min(0.65, (this._povPitch || 0) + dy * 0.004));
        }
      }
      if (this._panDrag) this._panCamera(dx, dy);
    });

    el.addEventListener('click', e => {
      if (this._placing)   { this._doPlace(e.clientX, e.clientY); return; }
      if (this._movingObj) { this._confirmMove(e.clientX, e.clientY); return; }
    });

    el.addEventListener('wheel', e => {
      e.preventDefault();
      if (this._placing) {
        this._placeRot += e.deltaY * 0.015;
        this._syncPlacePanelUI();
        this._updateGhostTransform();
        return;
      }
      this.camDist = Math.max(5, Math.min(150, this.camDist + e.deltaY * 0.05));
    }, { passive: false });

    el.addEventListener('touchstart', e => {
      for (const t of e.changedTouches) this._touches[t.identifier] = { x: t.clientX, y: t.clientY };
    }, { passive: true });

    el.addEventListener('touchmove', e => {
      const list = Array.from(e.touches);
      if (list.length >= 2) {
        const [a, b] = list;
        const pa = this._touches[a.identifier], pb = this._touches[b.identifier];
        if (pa && pb) {
          const oldD = Math.hypot(pa.x - pb.x, pa.y - pb.y);
          const newD = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
          this.camDist = Math.max(5, Math.min(150, this.camDist - (newD - oldD) * 0.06));
          const midOX = (pa.x + pb.x) / 2, midOY = (pa.y + pb.y) / 2;
          const midNX = (a.clientX + b.clientX) / 2, midNY = (a.clientY + b.clientY) / 2;
          if (!this._placing && !this._movingObj) this._panCamera(midNX - midOX, midNY - midOY);
        }
      } else if (list.length === 1) {
        const t = list[0], prev = this._touches[t.identifier];
        if (prev) {
          const dx = t.clientX - prev.x, dy = t.clientY - prev.y;
          if (this._placing) { this._movePlaceGhost(t.clientX, t.clientY); }
          else if (this._movingObj) {
            const pt = this._groundPoint(t.clientX, t.clientY);
            if (pt && this._moveGhost) this._moveGhost.position.set(pt.x, 0, pt.z);
          } else {
            const _dirX = this._povMode ? 1 : -1; this.camAngle += dx * 0.006 * _dirX;
            this.camPitch  = Math.max(0.10, Math.min(1.42, this.camPitch + dy * 0.006));
          }
        }
      }
      for (const t of e.changedTouches) this._touches[t.identifier] = { x: t.clientX, y: t.clientY };
    }, { passive: true });

    el.addEventListener('touchend', e => {
      if (e.changedTouches.length === 1) {
        const t = e.changedTouches[0], prev = this._touches[t.identifier];
        if (prev) {
          const moved = Math.abs(t.clientX - prev.x) + Math.abs(t.clientY - prev.y);
          if (moved < 12) {
            if (this._placing)   this._doPlace(t.clientX, t.clientY);
            if (this._movingObj) this._confirmMove(t.clientX, t.clientY);
          }
        }
      }
      for (const t of e.changedTouches) delete this._touches[t.identifier];
    }, { passive: true });
  }

  _setupContextMenu() {
    const canvas = this.renderer.domElement;
    canvas.addEventListener('contextmenu', e => {
      e.preventDefault();
      if (this._placing || this._movingObj) return;
      const obj = this._hitObject(e.clientX, e.clientY);
      if (obj) { window._ctxEntry = obj; window.showCtxMenu?.(e.clientX, e.clientY, obj); }
    });
    let _lpTimer = null;
    canvas.addEventListener('touchstart', e => {
      if (this._placing || this._movingObj || e.touches.length !== 1) return;
      const t = e.touches[0];
      _lpTimer = setTimeout(() => {
        const obj = this._hitObject(t.clientX, t.clientY);
        if (obj) { window._ctxEntry = obj; window.showCtxMenu?.(t.clientX, t.clientY, obj); }
      }, 600);
    }, { passive: true });
    canvas.addEventListener('touchmove',  () => clearTimeout(_lpTimer), { passive: true });
    canvas.addEventListener('touchend',   () => clearTimeout(_lpTimer), { passive: true });
    document.getElementById('ctx-move')?.addEventListener('click', () => {
      const obj = window._ctxEntry; window.hideCtxMenu?.();
      if (obj) this._startMoveObject(obj);
    });
    const delBtn = document.getElementById('ctx-delete');
    if (delBtn) {
      delBtn.textContent = '🗑️ Delete object';
      delBtn.addEventListener('click', () => {
        const obj = window._ctxEntry; window.hideCtxMenu?.();
        if (obj) { this.mapManager.removeObject(obj); window.showNotif?.('notif-save', '🗑️ Deleted', 1500); }
      });
    }
  }

  _hitObject(cx, cy) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this._mouse.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    this._rc.setFromCamera(this._mouse, this.camera);
    const meshes = [];
    this.mapManager?.getAll().forEach(o => { o.mesh3d?.traverse(c => { if (c.isMesh || c.isSprite) meshes.push(c); }); });
    const hits = this._rc.intersectObjects(meshes, true);
    return hits.length ? this.mapManager.findByMesh(hits[0].object) : null;
  }

  _groundPoint(cx, cy) {
    if (cx == null) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this._mouse.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    this._rc.setFromCamera(this._mouse, this.camera);
    const hit = new THREE.Vector3();
    return this._rc.ray.intersectPlane(this._ground, hit) ? hit : null;
  }

  // ═══════════ PLACEMENT ═══════════
  beginPlace(item) {
    this._cancelMoveGhost();
    if (this._placeGhost) { this.scene.remove(this._placeGhost); this._placeGhost = null; }
    this._placing        = true;
    this._placeItem      = item;
    this._placeRot       = 0;
    this._placeScaleMult = 1.0;

    const panel = document.getElementById('place-panel');
    if (panel) {
      document.getElementById('pp-name').textContent = item.label || 'Object';
      const rotS = document.getElementById('pp-rot');
      if (rotS) rotS.value = 0;
      const rotV = document.getElementById('pp-rot-val');
      if (rotV) rotV.textContent = '0°';
      const scS = document.getElementById('pp-scale');
      if (scS) scS.value = 100;
      const scV = document.getElementById('pp-scale-val');
      if (scV) scV.textContent = '1.0×';
      panel.style.display = 'flex';
    }
    this.renderer.domElement.style.cursor = 'crosshair';

    const ghost = this.mapManager.makeBillboard(item, 0, -9999);
    ghost.traverse(c => {
      if (c.material) { c.material = c.material.clone(); c.material.transparent = true; c.material.opacity = 0.6; }
    });
    this._placeGhost = ghost;
    this.scene.add(ghost);
  }

  cancelPlace() {
    this._placing = false;
    if (this._placeGhost) { this.scene.remove(this._placeGhost); this._placeGhost = null; }
    this._placeItem = null;
    const panel = document.getElementById('place-panel');
    if (panel) panel.style.display = 'none';
    this.renderer.domElement.style.cursor = '';
  }

  _movePlaceGhost(cx, cy) {
    const pt = this._groundPoint(cx, cy);
    if (pt && this._placeGhost) this._placeGhost.position.set(pt.x, 0, pt.z);
  }

  _updateGhostTransform() {
    if (!this._placeGhost || !this._placeItem) return;
    this._placeGhost.rotation.y = this._placeRot;
    const newScale = this._placeItem.scale * this._placeScaleMult;
    const cur = this._placeGhost._itemScale || this._placeItem.scale;
    if (Math.abs(newScale - cur) > 0.01)
      this.mapManager.resizeObject({ mesh3d: this._placeGhost, scale: cur }, newScale);
  }

  _syncPlacePanelUI() {
    const deg = ((this._placeRot * 180 / Math.PI) % 360 + 360) % 360;
    const rotS = document.getElementById('pp-rot');
    if (rotS) rotS.value = Math.round(deg);
    const rotV = document.getElementById('pp-rot-val');
    if (rotV) rotV.textContent = Math.round(deg) + '°';
  }

  _doPlace(cx, cy) {
    const pt = this._groundPoint(cx, cy);
    if (!pt || !this._placeItem) return;
    const effectiveScale = this._placeItem.scale * this._placeScaleMult;
    this.mapManager.addFromCatalog({ ...this._placeItem, scale: effectiveScale }, pt.x, pt.z, this._placeRot);
    window.showNotif?.('notif-save', '✅ ' + this._placeItem.label + ' placed!', 1200);
    this.cancelPlace();
    requestAnimationFrame(() => requestAnimationFrame(() => this.shop?.showPanel()));
  }

  // ═══════════ SPOSTA ═══════════
  _startMoveObject(obj) {
    if (obj.mesh3d) obj.mesh3d.visible = false;
    this._movingObj = obj;
    const ghost = this.mapManager.makeBillboard(obj, obj._wx, obj._wz);
    ghost.rotation.y = obj._rotY ?? 0;
    ghost.traverse(c => {
      if (c.material) { c.material = c.material.clone(); c.material.transparent = true; c.material.opacity = 0.65; }
    });
    this._moveGhost = ghost;
    this.scene.add(ghost);
    window.showNotif?.('notif-save', '📦 Click to place — ESC to cancel', 2500);
    this.renderer.domElement.style.cursor = 'move';
  }

  _cancelMoveGhost() {
    if (this._moveGhost) { this.scene.remove(this._moveGhost); this._moveGhost = null; }
    if (this._movingObj?.mesh3d) this._movingObj.mesh3d.visible = true;
    this._movingObj = null;
    this.renderer.domElement.style.cursor = '';
  }

  _confirmMove(cx, cy) {
    const pt = this._groundPoint(cx, cy);
    if (!pt || !this._movingObj) return;
    this.mapManager.moveObject(this._movingObj, pt.x, pt.z);  // y=0 (suolo)
    if (this._movingObj.mesh3d) this._movingObj.mesh3d.visible = true;
    this._movingObj = null;
    if (this._moveGhost) { this.scene.remove(this._moveGhost); this._moveGhost = null; }
    this.renderer.domElement.style.cursor = '';
    window.showNotif?.('notif-save', '✅ Moved!', 1400);
  }

  // ═══════════ LOOP ═══════════
  _loop() {
    requestAnimationFrame(() => this._loop());
    const now = performance.now();
    const dt  = Math.min((now - this.clock.prev) / 1000, 0.05);
    this.clock.prev = now;
    this._update(dt);
    this.mapManager?.updateBillboards(this.camera);
    this.renderer.render(this.scene, this.camera);
  }

  _update(dt) {
    this._applyCamera();
    this._moveGround(this.camTarget.x, this.camTarget.z);
    this.mapManager?.updateChunks(this.camTarget.x, this.camTarget.z);
    // Day/night cycle
    this._dayTime = (this._dayTime + this._daySpeed * dt) % 1.0;
    this._updateDayNight(this._dayTime);
    // Clouds orbit
    for (const cl of this._clouds) {
      cl.a += cl.speed * dt * .008;
      cl.s.position.set(this.camTarget.x + Math.cos(cl.a) * cl.r, cl.by, this.camTarget.z + Math.sin(cl.a) * cl.r);
    }
    // Update dog and NPCs
    if (this.dog) this.dog.update(dt);
    if (this.vehicleSystem) this.vehicleSystem.update(dt);
    if (this.npcManager) this.npcManager.update(dt);
    if (this.birdSystem)  this.birdSystem.update(dt);
    if (this.stats) { this.stats.isRunning = this.dog?._isRunning ?? false; this.stats.update(dt * 1000); }
    // Passa la posizione reale del cane al CoinSpawner
    const dogX = this.dog?.getX() ?? this.camTarget.x;
    const dogZ = this.dog?.getZ() ?? this.camTarget.z;
    this.coinSpawner?.update(dt * 1000, dogX, dogZ);
    window.updateHUD?.(this.stats);
    this._mmTmr += dt;
    if (this._mmTmr >= .05) { this._mmTmr = 0; this._drawMinimap(); }
    this._saveTmr += dt;
    if (this._saveTmr >= 300) { this._saveTmr = 0; this.stats?._save(); window.showSaved?.(); }
  }

  _drawMinimap() {
    if (!window.drawMinimap) return;
    window.drawMinimap({
      centerX: this.camTarget.x * 100,
      centerY: this.camTarget.z * 100,
      scale: 155 / 12000,
      objects: this.mapManager?.getAll() ?? [],
      coins:   this.coinSpawner?.getCoins() ?? [],
      dogX:    (this.dog?.getX() ?? this.camTarget.x) * 100,
      dogY:    (this.dog?.getZ() ?? this.camTarget.z) * 100,
      worldAngle: this.camAngle,
      npcs: this.npcManager?.getAll() ?? [],
    });
  }

  // ═══════════ DAY/NIGHT CYCLE ═══════════
  _updateDayNight(t) {
    const PI2 = Math.PI * 2;
    const sunAngle = t * PI2;
    const sunH = Math.sin(sunAngle);      // +1=noon, -1=midnight
    const sunX = Math.cos(sunAngle);

    const cx = this.camTarget.x, cz = this.camTarget.z;
    const sunRadius = 550;

    // Move sun sphere visually
    if (this._sunSphere) {
      this._sunSphere.position.set(cx + sunX * sunRadius, sunH * sunRadius, cz - 200);
      this._sunSphere.material.opacity = Math.max(0, sunH * 2);
      this._sunSphere.visible = sunH > -0.1;
    }
    if (this._moonSphere) {
      this._moonSphere.position.set(cx - sunX * sunRadius, -sunH * sunRadius, cz + 200);
      this._moonSphere.material.opacity = Math.max(0, -sunH * 1.5);
      this._moonSphere.visible = sunH < 0.1;
    }

    // Sun directional light
    if (this.sun) {
      this.sun.position.set(cx + sunX * 400, sunH * 400 + 10, cz - 200);
      this.sun.intensity = Math.max(0, sunH) * 2.5;
      const warmth = 0.12 + Math.max(0, sunH) * 0.06;
      this.sun.color.setHSL(warmth, 0.6 + Math.max(0, sunH) * 0.3, 0.92);
    }
    if (this._moonLight) {
      this._moonLight.position.set(cx - sunX * 300, -sunH * 300 + 10, cz + 200);
      this._moonLight.intensity = Math.max(0, -sunH) * 0.4;
    }

    // Sky colors based on time
    let skyTop, skyBot;
    if (t < 0.08) {          // dawn
      const p = t / 0.08;
      skyTop = new THREE.Color(0x1a0a44).lerp(new THREE.Color(0x2244aa), p);
      skyBot = new THREE.Color(0xee7733).lerp(new THREE.Color(0x88bbee), p);
    } else if (t < 0.42) {   // day
      const p = (t - 0.08) / 0.34;
      skyTop = new THREE.Color(0x0a3cb8).lerp(new THREE.Color(0x0a4aee), p);
      skyBot = new THREE.Color(0x6ab8f0).lerp(new THREE.Color(0x88ceff), p);
    } else if (t < 0.58) {   // dusk
      const p = (t - 0.42) / 0.16;
      skyTop = new THREE.Color(0x0a4aee).lerp(new THREE.Color(0x0a0a22), p);
      skyBot = new THREE.Color(0x88ceff).lerp(new THREE.Color(0xff5522), p);
    } else if (t < 0.92) {   // night
      const p = (t - 0.58) / 0.34;
      skyTop = new THREE.Color(0x03041a);
      skyBot = new THREE.Color(0x060818).lerp(new THREE.Color(0x1a0a44), p);
    } else {                  // pre-dawn
      const p = (t - 0.92) / 0.08;
      skyTop = new THREE.Color(0x03041a).lerp(new THREE.Color(0x1a0a44), p);
      skyBot = new THREE.Color(0x1a0a44).lerp(new THREE.Color(0xee7733), p);
    }

    if (this._skyMat) {
      this._skyMat.uniforms.top.value.copy(skyTop);
      this._skyMat.uniforms.bot.value.copy(skyBot);
    }
    this.scene.background = skyBot.clone().lerp(skyTop, 0.3);
    this.scene.fog.color.copy(skyBot);

    // Ambient light
    if (this._ambLight) {
      this._ambLight.intensity = Math.max(0.06, sunH * 0.45 + 0.18);
    }

    // HUD clock
    const hour = Math.floor(t * 24);
    const min  = Math.floor((t * 24 * 60) % 60);
    const el   = document.getElementById('hud-time');
    if (el) el.textContent = `${String(hour).padStart(2,'0')}:${String(min).padStart(2,'0')}`;

    // Night overlay
    const ov = document.getElementById('night-overlay');
    if (ov) ov.style.background = `rgba(5,8,25,${(Math.max(0, -sunH) * 0.38).toFixed(2)})`;

    // Cloud opacity at night
    for (const cl of this._clouds) {
      if (cl.s?.material) cl.s.material.opacity = Math.max(0.08, Math.min(0.8, 0.5 + sunH * 0.4));
    }
  }
}

// Aggiunto separatamente: place at explicit coordinates (used by confirm button)
Game3D.prototype._doPlace_direct = function(x, z) {
  if (!this._placeItem) return;
  const effectiveScale = this._placeItem.scale * this._placeScaleMult;
  this.mapManager.addFromCatalog({ ...this._placeItem, scale: effectiveScale }, x, z, this._placeRot);
  window.showNotif?.('notif-save', '✅ ' + this._placeItem.label + ' placed!', 1200);
  this.cancelPlace();
  requestAnimationFrame(() => requestAnimationFrame(() => this.shop?.showPanel()));
};
