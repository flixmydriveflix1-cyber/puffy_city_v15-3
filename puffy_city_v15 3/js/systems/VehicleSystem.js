// VehicleSystem.js — 3D vehicles Puffy can ride
class VehicleSystem {
  constructor(game) {
    this.game = game;
    this.vehicles = [];
    this._spawnAll();
  }

  _buildCar(color1, color2) {
    const g = new THREE.Group();
    const mat = c => new THREE.MeshLambertMaterial({ color: c });
    // Body
    const body = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.6, 3.0), mat(color1));
    body.position.set(0, 1.0, 0); body.castShadow = true; g.add(body);
    // Cab top
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.2, 2.6), mat(color2));
    cab.position.set(0.3, 2.2, 0); cab.castShadow = true; g.add(cab);
    // Windshield
    const wind = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 2.2), mat(0xaaddff));
    wind.position.set(1.4, 2.2, 0); g.add(wind);
    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.55, 12);
    const wheelMat = mat(0x222222);
    const hubMat   = mat(0xaaaaaa);
    const wPos = [[-1.8,0.5,1.7],[1.8,0.5,1.7],[-1.8,0.5,-1.7],[1.8,0.5,-1.7]];
    for (const [wx,wy,wz] of wPos) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.z = Math.PI/2; w.position.set(wx,wy,wz); w.castShadow=true; g.add(w);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.25,0.6,8), hubMat);
      hub.rotation.z = Math.PI/2; hub.position.set(wx,wy,wz); g.add(hub);
    }
    // Headlights
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.22,8,8), mat(0xffffaa));
    hl.position.set(2.8,1.0,0.9); g.add(hl);
    const hr = new THREE.Mesh(new THREE.SphereGeometry(0.22,8,8), mat(0xffffaa));
    hr.position.set(2.8,1.0,-0.9); g.add(hr);
    return g;
  }

  _buildMotorcycle(color) {
    const g = new THREE.Group();
    const mat = c => new THREE.MeshLambertMaterial({ color: c });
    // Frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.3, 0.4), mat(color));
    frame.position.set(0, 1.2, 0); g.add(frame);
    // Tank
    const tank = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.5), mat(color));
    tank.position.set(0, 1.6, 0); g.add(tank);
    // Seat
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.25, 0.55), mat(0x111111));
    seat.position.set(-0.3, 1.9, 0); g.add(seat);
    // Handlebars
    const hb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 1.4), mat(0x888888));
    hb.position.set(1.3, 1.7, 0); g.add(hb);
    // Wheels
    const wGeo = new THREE.TorusGeometry(0.65, 0.18, 8, 20);
    const wMat = mat(0x222222);
    const fw = new THREE.Mesh(wGeo, wMat); fw.position.set(1.5, 0.65, 0); g.add(fw);
    const rw = new THREE.Mesh(wGeo, wMat); rw.position.set(-1.5, 0.65, 0); g.add(rw);
    // Exhaust
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.12,1.2,8), mat(0x555555));
    ex.rotation.z = Math.PI/2; ex.position.set(-0.8, 0.7, 0.3); g.add(ex);
    return g;
  }

  _buildTruck(color) {
    const g = new THREE.Group();
    const mat = c => new THREE.MeshLambertMaterial({ color: c });
    // Cabin
    const cab = new THREE.Mesh(new THREE.BoxGeometry(3.5, 3.0, 3.2), mat(color));
    cab.position.set(1.5, 1.5, 0); cab.castShadow = true; g.add(cab);
    // Cargo bed
    const bed = new THREE.Mesh(new THREE.BoxGeometry(7.0, 2.8, 3.2), mat(0xdddddd));
    bed.position.set(-2.5, 1.4, 0); bed.castShadow = true; g.add(bed);
    // Wheels big
    const wGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.7, 14);
    const wMat = mat(0x111111);
    const wps = [[1.5,0.85,2],[1.5,0.85,-2],[-1.5,0.85,2],[-1.5,0.85,-2],[-3.5,0.85,2],[-3.5,0.85,-2]];
    for (const [wx,wy,wz] of wps) {
      const w = new THREE.Mesh(wGeo, wMat); w.rotation.z=Math.PI/2; w.position.set(wx,wy,wz); w.castShadow=true; g.add(w);
    }
    // Exhaust stack
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.2,2.5,8), mat(0x444444));
    ex.position.set(1.5, 3.5, 1.4); g.add(ex);
    return g;
  }

  _buildHovercraft(color) {
    const g = new THREE.Group();
    const mat = c => new THREE.MeshLambertMaterial({ color: c });
    // Main body (disk)
    const body = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.8, 0.8, 16), mat(color));
    body.position.set(0, 1.2, 0); body.castShadow=true; g.add(body);
    // Cockpit dome
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 12, 0, Math.PI*2, 0, Math.PI/2), mat(0x88ddff));
    dome.position.set(0, 1.7, 0); g.add(dome);
    // Fan
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.3, 12), mat(0x555555));
    fan.position.set(0, 0.4, 0); g.add(fan);
    // Hover glow
    const glowGeo = new THREE.CylinderGeometry(3.6, 4.0, 0.3, 16);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.35 });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.set(0, 0.3, 0); g.add(glow);
    g._glowMat = glowMat;
    g._animT = 0;
    return g;
  }

  _spawnAll() {
    const defs = [
      { build: ()=>this._buildCar(0xff2200, 0xcc1100),    x:  15, z: -5,  label: '🏎️ Macchina Rossa',   speed: 18, turnSpeed: 2.2, type:'car' },
      { build: ()=>this._buildCar(0x2244ff, 0x1133cc),    x: -20, z: 15,  label: '🚗 Macchina Blu',     speed: 16, turnSpeed: 2.0, type:'car' },
      { build: ()=>this._buildMotorcycle(0xffaa00),        x:  25, z: 20,  label: '🏍️ Moto Arancio',    speed: 24, turnSpeed: 2.8, type:'moto' },
      { build: ()=>this._buildTruck(0x22aa44),             x: -30, z: -20, label: '🚛 Camion Verde',     speed: 12, turnSpeed: 1.5, type:'truck' },
      { build: ()=>this._buildHovercraft(0xaa00ff),        x:  35, z: -30, label: '🛸 Hovercraft',       speed: 20, turnSpeed: 3.0, type:'hover' },
    ];

    for (const def of defs) {
      const mesh = def.build();
      mesh.position.set(def.x, 0, def.z);
      this.game.scene.add(mesh);

      // Entry indicator
      const tag = document.createElement('div');
      tag.style.cssText = 'position:fixed;z-index:1800;pointer-events:none;font-family:Rajdhani,sans-serif;font-size:11px;font-weight:700;color:#ffcc00;text-shadow:0 1px 6px rgba(0,0,0,.9);transform:translateX(-50%);opacity:0;transition:opacity .2s;white-space:nowrap;background:rgba(0,0,0,.5);padding:2px 8px;border-radius:8px;border:1px solid rgba(255,200,0,.4)';
      tag.textContent = def.label + ' — Premi E per salire!';
      document.body.appendChild(tag);

      const vs = this;
      const vObj = {
        ...def,
        mesh,
        tag,
        x: def.x,
        z: def.z,
        angle: 0,
        _animT: 0,
        occupied: false,
        _entered: false,
        update(dt, keys, joyDir, running) { vs.update_vehicle(this, dt, keys, joyDir, running); },
      };
      this.vehicles.push(vObj);
    }
  }

  update(dt) {
    const dogX = this.game.dog?.getX() ?? 0;
    const dogZ = this.game.dog?.getZ() ?? 0;
    const inVehicle = !!this.game.dog?._vehicle;

    for (const v of this.vehicles) {
      if (v.type === 'hover' && v.mesh._glowMat) {
        v._animT += dt;
        v.mesh._glowMat.opacity = 0.25 + 0.2 * Math.sin(v._animT * 4);
        v.mesh.position.y = 0.4 + 0.25 * Math.sin(v._animT * 2);
      }

      // Show entry tag when near
      const dist = Math.hypot(dogX - v.x, dogZ - v.z);
      if (!inVehicle && dist < 7) {
        v.tag.style.opacity = Math.min(1, (7 - dist) / 4).toString();
        this._updateTag(v);
        // Auto-enter on 'E' key
        if (!v.occupied && this.game.dog?._keys?.['KeyE']) {
          this._enterVehicle(v);
        }
      } else {
        v.tag.style.opacity = '0';
      }
    }
  }

  _updateTag(v) {
    const p = new THREE.Vector3(v.x, 3.5, v.z);
    p.project(this.game.camera);
    if (p.z > 1) { v.tag.style.opacity = '0'; return; }
    v.tag.style.left = ((p.x * .5 + .5) * innerWidth) + 'px';
    v.tag.style.top  = ((-p.y * .5 + .5) * innerHeight) + 'px';
  }

  _enterVehicle(v) {
    if (v.occupied) return;
    v.occupied = true;
    v._entered = true;
    this.game.dog?.enterVehicle(v);
    document.getElementById('btn-exit-vehicle').style.display = 'flex';
    v.tag.style.opacity = '0';
    window.showNotif?.('notif-save', `🚗 Sei su ${v.label}! Frecce/joystick per guidare, EXIT per scendere`, 3000);
  }

  // Called by dog when vehicle update runs
  update_vehicle(v, dt, keys, joyDir, running) {
    // Forward/back
    let accel = 0;
    if (keys?.['ArrowUp']   || keys?.['KeyW'] || (joyDir && joyDir.y < -0.2)) accel =  1;
    if (keys?.['ArrowDown'] || keys?.['KeyS'] || (joyDir && joyDir.y >  0.2)) accel = -0.5;

    // Turn
    let turn = 0;
    if (keys?.['ArrowLeft']  || keys?.['KeyA'] || (joyDir && joyDir.x < -0.2)) turn = -1;
    if (keys?.['ArrowRight'] || keys?.['KeyD'] || (joyDir && joyDir.x >  0.2)) turn =  1;

    const spd = running ? v.speed * 1.6 : v.speed;
    v.angle += turn * v.turnSpeed * dt * accel;
    v.x += Math.sin(v.angle) * accel * spd * dt;
    v.z += Math.cos(v.angle) * accel * spd * dt;
    v.mesh.position.set(v.x, v.type === 'hover' ? v.mesh.position.y : 0, v.z);
    v.mesh.rotation.y = v.angle;

    // Wheel spin animation for car
    if (v.type === 'car' || v.type === 'truck') {
      v._animT += dt * accel * spd * 0.4;
      v.mesh.children.forEach(c => {
        if (c.geometry?.type === 'CylinderGeometry' && c.position.y < 1) {
          c.rotation.x = v._animT;
        }
      });
    }
  }

  exitVehicle(v) {
    v.occupied = false;
  }
}
