# PULSE-108 — Zero-Network Crash Triage & Trauma-Aware Dispatch

## Theme and problem
**Theme:** Emergency Care that Saves Crash Victims.
Rural highway crash victims lose critical Golden Hour time due to two compounding gaps: (1) patchy cellular data in rural stretches delaying incident alerts, and (2) "nearest-facility" routing that sends severe trauma victims to under-equipped rural clinics without CT or neuro-trauma capability, triggering secondary transfers.

## Solution overview
PULSE-108 is a software triage and dispatch prototype designed for highway riders/drivers and 108 emergency coordinators. It classifies impact events with false-positive checks, encodes critical crash telemetry into a compact SMS packet when mobile data drops, and ranks hospitals by trauma capability alongside travel time.

## How it works
1. **Crash & False-Positive Classifier (`src/lib/pulse108/crashClassifier.ts`):** Evaluates peak acceleration, speed drop, vertical vs. resultant G-force ratio, post-impact stillness, and acoustic spikes to separate crashes from speed breakers/potholes and stationary phone drops.
2. **Offline SMS Codec (`src/lib/pulse108/smsCodec.ts`):** Serializes coordinates, G-force, speed delta, stillness, severity, and battery level into a checksum-verified `P108|v1|...` SMS string for low-connectivity fallback.
3. **Trauma-Aware Hospital Router (`src/lib/pulse108/traumaRouter.ts`):** Scores candidate hospitals using travel time, CT availability, Level-1/2 neuro-trauma capability, ICU/trauma bed availability, and telemetry freshness.

## Setup and run
```bash
git clone [https://github.com/reachforsatya-byte/pulse-108.git](https://github.com/reachforsatya-byte/pulse-108.git)
cd pulse-108
npm install
npm run dev
