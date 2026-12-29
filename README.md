# APEX SHOWDOWN 💥💰

A playable **3D destructible Quick Cashout arena FPS** built with **Three.js + Vite**, inspired by Embark Studios' **THE FINALS**.  
Jump into a bright **160m × 160m Monaco Mega Plaza** virtual game-show stadium, fight a fair **2-Team 3v3 showdown (`THE VOGUE` vs `POWERHOUSES`) with strict 1v1 duels**, blow holes straight through walls and floors, launch off **MEGA Jump Pads**, ride rooftop ziplines, trigger **golden coin-burst eliminations**, and race to **\$20,000**!

![APEX SHOWDOWN — 3v3 1v1 Duel in Monaco Mega Plaza](./docs/screenshots/apex-showdown-3v3.png)

---

## 📸 Screenshots

| **3v3 Match & Fair 1v1 Duel** | **Quick Cashout Vault & Beacon Beams** |
| :---: | :---: |
| ![3v3 1v1 Duel](./docs/screenshots/apex-showdown-3v3.png) | ![Quick Cashout](./docs/screenshots/apex-showdown-gameplay.png) |

| **Destructible Walls & Falling Rubble** | **Mega Launch Pad & Live Firefight** |
| :---: | :---: |
| ![Destruction](./docs/screenshots/apex-showdown-destruction.png) | ![Combat](./docs/screenshots/apex-showdown-combat.png) |

---

## ✨ Complete Feature Set

- **160m × 160m Monaco Mega Plaza:** Sunlit cobblestone square, central fountain, 4 accessible 2-story European buildings with staircases, **4 tall outer skyscraper towers**, **elevated skybridges**, **2 Suspended Platforms**, and giant floating sponsor holo-boards (`APEX`, `VOLTAIC`, `KINETIX`, `SOLAREX`).
- **Real Destructible Walls, Floors & Falling Debris:** Breakable limestone walls, parapets, 2nd-floor wood slabs, and street planters (with hedges shattering together!). Blocks show crack/fracture wear states, instantly disable collision on shatter, and spawn **180 pooled tumbling rubble chunks** + billowing concrete dust clouds. Instant rebuild with **`F9`**.
- **2-Team 3v3 with Fair 1v1 Duels:**
  - **`THE VOGUE` (Cyan):** You + 2 friendly AI teammates (`Light` & `Heavy`)
  - **`POWERHOUSES` (Red):** 3 rival AI contestants (`Light 175 HP`, `Medium 250 HP`, `Heavy 325 HP`)
  - Only **one** rival AI actively chases & shoots at you at a time so every firefight feels tactical and fair!
- **3 Playable Contestant Classes** (pick on Main Menu or switch anytime with **`1` / `2` / `3`**):

| Class | HP | Weapon | Mag | Specialization (`Q`) | Role |
| --- | :---: | --- | :---: | --- | --- |
| **`LIGHT`** | `175` | `M11-S SMG` | `38` | `DASH` | Fast flanker & high-mobility scout |
| **`MEDIUM`** | `250` | `AKM-X RIFLE` | `30` | `HEAL PULSE (+75 HP)` | Balanced anchor & rifle fighter |
| **`HEAVY`** | `325` | `M60-H LMG` | `55` | `RPG BREACH` | Armored tank & wall-demolition expert |

- **Sandbox Gadgets & Verticality:**
  - **11 MEGA Jump Pads** (`power = 23–30`) + deployable **`[B]` Jump Pad** (`power = 28`).
  - **4 long golden Ziplines** linking balconies & outer towers to Suspended Platforms.
  - **Interactive Arena Canisters:** **Red** (explosive wall-breach), **Green** (7s toxic gas cloud), **Orange** (6s fire hazard) — shoot directly or pick up & throw with **`[E]`**.
- **Full Quick Cashout Mode:**
  - Unlock the glowing **Vault** (cyan beacon beam) with **`[E]`**.
  - Carry or throw the golden **Cashbox** to **Station A** (Suspended Platform) or **Station B** (East Courtyard).
  - Defend the **32-second Cashout countdown** (or **STEAL** enemy Cashouts with **`[E]`**!).
  - First team to **\$20,000** wins with a **Match Victory Podium** (scores, eliminations, blocks broken, Play Again & Class Select).
- **Procedural Web Audio:** Punchy gunshots, impacts, concrete shatters, explosions, hitmarkers, headshot pings, golden coin chimes, Dash swoosh, Jump Pad boing, gas hiss, Vault/Steal sirens, stadium crowd roar & victory fanfare — zero external audio files!
- **Pause & Live Settings (`Esc`):** Adjust **Mouse Sensitivity** and **Master Volume** live during any match.

---

## 📥 Download, Install & Setup Guide

