// DogController.js v12 — back sprite when moving forward (away from camera)
class DogController {
  constructor(game) {
    this.game = game;
    this.x = 4;   // start on main road
    this.z = 4;
    this._speed    = 18.0;
    this._runSpeed = 42.0;
    this._isRunning = false;
    this._moveDir  = new THREE.Vector2(0, 0);
    this._isMoving = false;
    this._flipX    = false;
    this._screenVx = 0;
    this._screenVz = 0;
    this._animTimer = 0;
    this._animFrame = 0;
    this._animFPS   = 8;
    this._group  = null;
    this._mesh   = null;
    this._shadow = null;
    this._frontTex = new Array(13).fill(null);
    this._rightTex = new Array(17).fill(null);
    this._backTex  = new Array(10).fill(null);   // ← back sprites
    this._texReady = false;
    this._texCount = 0;
    this._keys     = {};
    this._joyId    = null;
    this._joyOrigX = 0;
    this._joyOrigY = 0;
    this._shootCooldown = 0;
    this._bullets = [];
    this._vehicle = null;
    this._collBoxes = [];   // {cx, cz, hw, hd}
    this._loadTextures();
    this._buildMesh();
    this._setupInput();
    this._bulletGroup = new THREE.Group();
    this.game.scene.add(this._bulletGroup);
  }

  registerCollider(cx, cz, hw, hd) {
    this._collBoxes.push({ cx, cz, hw, hd });
  }

  // Returns: 0=free, else penetration depth (negative = inside)
  _penetration(px, pz) {
    const R = 1.6;
    let minDep = Infinity;
    for (const b of this._collBoxes) {
      const ox = Math.abs(px - b.cx) - (b.hw + R);
      const oz = Math.abs(pz - b.cz) - (b.hd + R);
      if (ox < 0 && oz < 0) {
        // Inside: penetration depth = most-negative axis
        minDep = Math.min(minDep, Math.max(ox, oz));
      }
    }
    return minDep === Infinity ? 0 : minDep; // negative if inside
  }

  _checkCollision(nx, nz) {
    return this._penetration(nx, nz) < 0;
  }

  _loadTextures() {
    const total = 13 + 17 + 10;   // front + right + back
    const onLoad = () => { this._texCount++; if (this._texCount >= total) this._texReady = true; };
    for (let i = 0; i < 13; i++) {
      new THREE.TextureLoader().load(`assets/sprites/dog/dog.front/dog.${i+1}.png`,
        tex => { tex.minFilter = THREE.LinearFilter; this._frontTex[i] = tex; onLoad(); }, undefined, ()=>onLoad());
    }
    for (let i = 0; i < 17; i++) {
      new THREE.TextureLoader().load(`assets/sprites/dog/dog.right/dog.${i+1}.png`,
        tex => { tex.minFilter = THREE.LinearFilter; this._rightTex[i] = tex; onLoad(); }, undefined, ()=>onLoad());
    }
    // Back sprites: dog1.png…dog10.png (no dot between "dog" and number)
    for (let i = 0; i < 10; i++) {
      new THREE.TextureLoader().load(`assets/sprites/dog/dog.back/dog${i+1}.png`,
        tex => { tex.minFilter = THREE.LinearFilter; this._backTex[i] = tex; onLoad(); }, undefined, ()=>onLoad());
    }
  }

