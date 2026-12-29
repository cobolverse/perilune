# Perilune

Fly a lunar module with a COBOL autopilot. Change the source in the cockpit, compile it directly to WebAssembly, and fly the same approach a hundred ways.

[**Fly Perilune**](https://cobolverse.github.io/perilune/) · [Read the autopilot](cobol/guide.cob) · [Flight checks](https://github.com/cobolverse/perilune/actions/workflows/check.yml)

[![The Perilune flight deck showing the predicted approach to Tranquility Base](docs/flight-deck.png)](https://cobolverse.github.io/perilune/)

For offline use, open `site/index.html` in a browser after cloning the repository. For localhost use `npm start` and open http://127.0.0.1:4186.

## First flight

1. Begin descent at Tranquility Base. The dotted line is the forecast. The solid trail records the flight. Click the speed to fast-forward or slow down.
2. Scrub back to twenty seconds, select Manual and cut the throttle. Watch the impact point move. Switch back to Autopilot to try a recovery. Use W/S for thrust, A/D for tilt and space for pause.
3. In Guidance change 0.72 to 1.80. The predicted outcome becomes a hard landing. Save either the free-format COBOL or the executable Wasm. Edits are in memory until the page reloads. Compile & fly activates the draft and starts over.
4. Load the original guidance, then choose Shackleton on the flight deck. Test range always uses the current editor draft. Pick a failed cell and fly that exact case. Can you beat 68 soft landings without losing the other two missions?

## What is running

The [controller](cobol/guide.cob) and [dynamics](cobol/step.cob) share one [copybook](cobol/flight.cpy). Both are valid GnuCOBOL subprograms. The browser reads their bundled sources and a small [compiler](src/compiler.mjs) emits WebAssembly bytes directly in memory. There is no network dependency, JavaScript expression evaluation, or precomputed flight animation.

Each Wasm module exports mutable f64 globals under uppercase field names plus a zero-argument `run` function. Supply three imports in namespace `math`, named SIN, COS and ATAN. The simulator copies the sensor record into guidance and copies its two commands back. Dynamics owns all other state. The renderer uses the resulting records for instruments, exhaust, projected position and playback.

The compiler accepts the free-format, COMP-2 subset used here. It handles LOCAL-STORAGE, COPY FLIGHT, MOVE, COMPUTE, explicit IF / ELSE / END-IF, GOBACK, arithmetic, comparisons, ABS, MIN, MAX, SQRT, SIN, COS and ATAN. It lacks general file I/O, loops, decimal arithmetic and arbitrary copybooks. Use spaces around subtraction. Only THROTTLE, TILT-DEG and local variables can be assigned in guidance. Both commands must occur in the program. Unassigned branches retain the previous command. Nonfinite commands stop the flight.

## Model and limits

The controller requests a square-root descent profile and a cubic horizontal intercept, with lead time for braking and a velocity damping phase below 18 metres. The physics step is 50 ms. Lunar gravity is fixed at 1.62 m/s². Fuel flow uses a 3050 m/s effective exhaust velocity. Thrust responds with a first-order lag and attitude changes by at most 12 degrees/s. Acceleration is held constant during a step using its midpoint mass.

These fictional approaches use a two-dimensional point mass and flat ground. Terrain, pad and lander artwork are illustrative. Display scales change independently and the vehicle is enlarged. The first step reaching the surface determines contact. Success needs lateral error ≤15 m, vertical speed ≤2.5 m/s, lateral speed ≤1 m/s and tilt ≤8°. The run stops at 180 s. This is an educational simulation.

The test range samples paired variations on two axes. Horizontal position in the grid scales thrust by ±20%, propellant by ±18% and dry mass by ∓8%. Rows vary initial vertical speed by ±12 m/s and lateral speed by ∓5 m/s. These deterministic stress cases do not estimate real probabilities.

| Approach | Nominal | Soft landings in 100 trials |
|---|---|---:|
| Tranquility Base | Soft | 100 |
| Hadley Rille | Soft | 95 |
| Shackleton | Soft | 68 |

## Verification and distribution

Node 20+ builds the site with standard libraries. The optional native oracle requires GnuCOBOL and a C toolchain on Linux or inside the default WSL distribution.

| Command | Purpose |
|---|---|
| `npm run build` | Generate site/perilune.js |
| `npm test` | Check Wasm, state invariants, boundary conditions, rewind, mutations and the 300 trials |
| `npm run native` | Generate a COBOL driver, compile with cobc, compare eight fields at every frame of nine flights |
| `npm run validate` | Build and run both suites |
| `npm run bench` | Print sampled trajectories and dispersion results |
| `node tools/portable.mjs` | Build a single portable build/Perilune.html with embedded assets |
| `node test/browser.mjs` | Optional UI checks with Playwright and Chrome installed |

On the development system, GnuCOBOL 3.2.0 and WebAssembly agreed within 6.2 × 10⁻¹¹ over 6,610 steps. The test allows a 0.00001 absolute error per numeric sample for platform differences. The native check covers the included source, not every possible user edit.

Publish the contents of site/ as a static site. The optional Pages workflow is manually triggered after selecting GitHub Actions as the Pages source. No hosting is required to run locally.

The lander and lunar scene are original AI-generated illustrations. The instrument graphics, exhaust and trajectories are rendered in Canvas. The bundled Orbitron, IBM Plex Mono and Space Grotesk fonts include their licenses in site/.