### Prerequisites
- Install **Node.js 18 or newer** (LTS recommended) from [nodejs.org](https://nodejs.org/).
- A modern browser with WebGL support (Chrome, Edge, Firefox, Brave).

Verify Node.js is installed by opening Terminal / PowerShell and running:
```bash
node -v
npm -v
```

### Option A — Download ZIP (Easiest, No Git Required)
1. Click the green **`<> Code`** button at the top of this GitHub page → click **`Download ZIP`**.
2. Extract (`Unzip`) the downloaded folder anywhere on your PC.
3. Open **PowerShell / Command Prompt / Terminal** inside the extracted `apex-showdown-main` folder.
4. Install dependencies:
   ```bash
   npm install
   ```
5. Start the game:
   ```bash
   npm run dev
   ```
6. Open **`http://127.0.0.1:5174`** in your browser and click **`PLAY MATCH →`**!

### Option B — Clone with Git
```bash
git clone https://github.com/FreevirdOnlineTester/apex-showdown.git
cd apex-showdown
npm install
npm run dev
```
Then open **`http://127.0.0.1:5174`** in your browser.

### Production Build & Local Preview
```bash
npm run build
npm run preview
```
The compiled static site is output into `dist/`.

---

## 🕹️ How to Play (Quick Cashout Match)

1. Choose your build on the Main Menu (**`LIGHT`**, **`MEDIUM`**, or **`HEAVY`**) and click **`PLAY MATCH →`**.
2. Follow the **cyan beacon beam** (`VAULT • Xm` tracker at top-center) and press **`[E]`** to unlock the Vault and grab the golden **Cashbox**.
3. Run, **Slide (`C`)**, ride **Ziplines (`E`)**, or bounce off **MEGA Jump Pads** to carry/throw the Cashbox into **Station A** (Suspended Platform) or **Station B** (East Courtyard).
4. Defend for **32 seconds** using Breach Charges (`G`/`RMB`), Canisters (`E` or shoot), and your class specialization (`Q`) while fighting **1v1 duels** against `POWERHOUSES`.
5. Each completed Cashout awards **\$10,000**; each elimination drops spinning golden coins worth **\$500**. First team to **\$20,000** wins!

---

## 🎮 Controls

| Action | Key |
| --- | --- |
| Move | `W` `A` `S` `D` or Arrow Keys |
| Sprint | `Shift` |
| Tactical Slide / Crouch | `C` or `Ctrl` |
| Jump | `Space` |
| Fire Weapon | `Left Click` (`LMB`) |
| Throw Breach Charge | `G` or `Right Click` (`RMB`) |
| Reload | `R` |
| Class Specialization (`DASH` / `HEAL` / `RPG`) | `Q` |
| Switch Class (`Light` / `Medium` / `Heavy`) | `1` / `2` / `3` |
| Vault / Cashbox / Canister / Zipline / Steal | `E` |
| Deploy Jump Pad | `B` |
| Rebuild Entire Arena | `F9` |
| Pause / Sensitivity & Volume Settings | `Esc` |

---

## 🌐 Free Online Deployment (Share a Live Link)

This project is already configured with `base: './'` in `vite.config.js`:
- **Vercel / Netlify:** Import `FreevirdOnlineTester/apex-showdown`, Build Command `npm run build`, Output Directory `dist` → instant public playable URL!

---

## 🛠️ Troubleshooting

- **`npm` is not recognized:** Install Node.js LTS from [nodejs.org](https://nodejs.org/) and reopen your terminal.
- **Port `5174` already in use:** Run `npm run dev -- --port 5180` and open the URL printed in the terminal.
- **Black screen or lag:** Enable hardware acceleration in your browser settings and close heavy background tabs.
- **Mouse not rotating:** Click inside the game canvas after clicking `PLAY MATCH` so Pointer Lock engages; press `Esc` anytime to pause and unlock.

---

## 🏗️ Project Structure

```text
apex-showdown/
├── docs/screenshots/      # Verified gameplay screenshots for README
├── .gitignore             # Excludes node_modules/, dist/, logs
├── index.html             # App entry point & Google Fonts
├── package.json           # Dependencies & npm scripts
├── vite.config.js         # Vite config (port 5174, relative base path)
└── src/
    ├── main.js            # Renderer, lighting, game loop & match orchestration
    ├── arena.js           # 160m Monaco Mega Plaza, towers, skybridges & platforms
    ├── destruction.js     # Breakable block grid, explosions & physics rubble FX
    ├── cashout.js         # Vault, Cashbox carry/throw, Station A/B, steals & win logic
    ├── targets.js         # 2-Team 3v3 AI squads, strict 1v1 duel logic & coin bursts
    ├── gadgets.js         # MEGA Jump Pads, Red/Green/Orange canisters & Ziplines
    ├── classes.js         # Light / Medium / Heavy build definitions
    ├── player.js          # FPS movement, sprint, slide, jump, damage & auto-regen
    ├── weapons.js         # First-person gun viewmodels, recoil, muzzle flash & reload
    ├── audio.js           # Procedural Web Audio + crowd roar & announcer SFX
    ├── textures.js        # Procedural cobblestone, limestone, sponsor banners & sky
    ├── ui.js              # Game-show HUD, class picker, pause settings & podium screen
    └── styles.css         # Skewed broadcast styling
```
