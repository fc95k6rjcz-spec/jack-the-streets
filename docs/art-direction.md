# Jack the Streets art

These project assets were generated with the built-in image-generation tool, then encoded as WebP for the game. No external generation API was used. The portraits in `character-looks.webp` are for the picker only; `character-overhead.webp` supplies upright gameplay poses. Surrender is a separate explicit state.

## Final prompt specifications

- `assets/jack-streets-cover.webp`: vertical 3:4 1980s printed adventure comic cover; exact masthead “JACK THE STREETS”; dark-haired Jack in a red jacket beside a battered orange coupe; grey-haired, moustached Ray in his brick garage; Sydney Northern Beaches at dusk; rich brush inks, aged paper and halftone shadows; quiet dark space at the bottom for loading controls.
- `assets/jack-opening-comic.webp`: strict 3 by 2 atlas of six 4:3 panels in a consistent detailed 1980s ink-and-halftone style. Reading order: trophy dream in Jack's bedroom; coastal bus stop and blank race billboard; Ray's workshop and car lift; alley with parked coupe and distant police lights; starting grid and crowd; Ray in pit lane with headset and tyres. No baked captions or speech bubbles; game HTML supplies those.
- `assets/coastal-city-roofs.webp`: strict 3 by 3 equal-cell atlas, overhead Sydney coastal buildings, believable weathered materials and restrained graphic novel shading. Mechanics garage, tile-roof townhouse, apartments, teal corner shop, sawtooth warehouse, beachfront cafe, police station, sandstone municipal building, office. No labels or logos.
- `assets/character-overhead.webp`: transparent 4 by 6 animation atlas; true vertical camera above upright people; compact crowns and shoulders, small shoe tips, no front-facing full bodies and no prone figures. Four frames per row: idle and three walk strides. Rows: red jacket/dark hair; blue mechanic jacket/curly hair; olive hoodie/shaved head; purple jacket/blonde ponytail; white tee/brown hair; mustard jacket/black bob. No floors, labels or baked external shadows.

Phone-layout screenshots are browser emulations, not evidence of physical device performance or Safari compatibility.

## City-wide art pass

Generated with the same built-in image tool and encoded to WebP. Existing comic pages, character choices and the detailed warehouse interior remain intact.

- `assets/comic-cars.webp`: 20-car atlas in five columns/four rows, all noses right, directly overhead. Realistic 1980s ink, restrained halftones, weathered paint, natural glass/tyres, muted colours. Hot hatch, convertible, pickup, muscle coupe, luxury sedan, racing coupe, sports car, wagon, off-road SUV, supercar, boxy hatch, classic coupe, drift sedan, van, utility truck, rally hatch, performance coupe, compact coupe, touring sedan and exotic. No scenery, text or logos. A second image-tool edit removed every exterior background/shadow while preserving the grid and vehicles.
- `assets/comic-special-cars.webp`: two-by-two atlas, directly overhead with noses right: open dune buggy and roll cage; silver electric supercar; sapphire hypercar; black/burnt-red experimental endurance hypercar. Matching ink/material treatment and transparent silhouettes.
- `assets/comic-services.webp`: four-by-two transparent overhead atlas, noses right: Australian police sedan, police wagon, armoured police van, army personnel truck, separate tank hull, separate turret/barrel, helicopter without main rotor, speedboat. No ground, logos or exterior baked shadows. Turret and rotor motion remain code-driven.
- `assets/comic-people.webp`: four frames by three rows, upright overhead people with compact silhouettes. Street police in navy cap/uniform; tactical police with helmet/armour; grey-haired mechanic in blue. Idle/left-step/passing/right-step columns. No floor, full-body front view, labels or exterior shadows.
- `assets/comic-shops.webp`: three-by-three location atlas with textured coastal materials and restrained graphic-novel inks. Fuel station, diner, mechanic, convenience store, bank, gun shop, warehouse, spray booth, waterfront cafe. No text, people or cars. Runtime placement uses existing building parcels so artwork cannot become a building across a road.
- `assets/comic-trees.webp`: three-by-two transparent directly-overhead canopies: Norfolk pine, eucalyptus, jacaranda, palm, coastal shrub, snow-dusted pine. Natural greens, detailed leaves/branches, matching ink and restrained halftones. No floor, horizon, labels or exterior shadows.

## Northern Beaches road and sprint pass

Headland Cut adds a driveable curved connector through the previously
unbuilt bush parcel northwest of the city. The existing orthogonal
streets remain a longer alternate. It uses the same asphalt and warm
ivory centre paint as other curved roads. The wider streets use ochre
median paint; smaller streets use ivory dashes. Crosswalks and line paint
are bounded to actual pavement so they do not carry across the coast.

In the solo Northern Beaches city, open Jack's phone and choose **Sprint**.
Pick **Headland Cut** or **Town Grid**, then drive through the indicated
start line in the marked direction. Each route has two ordered
checkpoints and a finish, and separately remembers your fastest time.
There are no purchases, power-ups or cash changes.

The follow-up street pass distinguishes wider zebra crossings, low-traffic
give-way marks and muted terracotta coastal crossings. Stone and sandstone
curbs share joint spacing and drainage details. Painted wayfinding
marks name the routes at the Headland junctions; the board location is
checked against roofs, shops and trees, with a flat shoulder marking
used instead where the verge is too busy. These are visual changes only:
road widths, collisions, routes and existing artwork do not change.

## Full-size retail and city finish

All seven retail themes now use separate 1536 × 1024 room images rather than enlarged cells from a shared sheet. Pizza retains its dedicated room. New rooms load on demand and are cached per theme. Booths, display islands and checkout counters share normalized collision and foreground-occlusion geometry; the central and cross aisles remain walkable.

New source images were generated with the built-in image tool. Electronics, grocery and fashion use elevated cutaway layouts; books, home, sports and food were edited from the electronics room to preserve its geometry. They are encoded as WebP at 0.92 quality for delivery. `assets/interior-*-v2.webp` are the production assets; rejected eye-level variants are not shipped.

`assets/street-details-v3.webp` contains four transparent props: cone, streetlight, manhole cover and timber bench. Existing detailed bins, hydrants, traffic signals, cars, roofs and trees remain in use. Streetlight art is anchored at its pole base so the physical obstruction stays aligned.

Road finishes vary by road class but not by tile seed; patterns remain anchored in world coordinates. Dialogs share warm paper, ink and brass colors, with readable labels and keyboard focus. Vehicle selection outlines are restrained in single-player.

The canvas uses an adaptive 2.4-million-pixel outdoor budget and 4-million-pixel indoor budget, capped at 2× device resolution and adjusted for frame rate. Covered outdoor scenery is skipped when drawing an interior. Physical iPad/Safari performance still needs device testing.
