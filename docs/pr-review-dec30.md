# Solar System Emulator review inventory

Snapshot of 106 open proposals before consolidation. Base for new work is e7059b63596af30452da3edc0a28ef831bd46fdf. Numbers refer to this repository. Each row preserves the original head for recovery. A representative is a review candidate, not an instruction to merge. Alternative implementations may contain different trade-offs and incidental dependency changes.

## Review groups

- Bounds and culling · #479 represents #514, #482, #478, #476, #474, #470, #467
- Mars data service · #492 represents #475
- Selection context · #542 represents #539, #535, #533, #530, #529, #528, #525, #523, #518, #516, #509, #508, #505, #504, #502, #501, #498, #497, #495, #493, #491, #490
- Selection and camera contexts · #544 represents #541, #485
- Browser policy with smoke checks · #546 represents #545, #540, #534, #527, #512, #496
- Moon disclosure accessibility · #555 represents #548, #547, #543, #538, #532, #526, #522, #517, #511, #507, #503, #499, #494, #489, #483, #481, #480, #477, #473, #472
- Request limiting · #556 represents #552, #549, #524, #521, #515
- Decorative skeletons · #571 represents #568, #565
- Orbital calculation allocations · #572 represents #569, #567, #561
- Mars gallery integration · #574 represents #531

## Retained work and alternatives

