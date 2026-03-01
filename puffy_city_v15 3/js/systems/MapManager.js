// ════════════════════════════════════════════════════════════════
//  MapManager.js  —  supports both photo-billboard AND glb models
// ════════════════════════════════════════════════════════════════

class MapManager {
  constructor(scene, textures) {
    this.scene     = scene;
    this.textures  = textures;
    this._objects  = [];
    this._texCache = {};
    this._gltfLoader = window.THREE?.GLTFLoader ? new THREE.GLTFLoader() : null;
  }

  _getTex(path, cb) {
    if (this._texCache[path]) { cb(this._texCache[path]); return; }
    new THREE.TextureLoader().load(
      path,
      tex => { tex.minFilter = THREE.LinearFilter; this._texCache[path] = tex; cb(tex); },
      undefined,
      () => cb(null)
    );
  }

  // ════════════════════════════════════════════════════════════
  //  ENTRY POINT — decides photo-billboard vs real 3D model
  // ════════════════════════════════════════════════════════════
  makeBillboard(item, x, z) {
    if (item.type === 'glb' && item.glbPath) {
      return this._makeGLBObject(item, x, z);
    }
    if (item.type === 'shape') {
      return this._makeShapeObject(item, x, z);
    }
    return this._makePhotoBillboard(item, x, z);
  }

  // ════════════════════════════════════════════════════════════
  //  SHAPE — procedural 3D geometry from catalog definition
  // ════════════════════════════════════════════════════════════
  _makeShapeObject(item, x, z) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.userData.catalogItem = item;
    grp._itemScale = item.scale ?? 1;
    grp._frameCount = 1;
    grp._isShape = true;

    const col = parseInt(item.color || '0x888888');
    const mat = new THREE.MeshLambertMaterial({ color: col });
    const w = item.w ?? 3, h = item.h ?? 3, d = item.d ?? 3;

