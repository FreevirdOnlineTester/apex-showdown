import { CLASS_DEFS } from './classes.js';

export class ShowUI {
  constructor(root, handlers) {
    this.root = root;
    this.h = handlers;
    this.refs = null;
    this.hmTimer = null;
    this.toastTimer = null;
  }

  showMenu(selectedId = 'medium') {
    const cards = Object.values(CLASS_DEFS).map((c) => `
      <button class="class-card ${c.id === selectedId ? 'active' : ''}" data-cls="${c.id}">
        <div class="cname" style="color:${c.id === 'light' ? '#00e5ff' : c.id === 'heavy' ? '#ffd12b' : '#ff2e4c'}">${c.label}</div>
        <div class="cstats">${c.hp} HP • ${c.weaponName}</div>
        <div class="cdesc">${c.desc}</div>
      </button>
    `).join('');

    this.root.innerHTML = `
      <div class="menu-screen">
        <div>
          <div class="broadcast-pill"><span>● LIVE BROADCAST • FINAL BUILD</span></div>
          <h1 class="title-main">APEX<br/><span class="gold">SHOWDOWN</span></h1>
          <p class="title-sub">2-Team 3v3 Arena Showdown with <strong>fair 1v1 duels</strong>! First team to <strong>$20,000</strong> wins — pick any build, breach Monaco walls, hit MEGA Jump Pads & steal Cashouts!</p>
          <div class="class-picker">${cards}</div>
          <div class="cta-stack">
            <button class="show-btn" id="btn-play">
              <span>PLAY MATCH</span>
              <span>→</span>
            </button>
          </div>
        </div>
        <div class="menu-bottom">
          <div class="arena-card">
            <div class="arena-card-kicker">3v3 • 1v1 DUELS • FIRST TO $20,000</div>
            <div class="arena-card-title">MONACO MEGA PLAZA</div>
          </div>
          <div class="keys-row">
            <span class="key-chip"><kbd>WASD</kbd> Move</span>
            <span class="key-chip"><kbd>E</kbd> Vault/Cash/Zip</span>
            <span class="key-chip"><kbd>B</kbd> Jump Pad</span>
            <span class="key-chip"><kbd>Q</kbd> Spec</span>
            <span class="key-chip"><kbd>G/RMB</kbd> Breach</span>
            <span class="key-chip"><kbd>1/2/3</kbd> Class</span>
          </div>
        </div>
      </div>
    `;

    this.root.querySelectorAll('.class-card').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.cls;
        this.root.querySelectorAll('.class-card').forEach((b) => b.classList.toggle('active', b.dataset.cls === id));
        this.h.onSelectClass(id);
      };
    });
    this.root.querySelector('#btn-play').onclick = () => this.h.onPlay();
  }

  showHUD(cls, scores = { vogue: 0, powerhouses: 0 }) {
    this.root.innerHTML = `
      <div class="hud">
        <div class="hud-top">
          <div class="score-bar">
            <div class="team-pill blue"><div class="team-name">THE VOGUE (3 • YOU)</div><div class="team-cash" id="hud-vogue">$${scores.vogue.toLocaleString()}</div></div>
            <div class="team-pill"><div class="team-name">POWERHOUSES (3)</div><div class="team-cash" id="hud-pwr">$${scores.powerhouses.toLocaleString()}</div></div>
          </div>
          <div class="phase-badge" id="hud-phase">1v1 DUEL • GOAL $20,000 • <span id="hud-brk">0</span> BROKEN</div>
        </div>

        <div class="objective-pill" id="hud-obj">VAULT</div>

        <div class="crosshair" id="ch">
          <div class="ch-dot"></div>
          <div class="ch-line ch-top" id="ch-t"></div>
          <div class="ch-line ch-bottom" id="ch-b"></div>
          <div class="ch-line ch-left" id="ch-l"></div>
          <div class="ch-line ch-right" id="ch-r"></div>
        </div>
        <div class="hitmarker" id="hm"></div>
        <div class="elim-toast" id="elim-toast"></div>
        <div class="interact-prompt" id="interact-prompt"></div>

        <div class="hud-bottom">
          <div class="hp-panel">
            <div class="hp-row">
              <span class="hp-num" id="hud-hp">${cls.hp}</span>
              <span class="state-tag" id="hud-state">READY</span>
            </div>
            <div class="hp-track"><div class="hp-fill" id="hud-hp-fill"></div></div>
            <div class="spec-pill" id="hud-spec">[Q] ${cls.specName} READY</div>
          </div>
          <div class="ammo-panel">
            <div class="team-name" id="hud-wname">${cls.label} • ${cls.weaponName}</div>
            <div class="ammo-num" id="hud-ammo">${cls.magSize}<small>/${cls.magSize}</small></div>
          </div>
        </div>
      </div>
    `;
    this.refs = {
      hp: this.root.querySelector('#hud-hp'),
      hpFill: this.root.querySelector('#hud-hp-fill'),
      state: this.root.querySelector('#hud-state'),
      ammo: this.root.querySelector('#hud-ammo'),
      wname: this.root.querySelector('#hud-wname'),
      spec: this.root.querySelector('#hud-spec'),
      vogue: this.root.querySelector('#hud-vogue'),
      pwr: this.root.querySelector('#hud-pwr'),
      obj: this.root.querySelector('#hud-obj'),
      brk: this.root.querySelector('#hud-brk'),
      hm: this.root.querySelector('#hm'),
      toast: this.root.querySelector('#elim-toast'),
      prompt: this.root.querySelector('#interact-prompt'),
      chT: this.root.querySelector('#ch-t'),
      chB: this.root.querySelector('#ch-b'),
      chL: this.root.querySelector('#ch-l'),
      chR: this.root.querySelector('#ch-r')
    };
  }

  flashHitmarker(type = 'body') {
    if (!this.refs?.hm) return;
    this.refs.hm.className = `hitmarker show ${type}`;
    clearTimeout(this.hmTimer);
    this.hmTimer = setTimeout(() => {
      if (this.refs?.hm) this.refs.hm.className = 'hitmarker';
    }, 110);
  }

  showToast(text) {
    if (!this.refs?.toast) return;
    this.refs.toast.textContent = text;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      if (this.refs?.toast) this.refs.toast.textContent = '';
    }, 2200);
  }

  updateHUD({ hp, maxHp, state, ammo, maxAmmo, reloading, recoil, broken = 0, scores, cls, specCd = 0, promptText = '', objectiveText = '' }) {
    if (!this.refs) return;
    if (this.refs.prompt) {
      this.refs.prompt.textContent = promptText;
      this.refs.prompt.classList.toggle('show', !!promptText);
    }
    if (this.refs.obj) this.refs.obj.textContent = objectiveText;
    if (scores) {
      this.refs.vogue.textContent = `$${scores.vogue.toLocaleString()}`;
      this.refs.pwr.textContent = `$${scores.powerhouses.toLocaleString()}`;
    }
    this.refs.hp.textContent = Math.round(hp);
    this.refs.hpFill.style.width = `${Math.max(0, Math.min(100, (hp / maxHp) * 100))}%`;
    if (this.refs.brk) this.refs.brk.textContent = broken;
    if (this.refs.wname) this.refs.wname.textContent = `${cls.label} • ${cls.weaponName}`;
    if (this.refs.spec) {
      this.refs.spec.textContent = specCd > 0 ? `[Q] ${cls.specName} ${specCd.toFixed(1)}s` : `[Q] ${cls.specName} READY`;
      this.refs.spec.style.color = specCd > 0 ? '#94a3b8' : '#00e5ff';
    }
    this.refs.state.textContent = reloading ? 'RELOADING' : state;
    this.refs.ammo.innerHTML = reloading
      ? `<span style="color:#ffd12b">RLD</span>`
      : `${ammo}<small>/${maxAmmo}</small>`;

    const gap = recoil * 8;
    this.refs.chT.style.transform = `translateY(${-gap}px)`;
    this.refs.chB.style.transform = `translateY(${gap}px)`;
    this.refs.chL.style.transform = `translateX(${-gap}px)`;
    this.refs.chR.style.transform = `translateX(${gap}px)`;
  }

  showPause(settings) {
    this.root.innerHTML = `
      <div class="pause-overlay">
        <div class="broadcast-pill"><span>TIMEOUT</span></div>
        <h2 class="pause-title">PAUSED</h2>
        <div class="set-row">
          <span>MOUSE SENSITIVITY</span>
          <input id="p-sens" type="range" min="10" max="50" value="${Math.round(settings.sens * 10000)}" />
        </div>
        <div class="set-row">
          <span>MASTER VOLUME</span>
          <input id="p-vol" type="range" min="0" max="100" value="${Math.round(settings.volume * 100)}" />
        </div>
        <div class="pause-btns">
          <button class="show-btn" id="btn-resume"><span>RESUME</span><span>→</span></button>
          <button class="show-btn" style="background:#f8fafc" id="btn-restart"><span>NEW MATCH</span></button>
          <button class="show-btn" style="background:#ff2e4c;color:#fff" id="btn-menu"><span>MENU</span></button>
        </div>
      </div>
    `;
    this.root.querySelector('#p-sens').oninput = (e) => this.h.onSensChange(Number(e.target.value) / 10000);
    this.root.querySelector('#p-vol').oninput = (e) => this.h.onVolChange(Number(e.target.value) / 100);
    this.root.querySelector('#btn-resume').onclick = () => this.h.onResume();
    this.root.querySelector('#btn-restart').onclick = () => this.h.onRestartMatch();
    this.root.querySelector('#btn-menu').onclick = () => this.h.onMenu();
  }

  showVictory(winner, scores, stats) {
    const winName = winner === 'vogue' ? 'THE VOGUE (YOU) WIN!' : `${winner.toUpperCase()} WINS!`;
    this.root.innerHTML = `
      <div class="pause-overlay">
        <div class="podium-card">
          <div class="broadcast-pill"><span>● MATCH OVER</span></div>
          <h2 class="pause-title" style="font-size:44px;margin-top:10px;color:${winner === 'vogue' ? '#00e5ff' : '#ffd12b'}">${winName}</h2>
          <div class="podium-scores">
            <div class="podium-row"><span>THE VOGUE (YOU)</span><span>$${scores.vogue.toLocaleString()}</span></div>
            <div class="podium-row red"><span>POWERHOUSES</span><span>$${scores.powerhouses.toLocaleString()}</span></div>
          </div>
          <div style="font-family:var(--font-mono);font-size:12px;color:#cbd5e1;margin-bottom:18px">
            ELIMS: <strong>${stats.elims}</strong> • BLOCKS BROKEN: <strong>${stats.broken}</strong>
          </div>
          <div class="pause-btns">
            <button class="show-btn" id="v-again"><span>PLAY AGAIN</span><span>→</span></button>
            <button class="show-btn" style="background:#f8fafc" id="v-menu"><span>CLASS SELECT</span></button>
          </div>
        </div>
      </div>
    `;
    this.root.querySelector('#v-again').onclick = () => this.h.onRestartMatch();
    this.root.querySelector('#v-menu').onclick = () => this.h.onMenu();
  }
}
