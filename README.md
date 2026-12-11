# Bentley Endless Drive

A browser-based 3D endless highway driving experience built with **React**, **Vite**, and **Three.js** (`@react-three/fiber` & `@react-three/drei`), featuring a rigged 3D *"Blue Train" Bentley* model with physics-inspired arcade controls, dynamic camera perspectives, and synthesized Web Audio sound effects.

---

## Features

- **3D Rigged Bentley Model**: Auto-normalized GLB asset with rotating wheel bones, steering front-wheel articulation, subtle chassis pitch/roll dynamics, and emissive headlight glow.
- **Endless Procedural Highway**: Seamlessly recycling 3-lane asphalt road segments with lane markings, concrete curbs, street lighting, roadside scenery, and randomized traffic obstacles.
- **Arcade Driving & Nitro Physics**: Momentum-based acceleration, responsive braking/reverse, velocity-scaled steering, and a **Nitro Boost** mode that widens the camera FOV and increases top speed.
- **Synthesized Web Audio Engine**: Real-time procedural engine hum (pitch-modulated by speed) and boost/impact audio cues with zero external audio dependencies.
- **Glassmorphic Telemetry HUD**: Live speedometer (`KM/H`), distance tracker, nitro gauge, integrity/shield indicators, camera toggle, and asset preloader.

---

## Controls

| Key | Action |
| :--- | :--- |
| **`W`** / **`↑`** | Accelerate |
| **`S`** / **`↓`** | Brake / Reverse |
| **`A`** / **`D`** or **`←`** / **`→`** | Steer Left / Right |
| **`Spacebar`** | Nitro Boost / Drift Assist |
| **`C`** | Switch Camera View (Chase / Hood) |

---

## Tech Stack

- **Frontend**: React, Vite
- **3D Rendering**: Three.js, `@react-three/fiber`, `@react-three/drei`
- **Icons & Styling**: Lucide React, Custom CSS
- **Deployment**: Vercel

---

## Project Structure

```text
├── public/
│   └── models/
│       └── vehicle_blue_train_bentley.glb
├── src/
│   ├── game/
│   │   ├── Car.jsx          # 3D Bentley loader, wheel bones & chassis physics
│   │   ├── Road.jsx         # Infinite scrolling highway & environment segments
│   │   ├── Obstacles.jsx    # Lane obstacle spawning & collision detection
│   │   ├── Experience.jsx   # Lighting, chase camera & main 3D scene loop
│   │   ├── audio.js         # Procedural Web Audio engine & SFX synthesizer
│   │   └── store.js         # Game state, speed, distance & input handling
│   ├── ui/
│   │   ├── HUD.jsx          # Speedometer, nitro bar & control overlay
│   │   └── Loader.jsx       # GLB asset loading progress screen
│   ├── App.jsx
│   └── main.jsx
├── vercel.json
└── vite.config.js
Getting Started
Clone the repository

Bash
git clone [https://github.com/Dhruv-hub26/bentley-endless-drive.git](https://github.com/Dhruv-hub26/bentley-endless-drive.git)
cd bentley-endless-drive
Install dependencies

Bash
npm install
Run the development server

Bash
npm run dev
Build for production

Bash
npm run build