    let meshes = [];
    switch(item.shape) {
      case 'cone': {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.4,h*0.35,8), new THREE.MeshLambertMaterial({color:0x8b5e3c}));
        trunk.position.y = h*0.175; trunk.castShadow=true; grp.add(trunk);
        const top = new THREE.Mesh(new THREE.ConeGeometry(w*0.5,h*0.65,10), mat);
        top.position.y = h*0.35+h*0.325; top.castShadow=true; grp.add(top);
        break;
      }
      case 'sphere': {
        const m = new THREE.Mesh(new THREE.SphereGeometry(Math.max(w,h,d)*0.5,12,12), mat);
        m.position.y = Math.max(w,h,d)*0.5; m.castShadow=true; grp.add(m);
        break;
      }
      case 'cylinder': {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(w*0.5,w*0.5,h,10), mat);
        m.position.y = h*0.5; m.castShadow=true; grp.add(m);
        break;
      }
      case 'disk': {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(w*0.5,w*0.5,h,20), mat);
        m.position.y = h*0.5; grp.add(m);
        break;
      }
      case 'halfsphere': {
        const m = new THREE.Mesh(new THREE.SphereGeometry(w*0.5,16,8,0,Math.PI*2,0,Math.PI/2), mat);
        m.castShadow=true; grp.add(m);
        break;
      }
      case 'house': {
        const base = new THREE.Mesh(new THREE.BoxGeometry(w,h*0.6,d), mat);
        base.position.y=h*0.3; base.castShadow=true; grp.add(base);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*0.72,h*0.5,4), new THREE.MeshLambertMaterial({color:0xcc4422}));
        roof.position.y=h*0.6+h*0.25; roof.rotation.y=Math.PI/4; roof.castShadow=true; grp.add(roof);
        const door = new THREE.Mesh(new THREE.BoxGeometry(w*0.18,h*0.38,0.2), new THREE.MeshLambertMaterial({color:0x8b4513}));
        door.position.set(0,h*0.19,-d*0.51); grp.add(door);
        break;
      }
      case 'dome': {
        const base2 = new THREE.Mesh(new THREE.CylinderGeometry(w*0.5,w*0.5,h*0.2,16), mat);
        base2.position.y=h*0.1; grp.add(base2);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(w*0.5,16,8,0,Math.PI*2,0,Math.PI/2), mat);
        dome.position.y=h*0.2; dome.castShadow=true; grp.add(dome);
        break;
      }
      case 'tower': {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(w*0.5,w*0.6,h*0.85,10), mat);
        body.position.y=h*0.425; body.castShadow=true; grp.add(body);
        const top2 = new THREE.Mesh(new THREE.ConeGeometry(w*0.55,h*0.2,10), new THREE.MeshLambertMaterial({color:0x884422}));
        top2.position.y=h*0.85+h*0.1; top2.castShadow=true; grp.add(top2);
        break;
      }
      case 'pyramid': {
        const m = new THREE.Mesh(new THREE.ConeGeometry(w*0.7,h,4), mat);
        m.position.y=h*0.5; m.rotation.y=Math.PI/4; m.castShadow=true; grp.add(m);
        break;
      }
      case 'wall': case 'bigwall': {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat);
        m.position.y=h*0.5; m.castShadow=true; m.receiveShadow=true; grp.add(m);
        break;
      }
      case 'pillar': {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(w*0.5,w*0.6,h,10), mat);
        m.position.y=h*0.5; m.castShadow=true; grp.add(m);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w*1.3,h*0.08,w*1.3), mat);
        cap.position.y=h+h*0.04; grp.add(cap);
        break;
      }
      case 'barn': {
        const body = new THREE.Mesh(new THREE.BoxGeometry(w,h*0.65,d), mat);
        body.position.y=h*0.325; body.castShadow=true; grp.add(body);
        const roof2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1,Math.max(w,d)*0.62,h*0.4,4), new THREE.MeshLambertMaterial({color:0xcc2222}));
        roof2.position.y=h*0.65+h*0.2; roof2.rotation.y=Math.PI/4; roof2.castShadow=true; grp.add(roof2);
        break;
      }
      case 'road': {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w,0.15,d), mat);
        m.position.y=0.075; m.receiveShadow=true; grp.add(m);
        const line = new THREE.Mesh(new THREE.BoxGeometry(0.3,0.16,d*0.8), new THREE.MeshLambertMaterial({color:0xffffff}));
        line.position.y=0.08; grp.add(line);
        break;
      }
      case 'fence': {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(w,0.2,0.2), mat);
        rail.position.y=h*0.75; grp.add(rail);
        const rail2 = new THREE.Mesh(new THREE.BoxGeometry(w,0.2,0.2), mat);
        rail2.position.y=h*0.35; grp.add(rail2);
        for (let i=0; i<=Math.round(w/1.5); i++) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.2,h,0.2), mat);
          post.position.set(-w/2+i*(w/Math.round(w/1.5)),h*0.5,0); grp.add(post);
        }
        break;
      }
      case 'lamppost': {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.18,h,8), mat);
        pole.position.y=h*0.5; grp.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5,0.12,0.12), new THREE.MeshLambertMaterial({color:0x666666}));
        arm.position.set(0.75,h,0); grp.add(arm);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28,8,8), new THREE.MeshBasicMaterial({color:0xffffaa}));
        bulb.position.set(1.5,h,0); grp.add(bulb);
        break;
      }
      case 'fountain': {
        const base3 = new THREE.Mesh(new THREE.CylinderGeometry(w*0.5,w*0.55,0.5,16), mat);
        base3.position.y=0.25; grp.add(base3);
        const basin = new THREE.Mesh(new THREE.CylinderGeometry(w*0.45,w*0.5,0.6,16), new THREE.MeshLambertMaterial({color:0x4488ff}));
        basin.position.y=0.3; grp.add(basin);
        const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.3,h*0.7,8), mat);
        col2.position.y=h*0.35; grp.add(col2);
        const top3 = new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.4,0.4,16), mat);
        top3.position.y=h*0.7; grp.add(top3);
        break;
      }
      case 'statue': {
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(w,h*0.2,d), mat);
        plinth.position.y=h*0.1; grp.add(plinth);
        const torso = new THREE.Mesh(new THREE.BoxGeometry(w*0.5,h*0.45,d*0.4), mat);
        torso.position.y=h*0.2+h*0.225; grp.add(torso);
        const head2 = new THREE.Mesh(new THREE.SphereGeometry(w*0.22,8,8), mat);
        head2.position.y=h*0.2+h*0.45+w*0.22; grp.add(head2);
        break;
      }
      case 'umbrella': {
        const pole2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,h,8), mat);
        pole2.position.y=h*0.5; grp.add(pole2);
        const top4 = new THREE.Mesh(new THREE.ConeGeometry(w*0.5,h*0.35,12), mat);
        top4.position.y=h+h*0.15; grp.add(top4);
        break;
      }
      case 'doghouse': {
        const bod = new THREE.Mesh(new THREE.BoxGeometry(w,h*0.65,d), mat);
        bod.position.y=h*0.325; bod.castShadow=true; grp.add(bod);
        const ro = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*0.75,h*0.4,4), new THREE.MeshLambertMaterial({color:0x884422}));
        ro.position.y=h*0.65+h*0.2; ro.rotation.y=Math.PI/4; grp.add(ro);
        const hole = new THREE.Mesh(new THREE.CircleGeometry(w*0.22,16), new THREE.MeshBasicMaterial({color:0x111111}));
        hole.position.set(0,h*0.3,-d*0.51); hole.rotation.y=Math.PI; grp.add(hole);
        break;
      }
      case 'bench': {
        const seat2 = new THREE.Mesh(new THREE.BoxGeometry(w,0.18,d), mat);
        seat2.position.y=h*0.55; grp.add(seat2);
        const back = new THREE.Mesh(new THREE.BoxGeometry(w,h*0.45,0.18), mat);
        back.position.set(0,h*0.55+h*0.225,-d*0.4); grp.add(back);
        [-w*0.38,w*0.38].forEach(bx=>{
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18,h*0.55,0.18), mat);
          leg.position.set(bx,h*0.275,0); grp.add(leg);
        });
        break;
      }
      case 'balloon': case 'balloons': {
        const colors2 = [0xff4488,0xff8800,0x4488ff,0x44ff88,0xffff00];
        for (let i=0;i<5;i++){
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.6,8,8), new THREE.MeshLambertMaterial({color:colors2[i]}));
          b.position.set((i-2)*0.5,h*0.6+Math.sin(i)*0.4,Math.cos(i)*0.3); grp.add(b);
        }
        const str = new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,h*0.6,4), new THREE.MeshLambertMaterial({color:0x888888}));
        str.position.y=h*0.3; grp.add(str);
        break;
      }
      case 'flag': {
        const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.15,h,8), new THREE.MeshLambertMaterial({color:0x888888}));
        fp.position.y=h*0.5; grp.add(fp);
        const flag = new THREE.Mesh(new THREE.BoxGeometry(0.1,d*0.5,d), mat);
        flag.position.set(d*0.5,h-d*0.25,0); grp.add(flag);
        break;
      }
      case 'pool': {
        const rim = new THREE.Mesh(new THREE.BoxGeometry(w+0.6,0.4,d+0.6), new THREE.MeshLambertMaterial({color:0xccbbaa}));
        rim.position.y=0.2; grp.add(rim);
        const water = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat);
        water.position.y=h*0.5; grp.add(water);
        break;
      }
      case 'windmill': {
        const wt = new THREE.Mesh(new THREE.CylinderGeometry(w*0.3,w*0.45,h*0.65,10), mat);
        wt.position.y=h*0.325; wt.castShadow=true; grp.add(wt);
        const hub2 = new THREE.Mesh(new THREE.SphereGeometry(0.4,8,8), new THREE.MeshLambertMaterial({color:0x888888}));
        hub2.position.set(0,h*0.65,w*0.5); grp.add(hub2);
        const bladeGroup = new THREE.Group();
        bladeGroup.position.set(0,h*0.65,w*0.5);
        for(let i=0;i<4;i++){
          const bl = new THREE.Mesh(new THREE.BoxGeometry(0.4,h*0.38,0.15), new THREE.MeshLambertMaterial({color:0xffffff}));
          bl.rotation.z = i*Math.PI/2;
          bl.position.y = h*0.19;
          bladeGroup.add(bl);
        }
        grp.add(bladeGroup);
        grp._windBlades = bladeGroup;
        break;
      }
      case 'rocket': {
        const body2 = new THREE.Mesh(new THREE.CylinderGeometry(w*0.4,w*0.5,h*0.7,10), mat);
        body2.position.y=h*0.35; body2.castShadow=true; grp.add(body2);
        const nose = new THREE.Mesh(new THREE.ConeGeometry(w*0.4,h*0.3,10), new THREE.MeshLambertMaterial({color:0xff4400}));
        nose.position.y=h*0.7+h*0.15; grp.add(nose);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(w*0.3,h*0.2,0.2), new THREE.MeshLambertMaterial({color:0xcc3300}));
        fin.position.set(w*0.5,h*0.1,0); grp.add(fin);
        const fin2 = fin.clone(); fin2.position.set(-w*0.5,h*0.1,0); grp.add(fin2);
        const fin3 = fin.clone(); fin3.position.set(0,h*0.1,w*0.5); fin3.rotation.y=Math.PI/2; grp.add(fin3);
        break;
      }
      case 'ufo': {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(w*0.5,w*0.48,h*0.3,20), mat);
        disc.position.y=h*0.4; grp.add(disc);
        const dome2 = new THREE.Mesh(new THREE.SphereGeometry(w*0.28,12,8,0,Math.PI*2,0,Math.PI/2), new THREE.MeshLambertMaterial({color:0x88ddff}));
        dome2.position.y=h*0.55; grp.add(dome2);
        const glight = new THREE.Mesh(new THREE.CylinderGeometry(w*0.3,w*0.48,h*0.15,20), new THREE.MeshBasicMaterial({color:0x88ff88,transparent:true,opacity:0.5}));
        glight.position.y=h*0.25; grp.add(glight);
        break;
      }
      case 'volcano': {
        const vol = new THREE.Mesh(new THREE.ConeGeometry(w*0.5,h,10), mat);
        vol.position.y=h*0.5; vol.castShadow=true; grp.add(vol);
        const crater = new THREE.Mesh(new THREE.CylinderGeometry(w*0.15,w*0.22,h*0.15,10), new THREE.MeshLambertMaterial({color:0xff4400}));
        crater.position.y=h; grp.add(crater);
        break;
      }
      default: {
        // Generic box
        const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat);
        m.position.y=h*0.5; m.castShadow=true; m.receiveShadow=true; grp.add(m);
      }
    }

    // Shadow
    const shadowGeo = new THREE.PlaneGeometry(w*0.9, d*0.25);
    const shadowMat2 = new THREE.MeshBasicMaterial({ color:0,transparent:true,opacity:0.25,depthWrite:false });
    const shadow2 = new THREE.Mesh(shadowGeo, shadowMat2);
    shadow2.rotation.x = -Math.PI/2; shadow2.position.y=0.02; shadow2.renderOrder=-1;
    grp.add(shadow2);
    grp._shadow = shadow2;
    grp._mesh = grp;
    grp._meshH = h;
    grp._meshW = w;

    return grp;
  }

  // ════════════════════════════════════════════════════════════
  //  GLB / GLTF — real 3D model loaded directly into the scene
  // ════════════════════════════════════════════════════════════
  _makeGLBObject(item, x, z) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.userData.catalogItem = item;
    grp._itemScale   = item.scale ?? 1;
    grp._frameCount  = 1;   // not animated via photos
    grp._isGLB       = true;
    grp._mesh        = null;

    // Shadow placeholder (will be resized once model loads)
    const shadowGeo = new THREE.PlaneGeometry(2, 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false,
    });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    shadow.renderOrder = -1;
    grp.add(shadow);
    grp._shadow = shadow;

    // Load the GLB
    if (!this._gltfLoader) {
      console.warn('[MapManager] GLTFLoader not available — add the CDN script to index.html');
      return grp;
    }

    this._gltfLoader.load(
      item.glbPath,
      (gltf) => {
        const model = gltf.scene;

        // Auto-scale: fit inside item.scale world units
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z);
        const targetSize = item.scale ?? 5;
        const scaleFactor = maxDim > 0 ? targetSize / maxDim : 1;
        model.scale.setScalar(scaleFactor);

        // Sit on ground (Y=0)
        const box2 = new THREE.Box3().setFromObject(model);
        model.position.y = -box2.min.y;

        // Enable shadows on all meshes
        model.traverse(c => {
          if (c.isMesh) {
            c.castShadow    = true;
            c.receiveShadow = true;
          }
        });

        grp.add(model);
        grp._mesh    = model;
        grp._meshH   = targetSize;
        grp._meshW   = targetSize;

        // Fit shadow to model footprint
        const fw = Math.max(size.x, size.z) * scaleFactor;
        shadow.scale.set(fw * 0.9, 1, fw * 0.25);
      },
      undefined,
      (err) => console.error('[MapManager] GLB load error:', item.glbPath, err)
    );

    return grp;
  }

  // ════════════════════════════════════════════════════════════
  //  PHOTO BILLBOARD — original system, unchanged
  // ════════════════════════════════════════════════════════════
  _makePhotoBillboard(item, x, z) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.userData.catalogItem = item;

    const sc     = item.scale ?? 5;
    const frames = item.frames ?? 1;

    const shadowW   = sc * 0.9;
    const shadowD   = sc * 0.25;
    const shadowGeo = new THREE.PlaneGeometry(shadowW, shadowD);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false,
    });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    shadow.renderOrder = -1;
    grp.add(shadow);
    grp._shadow = shadow;

    grp._frameTex     = new Array(frames).fill(null);
    grp._frameCount   = frames;
    grp._currentFrame = 0;
    grp._mesh         = null;
    grp._itemScale    = sc;

    const basePath = item.basePath || item.sprite?.replace(/\/[^/]+$/, '/') || '';

    for (let i = 0; i < frames; i++) {
      const path = basePath + (i + 1) + '.png';
      this._getTex(path, (tex) => {
        grp._frameTex[i] = tex;
        if (!grp._mesh && tex) {
          const asp = tex.image.width / tex.image.height;
          const h = sc, w = h * asp;

          if (frames > 1) {
            tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
            const mat    = new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.04 });
            const sprite = new THREE.Sprite(mat);
            sprite.scale.set(w, h, 1);
            sprite.position.y = h * 0.5;
            sprite.userData.isBillboardMesh = true;
            grp.add(sprite);
            grp._mesh     = sprite;
            grp._isSprite = true;
          } else {
            const geo  = new THREE.PlaneGeometry(w, h);
            const mat  = new THREE.MeshLambertMaterial({
              map: tex, transparent: true, alphaTest: 0.04,
              side: THREE.DoubleSide, depthWrite: true,
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = h * 0.5;
            mesh.userData.isBillboardMesh = true;
            grp.add(mesh);
            grp._mesh = mesh;
          }

          grp._meshH = h;
          grp._meshW = w;
          shadow.scale.set(w / shadowW, 1, 1);
        }
      });
    }

    return grp;
  }

  // ── Aggiorna ogni frame ──────────────────────────────────────
  updateBillboards(camera) {
    for (const obj of this._objects) {
      const grp = obj.mesh3d;
      if (!grp?._mesh) continue;

      // GLB models are real 3D — no billboard rotation needed ever
      if (grp._isGLB) continue;

      const dx = camera.position.x - grp.position.x;
      const dz = camera.position.z - grp.position.z;
      const angle = Math.atan2(dx, dz);

      const frames = grp._frameCount || 1;
      if (frames > 1) {
        const normalized = ((angle + Math.PI * 2) % (Math.PI * 2));
        const frameIdx   = Math.round((normalized / (Math.PI * 2)) * frames) % frames;
        if (frameIdx !== grp._currentFrame && grp._frameTex[frameIdx]) {
          grp._mesh.material.map = grp._frameTex[frameIdx];
          grp._mesh.material.needsUpdate = true;
          grp._currentFrame = frameIdx;
        }
        // THREE.Sprite handles billboard internally — no rotation needed
      } else {
        grp._mesh.rotation.y = angle;
      }
    }
  }

  findByMesh(mesh) {
    let node = mesh;
    while (node) {
      const hit = this._objects.find(o => o.mesh3d === node);
      if (hit) return hit;
      node = node.parent;
    }
    return null;
  }

  addFromCatalog(item, x, z, rotY = 0) {
    const grp = this.makeBillboard(item, x, z);
    grp.rotation.y = rotY;
    this.scene.add(grp);
    const obj = {
      id: item.id, cat: item.cat, label: item.label,
      basePath: item.basePath, frames: item.frames,
      sprite: item.sprite, scale: item.scale,
      type: item.type, glbPath: item.glbPath,
      x: x * 100, y: z * 100,
      _wx: x, _wz: z, _rotY: rotY,
      mesh3d: grp,
    };
    this._objects.push(obj);
    return obj;
  }

  setRotation(obj, angle) {
    if (!obj.mesh3d) return;
    obj._rotY = angle;
    obj.mesh3d.rotation.y = angle;
  }

  removeObject(obj) {
    if (obj.mesh3d) {
      this.scene.remove(obj.mesh3d);
      obj.mesh3d.traverse(c => {
        c.geometry?.dispose();
        if (c.material) (Array.isArray(c.material) ? c.material : [c.material]).forEach(m => m.dispose());
      });
    }
    this._objects = this._objects.filter(o => o !== obj);
  }

  resizeObject(obj, newScale) {
    if (!obj.mesh3d?._mesh) return;
    const grp = obj.mesh3d;

    if (grp._isGLB) {
      // GLB: re-fit the auto-scale
      const box = new THREE.Box3().setFromObject(grp._mesh);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x / grp._mesh.scale.x,
                              size.y / grp._mesh.scale.y,
                              size.z / grp._mesh.scale.z);
      const sf = maxDim > 0 ? newScale / maxDim : 1;
      grp._mesh.scale.setScalar(sf);
      const box2 = new THREE.Box3().setFromObject(grp._mesh);
      grp._mesh.position.y = -box2.min.y;
    } else {
      const mesh = grp._mesh;
      const tex  = mesh.material?.map;
      if (!tex) return;
      const asp = tex.image.width / tex.image.height;
      const h = newScale, w = h * asp;
      if (grp._isSprite) {
        mesh.scale.set(w, h, 1);
        mesh.position.y = h * 0.5;
      } else {
        mesh.geometry.dispose();
        mesh.geometry = new THREE.PlaneGeometry(w, h);
        mesh.position.y = h * 0.5;
      }
      grp._meshH = h;
      grp._meshW = w;
      if (grp._shadow) {
        const sw = newScale * 0.9;
        const sd = newScale * 0.25;
        grp._shadow.geometry.dispose();
        grp._shadow.geometry = new THREE.PlaneGeometry(sw, sd);
        grp._shadow.scale.set(w / sw, 1, 1);
      }
    }
    grp._itemScale = newScale;
    obj.scale = newScale;
  }

  liftObject(obj, deltaY) {
    if (!obj.mesh3d) return;
    obj._wy = Math.max(0, (obj._wy ?? 0) + deltaY);
    obj.mesh3d.position.y = obj._wy;
  }

  moveObject(obj, wx, wz) {
    obj._wx = wx; obj._wz = wz;
    obj._wy = 0;  // riposiziona sul suolo
    obj.x = wx * 100; obj.y = wz * 100;
    if (obj.mesh3d) obj.mesh3d.position.set(wx, 0, wz);
  }

  getAll()       { return this._objects; }
  initChunks()   {}
  updateChunks() {}
}
