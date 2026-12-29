# Working on Perilune

Run from this directory. No dependency installation is needed.

- Read README.md and the three files in cobol/ first. The COBOL is the flight model. Do not implement a second copy of the controller or physics in the renderer.
- Edit src/*.mjs, cobol/* or site/index.html and site/style.css. Generate site/perilune.js with npm run build. Keep it in sync so opening site/index.html from disk works.
- Run npm run validate for build, Node tests and differential checks against GnuCOBOL. On Windows the native test runs in WSL. The GnuCOBOL caller is generated in build/.
- When changing flight.cpy keep the state vector, sensor permissions, CSV schema, charts and native harness in sync. Use npm run bench to inspect trial outcomes before changing expected counts.
- For UI changes exercise launch, seek, takeover, invalid code, the test range, trial replay and narrow screens. The optional browser check is described in README.md.
- Build a standalone file with node tools/portable.mjs. Keep the font licenses in redistributed builds.
