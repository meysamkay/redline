# Redline — Pacific Run

[**Play Redline in your browser**](https://meysamkay.github.io/redline/) · [Download the offline edition](https://github.com/meysamkay/redline/raw/main/Redline.html)

![Redline on Pacific Run](preview.png)

## Run locally

Open Redline.html directly in a WebGL 2 browser. Alternatively serve this directory with
`python -m http.server 8317 --bind 127.0.0.1` and open http://127.0.0.1:8317/.

Hold W or Up to launch. Steer with A/D or Left/Right. S or Down brakes.
Hold Shift for nitro, then release to recharge. Space applies the handbrake.
P or Escape pauses and R restarts. Touch controls include gas, brake, steering and nitro.
Best time is stored in the browser.

## Development

Blood 0.0.26, Clang and wasm-ld build the road, powertrain, lateral dynamics and
opponent pace in engine/main.blood. The browser runs this WebAssembly module with
JavaScript handling simulation steps, collisions, input, Web Audio, HUD and Three.js rendering.
Run `sh build.sh && python pack.py` to test and regenerate the standalone edition.
The separate index.html uses the local assets and engine.wasm over HTTP.
Three.js and Barlow Condensed licenses are in assets/.

## Garage and audio

Choose a vehicle and route before starting. Changing either selection during pause
resets the event. Each course has a separate personal best. The four car designs
are original, stylized interpretations with arcade handling and approximate proportions.

- Pacific Run — 3.2 km waterfront
- Alpine Pass — 2.7 km mountain road
- Neon Express — 4.4 km city expressway
- Mesa Ridge — 2.4 km canyon sprint

Press C or tap the camera icon to switch between chase and driver views.
Use the speaker icon for independent engine and music sliders. The 64-second
instrumental Cruise loops during play. The standalone file embeds its MP3 copy.

## Rendering and engine sound

The renderer uses a moving sun-shadow camera, a reduced-resolution planar reflection
pass, and a separate mirrored rear camera in the cockpit. Resolution adapts to frame
time during a race. Enable hardware acceleration for best results.

The engine synthesizes two banks of exhaust harmonics with a per-car pitch,
a gear-dependent rev range and throttle-dependent filtering. Its volume remains
independent of the soundtrack. The default engine slider is 22 out of 100.

The following CC0 photographic assets from Poly Haven are bundled locally.

- [Kloppenheim 06 Pure Sky](https://polyhaven.com/a/kloppenheim_06_puresky) for the sky and environmental lighting
- [Asphalt 02](https://polyhaven.com/a/asphalt_02) for road color, normals and roughness
- [Rock Face 03](https://polyhaven.com/a/rock_face_03) for the rock walls

The texture files are resized or recompressed JPEGs. See the
[Poly Haven license](https://polyhaven.com/license).

## Traffic and overtaking

Race on the right of the double yellow lines. The two left lanes carry oncoming
traffic, shown in amber on the map. A warning appears when an approaching vehicle
is in your path. A direct hit costs up to 70% of your speed. Glancing contact
costs less. Save nitro for passing or recovering after a collision.