| PR | Proposed review route | Original head | Title |
|---|---|---|---|
| #579 | Keep for review | `9f6a68658c2b74cca7d11daab6d325a16193e81c` | chore(deps): bump the production-minor-patch group across 1 directory with 7 updates |
| #575 | Keep for review | `bdd4284f914032eb121139e1da8c4f9edc80f029` | chore(deps-dev): bump the development-minor-patch group across 1 directory with 5 updates |
| #574 | Keep for review | `14b62dd6a6da9db17d56b0466713130a3c4da7ac` | feat: integrate Mars rover photos for interactive exploration |
| #573 | Keep for review | `85976f1c7326d1e84d71b3bb009ff92da1ad403b` | 🛡️ Sentinel: [MEDIUM] Add Content-Security-Policy Header |
| #572 | Keep for review | `5b76f44f899850a60eaf8ad7954ab980a5f6b292` | ⚡ Bolt: Prevent GC pressure in useFrame loops via in-place updates |
| #571 | Keep for review | `f1dcdd203b7b30abf1ee74372f1fac2459c29449` | 🎨 Palette: [Add aria-hidden to loading skeletons] |
| #570 | Keep for review | `4fcd80b351b799513cb03e0808fb4d1be1d6d2e1` | ⚡ Bolt: Optimizing getOrbitalSnapshot |
| #569 | See #572 | `85efb1286af892feedb218f5cfd8f1b3ab4e01ea` | ⚡ Bolt: [performance improvement] Reduce GC pressure in elementsAt |
| #568 | See #571 | `c55f3a1229a4d7c4227add40039c3c653104fa8b` | 🎨 Palette: Add aria-hidden to decorative skeletons |
| #567 | See #572 | `a2036b143ea2ca411eafa66553e1758d89959fe1` | ⚡ Bolt: [GC performance improvement] |
| #566 | Keep for review | `6d0ac4110a7cef6628b20719f2f8651fdeb55228` | ⚡ Bolt: [Reduce GC pressure in planet position tracking] |
| #565 | See #571 | `690c4363da8d75f5e16c8635fd31958269d39896` | 🎨 Palette: Add aria-hidden to decorative loading skeletons |
| #564 | Keep for review | `3c298e4f1ba862c5d1f2276d270b4fce7774345d` | 🎨 Palette: [UX improvement] Loading skeletons accessibility and performance types |
| #563 | Keep for review | `a6c6702ed16fa2b1a2fff95d3fd1262500b81f60` | ⚡ Bolt: [Performance Improvement] Reduce GC pressure in orbital calculations |
| #561 | See #572 | `bd042d3679c0a32c503c442e72296c423871c873` | ⚡ Bolt: [Reduce GC pressure in render loop] |
| #560 | Keep for review | `d51922e43685689ad0793316c7e08bebee16f040` | Fix context initialization check in SelectedPlanetContext |
| #559 | Keep for review | `6c140c418466fe1c187571193def0761457ad4a4` | chore: Product improvements and codebase optimizations |
| #558 | Keep for review | `41aafa56bdee6e826a1ecfcb15b15856b342cba8` | ⚡ Bolt: [performance improvement] |
| #557 | Keep for review | `5dc9183767731bf1786d026d3355f58e82b85818` | ⚡ Bolt: [performance improvement] |
| #556 | Keep for review | `2f4630b31e4f192a2112391419bc496814f23e9e` | 🛡️ Sentinel: [HIGH] Fix IP Spoofing in Rate Limiter |
| #555 | Keep for review | `db88c0a06e67625783d28c9e8b6a735b3d85636d` | 🎨 Palette: Add ARIA controls to moon disclosure pattern |
| #554 | Keep for review | `4a9203486b415fa32ad5bf47fa6bf66c08c64594` | ⚡ Bolt: Performance Optimizer improvements |
| #552 | See #556 | `1f9a21fa2a9f2456fae5058ed5eb6da80954632a` | 🛡️ Sentinel: [HIGH] Fix IP Spoofing in Rate Limiter |
| #551 | Keep for review | `d33fb3cbc4e0182b3926ef322bad00221307110a` | 🎨 Palette: [UX improvement] Fix selected planet refactoring issue and improve a11y |
| #550 | Keep for review | `331c4242f336334e3cd091ae70e38bd712162aaa` | fix: resolve React Context warnings and optimize navigator accesses |
| #549 | See #556 | `d293e738063070a1a6aa74e1b3ccb0385ec071f5` | 🛡️ Sentinel: [HIGH] Fix rate limiting IP spoofing vulnerability |
| #548 | See #555 | `5364b1ecdd0c6169f3911a465a4d6deab76435fe` | 🎨 Palette: [UX improvement] - Accessible Disclosure |
| #547 | See #555 | `db28ee996e050aac4367118b6728bc780c2ff976` | 🎨 Palette: Improve UI Accessibility for Expandable Lists |
| #546 | Keep for review | `4533aa386cb6bb7779caed032749e440f2d4cac1` | 🛡️ Sentinel: [security improvement] |
| #545 | See #546 | `14d20c456db30f39492b85b79e8352994049706c` | 🛡️ Sentinel: [security improvement] |
| #544 | Keep for review | `319d7bd4502a318586be8a4ba5d890f60aa6f861` | ⚡ Bolt: [performance improvement] Separate State and Actions in Contexts |
| #543 | See #555 | `20ee490f7b7cfa813d1e49d1a9278c1dbdf8f4d5` | 🎨 Palette: Add accessible disclosure pattern for satellite systems |
| #542 | Keep for review | `c62c12771b3cd905fce3dca4a18f325f5bc5cbda` | ⚡ Bolt: Optimize SelectedPlanetContext to prevent R3F re-renders |
| #541 | See #544 | `5eec3bb448613c7d8a508f9141140827e2b925f5` | ⚡ Bolt: split heavy react contexts for 3d performance |
| #540 | See #546 | `b2807d2217e505dd676c682334b8fe82dabceb71` | 🛡️ Sentinel: [security improvement] Add Content-Security-Policy header |
| #539 | See #542 | `0fa407c95d0d9c3aca728b1277e750a683dd225c` | ⚡ Bolt: Split SelectedPlanetContext for Performance |
| #538 | See #555 | `860134a05c7c7ece587b93d066454977858c75f0` | 🎨 Palette: Add explicit aria-controls to moons disclosure pattern |
| #537 | Keep for review | `e05aa05f6df472884ccb6e1ab969045d36547902` | ⚡ Bolt: Optimize SelectedPlanetContext |
| #536 | Keep for review | `243f488420069b67b01a433821a7edc0798338c8` | ⚡ Bolt: Optimize Context Renders |
| #535 | See #542 | `9fe8b67958e5eb3f3ceb7f0151ae3f5a1bf5e3a2` | ⚡ Bolt: Split React Context to Reduce GPU/CPU Cycles |
| #534 | See #546 | `f0d9f314db39c5471d450906e47b0dff80560d21` | 🛡️ Sentinel: [security improvement] Add Content Security Policy |
| #533 | See #542 | `7631c253a99dabaeb74ccf7c81af86cb7b8cba05` | ⚡ Bolt: Context Re-render Optimization |
| #532 | See #555 | `09e35410cf12643c68064817c08f0e843f95acd6` | 🎨 Palette: [UX improvement] |
| #531 | See #574 | `1bf962f502fd35820316ade6d3fd95655fac7d2d` | feat: Add Mars rover photo integration |
| #530 | See #542 | `8f082ca0bab4d4894c86ab981b2642240d274f65` | ⚡ Bolt: Optimize SelectedPlanetContext to prevent unnecessary R3F re-renders |
| #529 | See #542 | `b8c94abeea3bdddc978fdb4e611ea2fe6b686c59` | ⚡ Bolt: Split SelectedPlanetContext to avoid unnecessary re-renders |
| #528 | See #542 | `98b5aa6371a268fee799df423d5205c7204e8714` | ⚡ Bolt: [performance improvement] Split SelectedPlanetContext for R3F performance |
| #527 | See #546 | `b2a4f615915cf60d2ed8d7b70a3689c231ba03e3` | 🛡️ Sentinel: [HIGH] Add Content Security Policy |
| #526 | See #555 | `479342e014c5f68037d65b67ed27d215a74c9568` | 🎨 Palette: Improve accessibility of moons disclosure widget |
| #525 | See #542 | `02437cd284ba7e08841d1c03ad10c54ac0818b2d` | ⚡ Bolt: Split SelectedPlanet context to prevent 3D re-renders |
| #524 | See #556 | `788ea3623e26cae9b6ae18f4229dafcb77f92f16` | 🛡️ Sentinel: [HIGH] Fix rate limit bypass via IP spoofing |
| #523 | See #542 | `6c1aa6e9bfb92602b380b734170bfdb6adb88015` | ⚡ Bolt: Split SelectedPlanetContext for performance |
| #522 | See #555 | `ef9e85147c917d40f4f6284b683357bbe6ffd80a` | 🎨 Palette: Improve accessibility for notable moons list |
| #521 | See #556 | `041a8d3d704a0e0df3bba1cd584261da74ae7dbb` | 🛡️ Sentinel: [CRITICAL/HIGH] Fix rate limit bypass via IP spoofing |
| #520 | Keep for review | `e4e240c954406d39ed8c79c0ad0649bbdbe0c300` | ⚡ Bolt: Improve performance by splitting SelectedPlanetContext |
| #518 | See #542 | `e76139a6e3234f886d1b1259b6477f17308953b4` | ⚡ Bolt: Split SelectedPlanetContext to optimize React re-renders |
| #517 | See #555 | `2b8650b86190937282bb9c5d3c9fa1fcbe82f1cf` | 🎨 Palette: [UX improvement] |
| #516 | See #542 | `f30827189cfa56be4bd6e0d45f5e8b2a9ca013c2` | ⚡ Bolt: Split SelectedPlanetContext to prevent unnecessary re-renders |
| #515 | See #556 | `ccf16a4d1b6134b931f94c96f05e9b0db30dea23` | 🛡️ Sentinel: [HIGH] Fix rate limit bypass via IP spoofing |
| #514 | See #479 | `a418c22655e4b869c058bb33c226eeaa6759fa2d` | ⚡ Bolt: Prevent Premature Culling on InstancedMesh and Points |
| #513 | Keep for review | `f2503963fcec274c8ea761c73e7d663b3e2b259f` | 🛡️ Sentinel: [HIGH] Fix rate limit bypass via IP spoofing |
| #512 | See #546 | `2c8a9a7685c30df4d6a46e0e4ac590f2e558cabb` | 🛡️ Sentinel: [security improvement] Add Content-Security-Policy header |
| #511 | See #555 | `830d5a12ab3619c509f9d252766f3a32b8b8dcfb` | 🎨 Palette: Add explicit programmatic associations to disclosure pattern |
| #510 | Keep for review | `dd671f337e92be25aeb51902ddbe633f58b251e6` | ⚡ Bolt: Optimize SelectedPlanetContext |
| #509 | See #542 | `7c04bb63a97762469d5f658a2e51ded3a8c7efcc` | ⚡ Bolt: Split SelectedPlanetContext to prevent unnecessary re-renders |
| #508 | See #542 | `2f25461745c79f777be842946ae848a57ba3203d` | ⚡ Bolt: [performance improvement] Split SelectedPlanetContext to prevent unnecessary re-renders |
| #507 | See #555 | `7b8c6f8fbb72d729eaae76c0807a367415372ddc` | 🎨 Palette: [UX improvement] |
| #506 | Keep for review | `4fb28e3bfc8738c3b6f752f9b2efec3baae2faef` | ⚡ Bolt: Optimize frustum culling and R3F context |
| #505 | See #542 | `491f321ac0b1f268546a0d457a184a7e7c4a0612` | ⚡ Bolt: Performance improvement for 3D component renders |
| #504 | See #542 | `5532a4de65a4a5e5c7572ba88b381c7bc0b8ff05` | ⚡ Bolt: [performance improvement] Split SelectedPlanetContext |
| #503 | See #555 | `c3d3c820f6e9d7d520a82770040af1ba2fa57cfb` | 🎨 Palette: Add explicit programmatic associations for disclosure pattern |
| #502 | See #542 | `4c58420e7ba0acddb628b930ab1462bc6f8f5e78` | ⚡ Bolt: [performance improvement] |
| #501 | See #542 | `b97f367003ac2d66b8fbc138493203adbabb2c2e` | ⚡ Bolt: Split SelectedPlanetContext for performance |
| #500 | Keep for review | `034316d80ae2689dd439089f0609b1791f662466` | ⚡ Bolt: [performance improvement] Split SelectedPlanetContext |
| #499 | See #555 | `5575481bf005b2dfeb10e725a4f495f57a399651` | 🎨 Palette: Add aria-controls to disclosure pattern |
| #498 | See #542 | `6ae757b1137d16d0d4e17a20b6fc39040fff2d1e` | ⚡ Bolt: [performance improvement] Optimize SelectedPlanetContext |
| #497 | See #542 | `41b60de93f31322f73c01e484c3554c6628bb6ca` | ⚡ Bolt: [performance improvement] Split SelectedPlanetContext to avoid re-renders |
| #496 | See #546 | `7147f17087a2f5457d3f9e43029d6ac68c7dcd50` | 🛡️ Sentinel: [security improvement] |
| #495 | See #542 | `211ce5fc8385567f199d60a0a40ffc7b38f1f197` | ⚡ Bolt: Split SelectedPlanetContext for better performance |
| #494 | See #555 | `6e9d41309b06f0b6c6d4fe3fbc846e1edb9a9760` | 🎨 Palette: Add accessible disclosure pattern for moons list |
| #493 | See #542 | `edd85873825f8e24dc628fa09313c517a452b767` | ⚡ Bolt: [performance improvement] |
| #492 | Keep for review | `a6b012377881eba241abfc4030e278d22328d622` | ✨ Feature: Implement Mars Rover Photo Easter Egg |
| #491 | See #542 | `dd3bc96cad8b3c0b6cae0a3083b4c71e0c487202` | ⚡ Bolt: Performance optimization by splitting SelectedPlanetContext |
| #490 | See #542 | `287cbdc6bf6004fe5132c1316dd2dfcb01f3e1f3` | ⚡ Bolt: [performance improvement] |
| #489 | See #555 | `c078543de1444342e306f9c48bd9c0de20191dc4` | 🎨 Palette: Add aria-controls to disclosure toggle |
| #488 | Keep for review | `58503f3f948c7045a341589f3b601d8ee419c2b9` | ⚡ Bolt: [performance improvement] |
| #485 | See #544 | `d5f48483476173edaf47b4cf3548de3f9d30d3a9` | ⚡ Bolt: Context split performance improvement |
| #484 | Keep for review | `7b4489c10bf69782dff8e0ba8509bd61ca6da8e2` | ⚡ Bolt: Prevent Unnecessary Sun Re-renders |
| #483 | See #555 | `b456955a12386c7ac7379add3e3d309223982aff` | 🎨 Palette: Add explicit programmatic association to disclosure pattern |
| #482 | See #479 | `fb2ea64608f0107e9f9b2a106efcda538f2e7901` | ⚡ Bolt: [performance improvement] |
| #481 | See #555 | `e8e1b3aa01870a23e3af46ccdd39a47d5a7e1d3c` | 🎨 Palette: Improve screen reader accessibility for moons disclosure |
| #480 | See #555 | `7f6826c3c1a6fe9b540515a0ba44821d6c6188d2` | 🎨 Palette: [UX improvement] Add aria-controls to disclosure button |
| #479 | Keep for review | `1c2465fc41274b92f4292c375411a3f00b2460be` | ⚡ Bolt: [performance improvement] Fix frustum culling zero-radius bounding sphere bug |
| #478 | See #479 | `add2aa168aa2293f09d71eee829d193bf98b096e` | ⚡ Bolt: [performance improvement] |
| #477 | See #555 | `7f1df1bc1b09a8825ae5a85265c3dc5b47a01425` | 🎨 Palette: [UX improvement] Add explicit programmatic associations to disclosure pattern |
| #476 | See #479 | `1bc6cf7ad85381846e71c7d3dd515f50021b73c7` | ⚡ Bolt: [performance improvement] |
| #475 | See #492 | `d10e12452e595aa761549d82f65cdbb95e45e50c` | ✨ Feature: Enable Mars Rover Photo API Integration |
| #474 | See #479 | `5635e57bceeb2c11cab5e26ee5d18e2849b4dd17` | ⚡ Bolt: [performance improvement] |
| #473 | See #555 | `c1606be300fad30613ab09fa21a1c9dad817c170` | 🎨 Palette: Improve accessibility for planet moon disclosure |
| #472 | See #555 | `cc3e98c0c5d3bf08e7706374262d300753effa9c` | 🎨 Palette: [UX improvement] Add aria-controls to moons list disclosure |
| #471 | Keep for review | `99c675d3042bebad5c21e0565975fafbf612c8f0` | 🛡️ Sentinel: [CRITICAL] Fix API Key Leak in Fetch Errors |
| #470 | See #479 | `c88efa7986cc49fcac876179c8f0a94a6f55d018` | ⚡ Bolt: [performance improvement] fix frustum culling for instanced meshes |
| #469 | Keep for review | `bed8b66225daf5bf9af9281d80e1e22f2d42baa0` | 🎨 Palette: [Improve keyboard focus visibility] |
| #468 | Keep for review | `536da160c44beda3d73abca131e3c914351c700b` | 🎨 Palette: Fix redundant screen reader announcements on responsive icon buttons |
| #467 | See #479 | `692ad71960cb678e7ed962ac4c2534009741825e` | ⚡ Bolt: Replace O(N) computeBoundingSphere with O(1) fixed spheres |
| #466 | Keep for review | `55c8d8e9690cd3ba65d70b9d2bd33e708bd848cf` | feat: Implement Mars Rover photo easter egg |

#490 and #495 have identical application changes and different journal entries. Both overlap #542. Inspect the current code before reusing historical patches. CosmicDust.js is absent on the current base and the set of selection consumers has changed.
