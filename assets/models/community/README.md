# Free community models

These models were made by Meshy users and shared on Meshy's community page. Each model's page showed the CC0 1.0 licence on 25 December 2026, and [Meshy's help centre](https://help.meshy.ai/en/articles/10137554-what-is-the-ownership-of-the-generated-models) says the same of community models. CC0 needs no credit, but the makers are listed here anyway.

The game loads smaller copies of some of these, made by `tools/build-cast.mjs`. To use another one, add it to `CAST`, `SETS` or `ATLASES` there, then list the new file in `src/scene/models.js` and `sw.js`.

- Each model stands on y = 0, is centred and faces +Z. Its longest side is about 1.9, so scale it to fit.
- No model has a skeleton or animation. What a figure holds is part of the figure.
- `catalogue.json` holds the same list for code to read. `tools/prepare-community-models.mjs` makes the files from the originals.

![Characters and animals](preview-figures.jpg)
![Buildings, props, machines and gear](preview-places.jpg)

The pictures leave out the ruins, trees and other pieces added for the fuller battlefields. `assets/models/relics.glb` holds the game's copies of those.

## Characters

| File | Original | Made by | Triangles | Size | Notes |
| --- | --- | --- | --- | --- | --- |
| `beast-apron.glb` | [Cairnkeeper](https://www.meshy.ai/posts/cairnkeeper-01a2a425-60a9-734d-b7cb-df849e3a9cb3) | hans.stringuer | 20,000 | 827 KB | A rhino, not a farm animal. |
| `blacksmith.glb` | [Medieval Blacksmith With Leather Apron](https://www.meshy.ai/posts/medieval-blacksmith-with-leather-apron-01a1ed68-a651-70d3-90b2-0f92d2dc1f33) | cobaltcanyon | 19,998 | 590 KB |  |
| `boar-armoured.glb` | [Armored Boar Warrior Figure](https://www.meshy.ai/posts/armored-boar-warrior-figure-01a1f9d6-3af7-72fc-b795-f8ebfa15aa4b) | Ava Blythe | 20,708 | 739 KB |  |
| `boar-steam.glb` | [Armored Steamboar Jr.](https://www.meshy.ai/posts/armored-steamboar-jr-01a21fea-6472-7403-9b8d-7fef7eeff2c8) | drifting_marten581 | 19,770 | 825 KB |  |
| `cow-highland.glb` | [Formidable Humanoid Highland Cow Warrior](https://www.meshy.ai/posts/formidable-humanoid-highland-cow-warrior-01a26d78-4f58-73d2-9028-b11cfedaf7d8) | mintcinder | 20,000 | 741 KB | The sword is part of the figure. |
| `director-velvet.glb` | [Victorian Velvet Enchantment](https://www.meshy.ai/posts/victorian-velvet-enchantment-01a2335f-df58-7755-821e-445cffecc5f6) | UmberBadger | 20,000 | 557 KB | Face is a little more stylised than the other people. |
| `farmer-staff.glb` | [Farmer](https://www.meshy.ai/posts/farmer-01a1f923-4de3-74f4-bab6-5b85cf5f7464) | SteppingPanther | 20,000 | 629 KB | Leans on a shovel, not a staff. |
| `farmhand-pitchfork.glb` | [Medieval Farmhand With Pitchfork](https://www.meshy.ai/posts/medieval-farmhand-with-pitchfork-01a23572-645a-72e2-9390-9e102705116c) | emberdune876 | 20,000 | 588 KB | The pitchfork is part of the figure. |
| `farmhand-woman.glb` | [Medieval peasant daughter](https://www.meshy.ai/posts/medieval-peasant-daughter-01a0a9ff-b2bd-7041-9ea2-5096903dba09) | olivier | 19,998 | 630 KB |  |
| `foreman-vest.glb` | [Elderly Explorer In Brown Vest](https://www.meshy.ai/posts/elderly-explorer-in-brown-vest-01a20bea-eb71-72fb-b4b3-2c575cab75ab) | CoralMinnow770 | 19,998 | 598 KB |  |
| `fowler-longcoat.glb` | [Weathered Lawman with Rifle](https://www.meshy.ai/posts/weathered-lawman-with-rifle-01a1eeae-212f-72c9-ac56-b1d4712e897d) | Fableforge 50 | 20,000 | 491 KB | The rifle is part of the figure. |
| `fowler-trapper.glb` | [trapper](https://www.meshy.ai/posts/trapper-01a2614e-0063-71c0-a6a0-ca346732d8b1) | marcuzzo.m | 19,998 | 961 KB | The rifle is part of the figure. |
| `goat-brawler.glb` | [Stylized Ramhorn Beast](https://www.meshy.ai/posts/stylized-ramhorn-beast-01a249c2-2e75-7508-bb8b-24e8a4931984) | tidalglade282 | 20,000 | 802 KB |  |
| `goose-scarf.glb` | [Plaid-Scarf Gentleman Goose](https://www.meshy.ai/posts/plaid-scarf-gentleman-goose-01a22f77-0fdd-7329-b65f-7e0023213a98) | Caleb Sterling | 20,000 | 589 KB | Stands on a round stone base. |
| `otter-cloaked.glb` | [Cloaked Assassin Otter](https://www.meshy.ai/posts/cloaked-assassin-otter-01a25a34-b9d8-72f2-8923-e28ce048488d) | HoloCactus47 | 19,978 | 833 KB |  |
| `otter-waistcoat.glb` | [Heroic Otter Adventurer](https://www.meshy.ai/posts/heroic-otter-adventurer-01a2225c-b489-76c3-80d9-9c208fbe9a25) | wired_lynx327 | 20,000 | 641 KB |  |
| `pig-apron.glb` | [Scarred Pig Butcher](https://www.meshy.ai/posts/scarred-pig-butcher-01a26f5d-924f-764b-bda4-3906f2205328) | Luna Ines | 20,000 | 578 KB | Has a "SALE" tag on one ear. |
| `pig-coat.glb` | [Chubby Pig In A Shearling Jacket](https://www.meshy.ai/posts/chubby-pig-in-a-shearling-jacket-019fd88c-b348-7a8a-80b2-7367866810df) | fs19stacey | 19,986 | 713 KB |  |
| `rooster-knight.glb` | [Armored Future Rooster Knight](https://www.meshy.ai/posts/armored-future-rooster-knight-01a221a0-ff7c-76dd-8fc8-5d622a35b3ac) | jadeotter251 | 20,000 | 805 KB | More science fiction than the rest. |
| `squire-gentleman.glb` | [Dapper Victorian Gentleman](https://www.meshy.ai/posts/dapper-victorian-gentleman-01a233db-758e-717d-97d3-0d462de16f0d) | Chloe Archer | 20,000 | 602 KB |  |

## Animals

| File | Original | Made by | Triangles | Size | Notes |
| --- | --- | --- | --- | --- | --- |
| `cow-brown.glb` | [Cow](https://www.meshy.ai/posts/cow-01a033a7-7d89-7471-9964-5f2b2356167c) | Nope | 11,998 | 480 KB | Faces sideways in the file. |
| `cow.glb` | [Chestnut Brown Cow With Horns](https://www.meshy.ai/posts/chestnut-brown-cow-with-horns-01a1f9a6-b2cd-7113-9b00-b95fe71f8e60) | feral.willow738 | 11,996 | 409 KB |  |
| `dog.glb` | [Trotting Realistic Kelpie](https://www.meshy.ai/posts/trotting-realistic-kelpie-01a24b9f-6887-754e-88a7-49f7bc633ac7) | brave_thistle598 | 12,000 | 387 KB |  |
| `goose.glb` | [Snowy White Goose](https://www.meshy.ai/posts/snowy-white-goose-01a233f6-ed89-71e7-9d1a-a702386792bd) | Gale Studio 27 | 12,000 | 328 KB |  |
| `hen.glb` | [Amber Feathered Hen](https://www.meshy.ai/posts/amber-feathered-hen-01a23412-657b-7513-9017-d623c41c3940) | Milo Barlow | 12,000 | 566 KB |  |
| `horse.glb` | [Horse_A](https://www.meshy.ai/posts/0199e185-fbdf-798d-9b32-8848b503fa39) | bonnie040127 | 20,169 | 653 KB |  |
| `magpie.glb` | [magpie](https://www.meshy.ai/posts/magpie-01a1c80b-afc8-7693-bbb6-b692f9e8731a) | lholbah | 11,998 | 479 KB | Perched on a rock. An Australian magpie. |
| `pig.glb` | [Standing Spotted Domestic Pig](https://www.meshy.ai/posts/standing-spotted-domestic-pig-01a20fe9-7569-73cc-a396-79ad6399ebdb) | vividmarten | 11,932 | 627 KB |  |
| `rooster-black.glb` | [Black Rooster](https://www.meshy.ai/posts/black-rooster-01a1ef6a-ea2d-7301-8aec-736501ac6105) | exige34 | 11,932 | 570 KB |  |
| `sheep.glb` | [White Sheep 3D](https://www.meshy.ai/posts/white-sheep-3d-01a239fb-473e-743d-ba39-6fd76d382e52) | Lena Nix | 13,080 | 681 KB |  |
| `stoat.glb` | [Brown and White Stoat](https://www.meshy.ai/posts/brown-and-white-stoat-01a20eb6-c170-715f-83d6-d2b40c8ef5a9) | jadelarch513 | 11,956 | 588 KB |  |

## Buildings

| File | Original | Made by | Triangles | Size | Notes |
| --- | --- | --- | --- | --- | --- |
| `arch-mossy.glb` | [Crumbling Stone Arch Gate](https://www.meshy.ai/posts/crumbling-stone-arch-gate-01a2358a-aa1a-74aa-a12a-68a76a5b4009) | bravefern | 11,792 | 643 KB |  |
| `arch-tracery.glb` | [Gothic Carved Stone Archway](https://www.meshy.ai/posts/gothic-carved-stone-archway-01a1fc38-86d3-7437-8a5c-4f76a9b2f0eb) | Colton Vance | 11,972 | 778 KB |  |
| `arches-ivy.glb` | [Arches of the Verdant Ruins](https://www.meshy.ai/posts/019e7247-e0cf-78cd-8a96-233edb2dee1d) | sagarikamof | 15,984 | 746 KB |  |
| `barn-timber.glb` | [myrova-barn](https://www.meshy.ai/posts/myrova-barn-01a078ef-ad60-762d-a840-a7c81e4d1b7f) | retrowolke2021 | 15,996 | 548 KB |  |
| `chapel-ruin.glb` | [Ruined Stone Gothic Chapel](https://www.meshy.ai/posts/ruined-stone-gothic-chapel-01a1ef12-d6cd-71ab-b161-0f765a8e59d4) | Della Ogden | 15,974 | 866 KB |  |
| `chapel-stone.glb` | [Church](https://www.meshy.ai/posts/church-01a04dbb-70b7-77a9-ac4b-20b6cc9ccacc) | theanh75 | 16,000 | 563 KB |  |
| `church-ruin.glb` | [Церковь](https://www.meshy.ai/posts/01a1bb41-70bf-709c-bf50-585d08321368) | nazarok20121 | 16,020 | 847 KB |  |
| `cliff.glb` | [detailed wide cliff](https://www.meshy.ai/posts/019ed13b-2e29-7b74-8199-97deb091dd32) | rezasotodeh2025 | 3,126 | 570 KB |  |
| `crypt.glb` | [Untitled post](https://www.meshy.ai/posts/01a1179a-3f6e-7292-968d-b7eb31b4292f) | Gadus | 15,984 | 691 KB |  |
| `farmhouse-brick.glb` | [Brick House](https://www.meshy.ai/posts/brick-house-01a046f6-1d58-75ad-aa03-c751fb2b7b80) | theanh75 | 15,996 | 596 KB |  |
| `graves.glb` | [Untitled post](https://www.meshy.ai/posts/01a11798-73f0-732c-89ea-c03073753f6c) | Gadus | 15,974 | 696 KB |  |
| `longhouse-timber.glb` | [Untitled](https://www.meshy.ai/posts/01a18402-6ee1-75c8-850b-1c1d776d7ee1) | missa | 15,844 | 662 KB |  |
| `mine-mouth.glb` | [mine shaft entrance](https://www.meshy.ai/posts/mine-shaft-entrance-01a20933-73ee-7430-9236-799768e8864d) | reyes033 | 16,038 | 646 KB |  |
| `tower-ruin.glb` | [Ancient Ruined Gothic Tower](https://www.meshy.ai/posts/ancient-ruined-gothic-tower-01a23296-71fc-779b-9fdd-c6706824ddef) | iron.maple104 | 15,904 | 644 KB |  |
| `tree-hanging.glb` | [Страшное дерево](https://www.meshy.ai/posts/01a1adaf-2f60-7431-8786-a3273f1cb7a5) | birabeat | 11,832 | 621 KB |  |
| `tree-roots.glb` | [dead tree](https://www.meshy.ai/posts/dead-tree-01a114ed-5458-7129-a2e8-0768aab88ac0) | anushagoudyaragani | 11,932 | 688 KB |  |
| `windmill-ruin.glb` | [Untitled](https://www.meshy.ai/posts/01a11c61-dd11-7237-9515-a5330e78a126) | missa | 15,998 | 682 KB |  |
| `windmill-timber.glb` | [Medieval Weathered Windmill](https://www.meshy.ai/posts/medieval-weathered-windmill-01a23109-cefc-7169-b620-771adbf7e460) | Beau Faye | 16,000 | 658 KB |  |

## Machines

| File | Original | Made by | Triangles | Size | Notes |
| --- | --- | --- | --- | --- | --- |
| `steam-engine.glb` | [Steam engine an fly wheel](https://www.meshy.ai/posts/steam-engine-an-fly-wheel-01a1f522-47c6-7595-a832-4106f377a225) | Steve | 20,000 | 849 KB |  |
| `steam-lorry.glb` | [Steam Utility Vehicle V2](https://www.meshy.ai/posts/019ec608-087c-7e5c-b048-7d86b8244578) | brice2senlis | 19,895 | 715 KB |  |
| `steam-roller.glb` | [Vintage Mayavoor No 1 Steam Roller](https://www.meshy.ai/posts/vintage-mayavoor-no-1-steam-roller-01a23125-46fe-717d-9e24-9a60e81ec146) | PixelLarch | 19,998 | 799 KB | Has "P.W.D." painted on the side. |

## Weapons and grafts

| File | Original | Made by | Triangles | Size | Notes |
| --- | --- | --- | --- | --- | --- |
| `graft-arm-brass.glb` | [Steampunk Brass Mechanical Arm](https://www.meshy.ai/posts/steampunk-brass-mechanical-arm-01a20da6-fdac-7719-8579-96ad7705155f) | murky.quartz692 | 3,998 | 211 KB |  |
| `graft-arm-steel.glb` | [Weathered Steel Robotic Arm](https://www.meshy.ai/posts/weathered-steel-robotic-arm-01a20f52-63f0-7150-b0b2-91bb5ab64d87) | rusty_magpie53 | 3,988 | 221 KB |  |
| `pitchfork.glb` | [Long Wooden Pitchfork](https://www.meshy.ai/posts/long-wooden-pitchfork-01a1eddb-a6f8-706f-88ab-48794a74166d) | CosmicNimbus842 | 4,024 | 235 KB | Has a small unreadable shop label on the shaft. |
| `sledgehammer.glb` | [Riveted Steel Sledgehammer](https://www.meshy.ai/posts/riveted-steel-sledgehammer-01a230b8-c96d-765a-989a-de714521fdf5) | Anya Lennox | 4,000 | 155 KB |  |

## Props

| File | Original | Made by | Triangles | Size | Notes |
| --- | --- | --- | --- | --- | --- |
| `barrels-crates.glb` | [crates and barrels](https://www.meshy.ai/posts/019e815e-86a7-733d-b389-adad333a4d0d) | JJPSTUDIO | 4,000 | 221 KB |  |
| `campfire-pot.glb` | [Campfire](https://www.meshy.ai/posts/campfire-01a202be-7b2d-772a-86c2-8b97c5294fd5) | Warface | 3,996 | 265 KB |  |
| `cart-harvest.glb` | [Rustic Wooden Harvest Cart](https://www.meshy.ai/posts/rustic-wooden-harvest-cart-01a1ed36-4b0a-71cd-bd86-87a4da888e49) | Caleb Boone | 3,998 | 187 KB |  |
| `cart-wooden.glb` | [medieval wooden cart](https://www.meshy.ai/posts/medieval-wooden-cart-01a1c6c5-e1c5-703a-86c3-5e557223ec2d) | rawchex | 3,966 | 206 KB |  |
| `fence-leaning.glb` | [Mossy Leaning Weathered Fence](https://www.meshy.ai/posts/mossy-leaning-weathered-fence-01a22201-21b9-70a8-91cc-9e965afd2212) | brave_thistle598 | 4,000 | 189 KB |  |
| `fence-rail.glb` | [Rustic Wooden Fence](https://www.meshy.ai/posts/Rustic-Wooden-Fence-01a0a92f-3f2b-774c-886c-945cf4f00512) | daiki2007september | 3,998 | 286 KB |  |
| `gate-field.glb` | [Weathered Wooden Field Gate](https://www.meshy.ai/posts/weathered-wooden-field-gate-01a1f6e0-2c50-766a-aef8-27eb1c2aa430) | Della Lyle | 3,996 | 211 KB |  |
| `hay-round.glb` | [round-hay-bale-1-5k](https://www.meshy.ai/posts/019f8f5c-3609-75b0-9db5-579ea9df2b92) | chrisnatca | 1,530 | 95 KB |  |
| `lamp-post.glb` | [Rustic Medieval Wooden Street Lamp](https://www.meshy.ai/posts/rustic-medieval-wooden-street-lamp-01a26d8a-9cef-71e1-bc31-37b792366a7b) | Atelier Loom 10 | 4,000 | 158 KB |  |
| `lantern-gothic.glb` | [Gothic Metal Soul Lantern](https://www.meshy.ai/posts/gothic-metal-soul-lantern-01a1ef45-2fcc-76b1-8b7d-a3f5c55ce87f) | coral_drifter514 | 3,998 | 225 KB | Pale green glass with faint faces in it. |
| `lantern-post.glb` | [Rustic Lantern Post](https://www.meshy.ai/posts/01a0da5a-9f8f-7594-bb87-06f1c06f3512) | RaBBiT_Studios | 3,982 | 205 KB |  |
| `log-fallen.glb` | [Charred Silence](https://www.meshy.ai/posts/01a2598a-dcb9-7585-9aeb-01cc63bad954) | richardarias27135 | 4,000 | 214 KB |  |
| `plough.glb` | [Rustic Weathered Wooden Plow](https://www.meshy.ai/posts/rustic-weathered-wooden-plow-01a1f3f7-b937-70c2-a1d5-caff4e11b2a2) | MintTundra544 | 4,000 | 191 KB |  |
| `scarecrow.glb` | [пугало](https://www.meshy.ai/posts/01a14dee-1047-728c-95dd-a96d43c48a32) | pooljurkowski52 | 3,999 | 233 KB |  |
| `sheaf-stook.glb` | [Straw Bails](https://www.meshy.ai/posts/straw-bails-01a1fff8-0185-742d-8f74-590cf2a523b7) | csbarnett1975 | 9,112 | 248 KB |  |
| `tool-rack.glb` | [Vintage Rusty Tools On A Wooden Rack](https://www.meshy.ai/posts/vintage-rusty-tools-on-a-wooden-rack-01a22ad9-f421-77aa-824e-544ef4d4ad94) | hyper_larch639 | 4,000 | 207 KB |  |
| `tree-dead.glb` | [A dead tree](https://www.meshy.ai/posts/a-dead-tree-01a1a6a7-363d-7543-abd4-91fd4d24750d) | won3tt | 4,000 | 177 KB |  |
| `tree-gnarled.glb` | [Twisted Ancient Tree](https://www.meshy.ai/posts/01a21270-3956-755d-ab4e-cacfa7bc6e65) | alensosetmoiplenis | 3,982 | 214 KB |  |
| `trough-metal.glb` | [Metal Water Trough](https://www.meshy.ai/posts/metal-water-trough-01a0c853-82db-729e-a933-38fe13cd8b4c) | Nope | 4,000 | 168 KB |  |
| `trough-wooden.glb` | [Rustic Wooden Water Trough](https://www.meshy.ai/posts/rustic-wooden-water-trough-01a20c5e-e324-7553-97ec-735ff179953a) | swiftlarch348 | 4,318 | 161 KB |  |
| `wagon-hay.glb` | [Hay Wagon Lower Polly Slight Color Change](https://www.meshy.ai/posts/hay-wagon-lower-polly-slight-color-change-01a25ae4-feac-74c5-98a0-4daf11b6f40a) | LunarJetty825 | 8,988 | 349 KB |  |
| `wall-ruined.glb` | [Ruined Stone Wall With Roots](https://www.meshy.ai/posts/ruined-stone-wall-with-roots-01a1ef7b-d18c-77b4-8a6a-7c28a1e8c91b) | cosmic.cinder589 | 3,976 | 159 KB |  |
| `wall-stone.glb` | [Stylized Mossy Stone Wall](https://www.meshy.ai/posts/stylized-mossy-stone-wall-01a1ee7b-c7cb-701d-9c38-c90965ef913c) | EmberMallow557 | 5,978 | 253 KB |  |
| `well-stone.glb` | [Water Well](https://www.meshy.ai/posts/water-well-01a0dfc0-9093-7236-8c40-f56dd9038dea) | GigaMesh | 3,966 | 165 KB |  |
