// js/systems/CoinSpawner.js
class CoinSpawner {
    constructor(game) {
        this.game = game;
        this._coins = [];
        this._coinTimer=170000; this._gemTimer=290000;
        this._coinInterval=180000; this._gemInterval=300000;
        this._coinLife=60000; this._maxItems=40; this._collectR=3.0;
        this._coinTex = this._makeIconTex('🪙','#ffd040');
        this._gemTex  = this._makeIconTex('💎','#00e5ff');
        setTimeout(()=>{ for(let i=0;i<5;i++) this._spawn('coin'); this._spawn('gem'); }, 150);
    }
    _makeIconTex(emoji, color) {
        const c=document.createElement('canvas'); c.width=c.height=128;
        const ctx=c.getContext('2d');
        const g=ctx.createRadialGradient(64,64,20,64,64,64);
        g.addColorStop(0,color+'cc'); g.addColorStop(1,color+'00');
        ctx.fillStyle=g; ctx.fillRect(0,0,128,128);
        ctx.font='70px serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
        ctx.fillText(emoji,64,68);
        return new THREE.CanvasTexture(c);
    }
    getCoins() { return this._coins.map(c=>({x:c.x*100,y:c.z*100,type:c.type})); }
    update(delta, dogX, dogZ) {
        this._coinTimer+=delta; this._gemTimer+=delta;
        if (this._coinTimer>=this._coinInterval) { this._coinTimer=0; for(let i=0;i<10;i++) this._spawn('coin'); window.showNotif?.('notif-coin','🪙 Coins appeared!',2500); }
        if (this._gemTimer>=this._gemInterval)   { this._gemTimer=0; this._spawn('gem'); window.showNotif?.('notif-coin','💎 A gem appeared!',2500); }
        for (let i=this._coins.length-1; i>=0; i--) {
            const c=this._coins[i]; c.age+=delta;
            const dx=dogX-c.x, dz=dogZ-c.z;
            if (dx*dx+dz*dz<=this._collectR*this._collectR) { this._collect(c); this._coins.splice(i,1); continue; }
            if (c.age>=this._coinLife) { this._destroy(c); this._coins.splice(i,1); continue; }
            const bob=Math.sin(c.age*0.003)*0.25;
            const alpha=c.age>this._coinLife-5000?(this._coinLife-c.age)/5000:1.0;
            c.mesh.position.y=1.2+bob; c.mesh.material.opacity=alpha; c.mesh.rotation.y+=0.02;
        }
    }
    _getFreePos() {
        const WS=this.game.worldSize-5;
        for(let t=0;t<100;t++){const x=(Math.random()-0.5)*WS*2,z=(Math.random()-0.5)*WS*2;if(Math.abs(x)<10&&Math.abs(z)<10)continue;return{x,z};}
        return null;
    }
    _spawn(type) {
        if(this._coins.length>=this._maxItems) return;
        const p=this._getFreePos(); if(!p) return;
        const value=type==='gem'?200:(1+Math.floor(Math.random()*3))*5;
        const tex=type==='gem'?this._gemTex:this._coinTex;
        const mat=new THREE.SpriteMaterial({map:tex,transparent:true,alphaTest:0.01,opacity:1});
        const mesh=new THREE.Sprite(mat);
        mesh.scale.set(1.8,1.8,1); mesh.position.set(p.x,1.2,p.z);
        this.game.scene.add(mesh);
        this._coins.push({x:p.x,z:p.z,type,value,mesh,age:0});
    }
    _collect(c) {
        this.game.stats.coins+=c.value;
        const txt=c.type==='gem'?`+${c.value}💎`:`+${c.value}🪙`;
        const pos3=new THREE.Vector3(c.x,1.5,c.z);
        pos3.project(this.game.camera);
        const sx=(pos3.x*0.5+0.5)*window.innerWidth, sy=(-pos3.y*0.5+0.5)*window.innerHeight;
        window.showCoinPop?.(sx,sy,txt);
        this._destroy(c);
        if(Math.random()<0.25) window.showNotif?.('notif-coin','📺 Watch an ad for +100 bonus coins!',3000);
    }
    _destroy(c) { this.game.scene.remove(c.mesh); c.mesh.material.dispose(); }
}