  _buildMesh() {
    this._group = new THREE.Group();
    this._group.position.set(this.x, 0, this.z);
    this._shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 0.7),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })
    );
    this._shadow.rotation.x = -Math.PI / 2;
    this._shadow.position.y = 0.01;
    this._shadow.renderOrder = -1;
    this._group.add(this._shadow);
    const W = 4.8, H = 3.0;
    const geo = new THREE.PlaneGeometry(W, H);
    geo.translate(0, H / 2, 0);
    this._mesh = new THREE.Mesh(geo,
      new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.04, side: THREE.DoubleSide }));
    this._group.add(this._mesh);
    this.game.scene.add(this._group);
  }

  _fireBullet() {
    if (this._shootCooldown > 0) return;
    this._shootCooldown = 0.05;
    const camDx = this.x - this.game.camera.position.x;
    const camDz = this.z - this.game.camera.position.z;
    const len = Math.hypot(camDx, camDz) || 1;
    const shootDx = camDx / len, shootDz = camDz / len;
    const camDir = new THREE.Vector3(0, 0, -1);
    camDir.applyQuaternion(this.game.camera.quaternion).normalize();
    const shootDy = Math.max(0, -camDir.y + 0.1);
    const bullet = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff4400 })
    );
    bullet.position.set(this.x, 1.5, this.z);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff8800, transparent: true, opacity: 0.4 }));
    bullet.add(glow);
    this._bulletGroup.add(bullet);
    this._bullets.push({ mesh: bullet, dx: shootDx, dz: shootDz, dy: shootDy, speed: 140, life: 3.5 });
  }

  _explodeNPC(npc) {
    npc._exploded = true;
    npc.mesh.visible = false;
    npc.tag.style.display = 'none';
    const wx = npc.wx, wz = npc.wz;
    const colors = [0xff4400, 0xff8800, 0xffcc00, 0xffffff, 0xff2200];
    const parts = [];
    for (let i = 0; i < 20; i++) {
      const p = new THREE.Mesh(
        new THREE.SphereGeometry(0.1 + Math.random() * 0.3, 6, 6),
        new THREE.MeshBasicMaterial({ color: colors[Math.floor(Math.random() * colors.length)], transparent: true })
      );
      p.position.set(wx + (Math.random()-0.5)*2, 1.5+Math.random()*2, wz + (Math.random()-0.5)*2);
      const spd = 5 + Math.random() * 10, ang = Math.random() * Math.PI * 2;
      p._vx = Math.cos(ang)*spd; p._vy = 5+Math.random()*7; p._vz = Math.sin(ang)*spd;
      p._life = 1.5 + Math.random();
      this.game.scene.add(p); parts.push(p);
    }
    if (this.game.stats) {
      const reward = 5 + Math.floor(Math.random() * 20);
      this.game.stats.coins += reward;
      window.updateHUD?.(this.game.stats);
      const p3 = new THREE.Vector3(wx, 2, wz);
      p3.project(this.game.camera);
      window.showCoinPop?.((p3.x*.5+.5)*innerWidth, (-p3.y*.5+.5)*innerHeight-40, `💥+${reward}🪙`);
    }
    const animParts = () => {
      for (let i = parts.length-1; i>=0; i--) {
        const p = parts[i]; p._life -= 0.016;
        p._vy -= 0.016*14;
        p.position.x += p._vx*0.016; p.position.y += p._vy*0.016; p.position.z += p._vz*0.016;
        p.material.opacity = Math.max(0, p._life/1.5);
        if (p._life<=0) { this.game.scene.remove(p); parts.splice(i,1); }
      }
      if (parts.length>0) requestAnimationFrame(animParts);
    };
    animParts();
    setTimeout(() => {
      npc._exploded = false; npc.mesh.visible = true; npc.tag.style.display = '';
      npc.wx = npc.x + (Math.random()-0.5)*10; npc.wz = npc.z + (Math.random()-0.5)*10;
      npc.mesh.position.set(npc.wx, 0, npc.wz); npc._talkCooldown = 5;
    }, 8000);
  }

  _updateBullets(dt) {
    if (this._shootCooldown > 0) this._shootCooldown -= dt;
    const npcs = this.game.npcManager?.npcs ?? [];
    for (let i = this._bullets.length-1; i>=0; i--) {
      const b = this._bullets[i];
      b.life -= dt;
      b.mesh.position.x += b.dx * b.speed * dt;
      b.mesh.position.z += b.dz * b.speed * dt;
      b.mesh.position.y += (b.dy||0) * b.speed * dt;
      if (b.mesh.children[0]) b.mesh.children[0].scale.setScalar(1+0.4*Math.sin(b.life*40));
      let hit = false;
      for (const npc of npcs) {
        if (npc._exploded) continue;
        if (Math.hypot(b.mesh.position.x - npc.wx, b.mesh.position.z - npc.wz) < 3.5) {
          this._explodeNPC(npc); hit = true; break;
        }
      }
      if (b.life<=0 || hit) { this._bulletGroup.remove(b.mesh); this._bullets.splice(i,1); }
    }
  }

  _setupInput() {
    window.addEventListener('keydown', e => {
      this._keys[e.code] = true;
      if (e.code==='ShiftLeft'||e.code==='ShiftRight') this._setRun(true);
      if (e.code==='KeyF'||e.code==='Space') this._fireBullet();
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', e => {
      this._keys[e.code] = false;
      if (e.code==='ShiftLeft'||e.code==='ShiftRight') this._setRun(false);
    });
    const runBtn = document.getElementById('btn-run');
    if (runBtn) {
      runBtn.addEventListener('touchstart',e=>{e.preventDefault();this._setRun(true);},{passive:false});
      runBtn.addEventListener('touchend',e=>{e.preventDefault();this._setRun(false);},{passive:false});
      runBtn.addEventListener('mousedown',()=>this._setRun(true));
      window.addEventListener('mouseup',()=>{if(this._isRunning)this._setRun(false);});
    }
    const fireBtn = document.getElementById('btn-fire');
    if (fireBtn) {
      let fireIv=null;
      fireBtn.addEventListener('touchstart',e=>{e.preventDefault();this._fireBullet();fireIv=setInterval(()=>this._fireBullet(),80);},{passive:false});
      fireBtn.addEventListener('touchend',e=>{e.preventDefault();clearInterval(fireIv);},{passive:false});
      fireBtn.addEventListener('mousedown',()=>{this._fireBullet();fireIv=setInterval(()=>this._fireBullet(),80);});
      window.addEventListener('mouseup',()=>clearInterval(fireIv));
    }
    const exitBtn = document.getElementById('btn-exit-vehicle');
    if (exitBtn) {
      exitBtn.addEventListener('click',()=>this.exitVehicle());
      exitBtn.addEventListener('touchstart',e=>{e.preventDefault();this.exitVehicle();},{passive:false});
    }
    const joy = document.getElementById('btn-joy');
    if (joy) {
      joy.addEventListener('touchstart',e=>{
        e.preventDefault(); const t=e.changedTouches[0]; this._joyId=t.identifier;
        const r=joy.getBoundingClientRect(); this._joyOrigX=r.left+r.width/2; this._joyOrigY=r.top+r.height/2;
      },{passive:false});
      joy.addEventListener('touchmove',e=>{
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier!==this._joyId) continue;
          const dx=t.clientX-this._joyOrigX, dy=t.clientY-this._joyOrigY;
          const len=Math.hypot(dx,dy),maxR=38;
          const nx=len>maxR?dx/len:dx/maxR, ny=len>maxR?dy/len:dy/maxR;
          this._moveDir.set(nx,ny);
          const th=document.getElementById('joy-thumb');
          if(th) th.style.transform=`translate(calc(-50% + ${nx*30}px), calc(-50% + ${ny*30}px))`;
        }
      },{passive:false});
      const joyEnd=e=>{
        for (const t of e.changedTouches) {
          if(t.identifier!==this._joyId) continue;
          this._joyId=null; this._moveDir.set(0,0);
          const th=document.getElementById('joy-thumb');
          if(th) th.style.transform='translate(-50%,-50%)';
        }
      };
      joy.addEventListener('touchend',joyEnd,{passive:false});
      joy.addEventListener('touchcancel',joyEnd,{passive:false});
      let _md=false;
      joy.addEventListener('mousedown',()=>{_md=true;const r=joy.getBoundingClientRect();this._joyOrigX=r.left+r.width/2;this._joyOrigY=r.top+r.height/2;});
      window.addEventListener('mousemove',e=>{
        if(!_md) return;
        const dx=e.clientX-this._joyOrigX, dy=e.clientY-this._joyOrigY;
        const len=Math.hypot(dx,dy),maxR=38;
        const nx=len>maxR?dx/len:dx/maxR, ny=len>maxR?dy/len:dy/maxR;
        this._moveDir.set(nx,ny);
        const th=document.getElementById('joy-thumb');
        if(th) th.style.transform=`translate(calc(-50% + ${nx*30}px), calc(-50% + ${ny*30}px))`;
      });
      window.addEventListener('mouseup',()=>{
        if(!_md) return; _md=false; this._moveDir.set(0,0);
        const th=document.getElementById('joy-thumb');
        if(th) th.style.transform='translate(-50%,-50%)';
      });
    }
  }

  _setRun(on) {
    this._isRunning = on;
    document.getElementById('btn-run')?.classList.toggle('active', on);
  }

  enterVehicle(vehicle) { this._vehicle = vehicle; this._group.visible = false; }
  exitVehicle() {
    if (!this._vehicle) return;
    this.x = this._vehicle.x + 3; this.z = this._vehicle.z;
    this._group.position.set(this.x, 0, this.z);
    this._group.visible = true; this._vehicle = null;
    document.getElementById('btn-exit-vehicle').style.display = 'none';
  }

  update(dt) {
    if (this._vehicle) {
      this._vehicle.update(dt, this._keys, this._moveDir, this._isRunning);
      this.x = this._vehicle.x; this.z = this._vehicle.z;
      const t=this.game.camTarget;
      t.x += (this.x-t.x)*0.07; t.z += (this.z-t.z)*0.07;
    } else {
      this._handleMovement(dt);
      this._updateAnimation(dt);
      this._updateSprite();
      this._billboardToCamera();
      this._followCamera();
    }
    this._updateBullets(dt);
  }

  _handleMovement(dt) {
    if (this.game._demoMode && this._autoTarget) {
      const dx=this._autoTarget.x-this.x, dz=this._autoTarget.z-this.z;
      const dist=Math.hypot(dx,dz);
      if (dist>3) {
        const vxA=dx/dist, vzA=dz/dist;
        const a=this.game.camAngle;
        this._screenVx=vxA*Math.cos(-a)+vzA*Math.sin(-a);
        this._screenVz=-vxA*Math.sin(-a)+vzA*Math.cos(-a);
        this._isMoving=true; this._isRunning=true;
        const nx=this.x+vxA*this._runSpeed*dt, nz=this.z+vzA*this._runSpeed*dt;
        this._move(nx, nz);
        return;
      }
    }

    let vx=0, vz=0;
    if(this._keys['ArrowLeft']||this._keys['KeyA']) vx=-1;
    if(this._keys['ArrowRight']||this._keys['KeyD']) vx=1;
    if(this._keys['ArrowUp']||this._keys['KeyW']) vz=-1;
    if(this._keys['ArrowDown']||this._keys['KeyS']) vz=1;
    vx+=this._moveDir.x; vz+=this._moveDir.y;
    if(vx!==0&&vz!==0){vx*=0.707;vz*=0.707;}
    const mag=Math.hypot(vx,vz);
    this._isMoving=mag>0.05;
    if (this._isMoving) {
      this._screenVx=vx; this._screenVz=vz;
      if(vx>0.05) this._flipX=false;
      if(vx<-0.05) this._flipX=true;
      const a=this.game.camAngle;
      // POV fix: camera faces +Z so screen-right=-X → negate both vx and vz
      const effVx = this.game._povMode ? -vx : vx;
      const effVz = this.game._povMode ? -vz : vz;
      const wx=effVx*Math.cos(a)+effVz*Math.sin(a);
      const wz=-effVx*Math.sin(a)+effVz*Math.cos(a);
      const speed=this._isRunning?this._runSpeed:this._speed;
      this._move(this.x+wx*speed*dt, this.z+wz*speed*dt);
    }
  }

  _move(nx, nz) {
    const curDep = this._penetration(this.x, this.z);
    const isAlreadyInside = curDep < 0;

    if (isAlreadyInside) {
      // Allow any move that reduces penetration (escape from building)
      const newDep = this._penetration(nx, nz);
      if (newDep >= curDep) {
        // Try axis separately
        const depX = this._penetration(nx, this.z);
        const depZ = this._penetration(this.x, nz);
        if (depX >= curDep) this.x = nx;
        if (depZ >= curDep) this.z = nz;
      } else {
        this.x = nx; this.z = nz;
      }
    } else {
      // Normal: block entry into buildings, slide along walls
      const colX = this._checkCollision(nx, this.z);
      const colZ = this._checkCollision(this.x, nz);
      if (!colX) this.x = nx;
      if (!colZ) this.z = nz;
    }
    this._group.position.set(this.x, 0, this.z);
  }

  _updateAnimation(dt) {
    if(!this._isMoving){this._animFrame=0;this._animTimer=0;return;}
    const fps=this._isRunning?16:this._animFPS;
    this._animTimer+=dt;
    if(this._animTimer>=1/fps){this._animTimer=0;this._animFrame++;}
  }

  _updateSprite() {
    if(!this._texReady) return;
    const vz = this._screenVz || 0, vx = this._screenVx || 0;
    const az = Math.abs(vz), ax = Math.abs(vx);

    // Decide direction: back = moving away from camera (vz < -0.3)
    //                   front = moving toward camera (vz > 0.3)
    //                   side  = lateral movement
    const useBack  = this._isMoving && vz < -0.3 && az > ax * 0.5;
    const useFront = this._isMoving && vz >  0.3 && az > ax * 0.5;

    let tex;
    if (useBack)       tex = this._backTex [this._animFrame % 10];
    else if (useFront) tex = this._frontTex[this._animFrame % 13];
    else               tex = this._rightTex[this._animFrame % 17];

    if (!tex) return;
    const mat = this._mesh.material;
    if (mat.map !== tex) { mat.map = tex; mat.needsUpdate = true; }

    // Back sprite: no flipX needed (symmetric from behind)
    // Side sprite: flip for left movement
    if (useBack)       this._mesh.scale.x = 1;
    else if (useFront) this._mesh.scale.x = 1;
    else               this._mesh.scale.x = this._flipX ? -1 : 1;

    this._mesh.scale.y = (useBack || useFront) ? 1.12 : 1.0;
  }

  _billboardToCamera() {
    const dx = this.game.camera.position.x - this.x;
    const dz = this.game.camera.position.z - this.z;
    const baseAngle = Math.atan2(dx, dz);
    const vz = this._screenVz || 0, vx = this._screenVx || 0;
    const az = Math.abs(vz), ax = Math.abs(vx);

    const useBack  = this._isMoving && vz < -0.3 && az > ax * 0.5;
    const useFront = this._isMoving && vz >  0.3 && az > ax * 0.5;

    if (useBack || useFront) {
      // Billboard flat toward camera for front/back sprites
      this._mesh.rotation.y = baseAngle;
    } else if (this._isMoving && az > ax) {
      this._mesh.rotation.y = baseAngle + (vz < 0 ? -Math.PI / 2 : Math.PI / 2);
    } else {
      this._mesh.rotation.y = baseAngle;
    }
  }

  _followCamera() {
    const t=this.game.camTarget;
    const lp=this.game._povMode?0.14:0.07;
    t.x+=(this.x-t.x)*lp; t.z+=(this.z-t.z)*lp;
  }

  getX(){return this.x;}
  getZ(){return this.z;}
}
