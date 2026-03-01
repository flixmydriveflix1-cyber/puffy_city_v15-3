// js/systems/StatsManager.js
class StatsManager {
    constructor(game) {
        this.game   = game;
        this.health = this.hunger = this.energy = this.cleanliness = this.happiness = 100;
        this.coins  = 200; this.gems = 5;
        this.dayCount = this.ageInDays = 1;
        this._hT = this._eT = this._cT = this._hlT = this._coT = this._dayT = 0;
        this.isDead    = false;
        this.isRunning = false;
        this._load();
    }
    _save() {
        try { localStorage.setItem('puffy_v5', JSON.stringify({ health:this.health, hunger:this.hunger, energy:this.energy, cleanliness:this.cleanliness, happiness:this.happiness, coins:this.coins, gems:this.gems, dayCount:this.dayCount, ageInDays:this.ageInDays })); } catch(e) {}
    }
    _load() {
        try {
            const d = JSON.parse(localStorage.getItem('puffy_v5') || 'null'); if (!d) return;
            const n = k => typeof d[k] === 'number';
            if (n('health'))      this.health      = Math.min(100, Math.max(0, d.health));
            if (n('hunger'))      this.hunger      = Math.min(100, Math.max(0, d.hunger));
            if (n('energy'))      this.energy      = Math.min(100, Math.max(0, d.energy));
            if (n('cleanliness')) this.cleanliness = Math.min(100, Math.max(0, d.cleanliness));
            if (n('happiness'))   this.happiness   = Math.min(100, Math.max(0, d.happiness));
            if (n('coins'))       this.coins       = Math.max(0, d.coins);
            if (n('gems'))        this.gems        = Math.max(0, d.gems);
            if (n('dayCount'))    this.dayCount    = Math.max(1, d.dayCount);
            if (n('ageInDays'))   this.ageInDays   = Math.max(1, d.ageInDays);
        } catch(e) {}
    }
    resetSave() {
        try { localStorage.removeItem('puffy_v5'); } catch(e) {}
        this.health=this.hunger=this.energy=this.cleanliness=this.happiness=100;
        this.coins=200; this.gems=5; this.dayCount=this.ageInDays=1;
        this.isDead=false; this._hT=this._eT=this._cT=this._hlT=this._coT=this._dayT=0;
    }
    getAge() { const d=this.ageInDays; if(d<30) return d+'d'; if(d<365) return Math.floor(d/30)+'mo'; const y=Math.floor(d/365),m=Math.floor((d%365)/30); return m>0?`${y}y ${m}mo`:`${y}y`; }
    getMood() { const a=(this.health+this.hunger+this.energy+this.cleanliness+this.happiness)/5; return a>80?'😊':a>60?'🙂':a>40?'😐':a>20?'😟':'😵'; }
    addCoins(n)   { this.coins += n; }
    spendCoins(n) { if(this.coins<n) return false; this.coins-=n; return true; }
    addGems(n)    { this.gems += n; }
    spendGems(n)  { if(this.gems<n) return false; this.gems-=n; return true; }
    restoreAfterAd() { this.health=this.hunger=this.energy=this.cleanliness=this.happiness=100; this.isDead=false; this._hT=this._eT=this._cT=this._hlT=0; this._save(); }
    restoreWithCoins() { if(!this.spendCoins(200)) return false; this.restoreAfterAd(); return true; }
    update(delta) {
        if (this.isDead) return;
        this._hT+=delta; this._eT+=delta; this._cT+=delta; this._hlT+=delta; this._coT+=delta; this._dayT+=delta;
        if (this._dayT>=600000) { this._dayT=0; this.dayCount++; this.ageInDays++; this._save(); }
        if (this._hT>=180000)   { this._hT=0; this.hunger=Math.max(0,this.hunger-10); }
        if (this._eT>=(this.isRunning?60000:300000)) { this._eT=0; this.energy=Math.max(0,this.energy-10); }
        if (this._cT>=420000)   { this._cT=0; this.cleanliness=Math.max(0,this.cleanliness-8); }
        const low=[this.hunger,this.energy,this.cleanliness].filter(s=>s<40).length;
        if (low>=2) this.happiness=Math.max(0,this.happiness-0.05);
        else if (this.happiness<100) this.happiness=Math.min(100,this.happiness+0.01);
        if (this.hunger===0||this.cleanliness===0) { if (this._hlT>=120000) { this._hlT=0; this.health=Math.max(0,this.health-15); } } else { this._hlT=0; if(this.hunger>50&&this.cleanliness>50) this.health=Math.min(100,this.health+0.001); }
        if (this._coT>=30000) { this._coT=0; this.addCoins(1); }
        if (this.health<=0&&!this.isDead) { this.isDead=true; this._save(); setTimeout(()=>this.game?.onDeath?.(), 400); }
    }
}
