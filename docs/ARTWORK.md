# Artwork

## Status

The images in `public/themes` are stand-ins made from the reference sheets: cut out, cleared of lettering,
and enlarged from sources about 280 to 510 px tall (the first 38 with Real-ESRGAN, the 40 added later with `scripts/upscale-art.swift`, then lightly sharpened). They are sharp enough to judge the design,
but every theme still needs a final master. Several stand-ins depict recognisable characters, emblems or
franchise names, and the sports and cars sets use real people, car makes and team marks. Commission original art or license it before launch, and have the theme names checked too.

## Master files needed

One PNG per theme, named `<theme-id>.png`:

- 2560 x 2048 px, sRGB, no lettering or logos.
- Focal subject in the right 60%. The left 30% fades into the page, so keep it quiet and dark
  (light for Minimal Ivory and Vintage Newspaper).
- Keep the top right corner calm: the header icons sit there.

Then run `python scripts/encode-art.py <folder>` (needs Pillow). It writes the 1600 and 800 px AVIF and WebP files
and the thumbnails.

| File | Theme | Folder | Brief |
|---|---|---|---|
| `limitless.png` | Limitless | `themes/anime` | Silver-haired supernatural fighter, ice shards, midnight navy storm |
| `rumbling.png` | Rumbling | `themes/anime` | Long-haired warrior in a cloak, storm clouds, ancient walls |
| `humanitys-strongest.png` | Humanity’s Strongest | `themes/anime` | Short-haired soldier in an olive hooded cloak, heavy rain |
| `heavenly-restriction.png` | Heavenly Restriction | `themes/anime` | Muscular dark-haired swordsman, hanging wisteria, purple petals |
| `sharingan.png` | Sharingan | `themes/anime` | Dark-haired ninja in a high collar, ravens, red moon |
| `hollow.png` | Hollow | `themes/anime` | Orange-haired swordsman lifting a cracked bone mask, embers |
| `sun-god.png` | Sun God | `themes/anime` | Laughing cloud-haired pirate, golden sun, lavender sky |
| `solo.png` | Solo | `themes/anime` | Shadow monarch in a dark coat, spectral armoured soldiers, violet flame |
| `eclipse.png` | Eclipse | `themes/anime` | Scarred swordsman in black plate armour, greatsword, red eclipse |
| `moonfall.png` | Moonfall | `themes/anime` | Long-haired samurai, flowing teal scarf, full moon, drifting leaves |
| `yellow-flash.png` | Yellow Flash | `themes/anime` | Golden-haired ninja in a white flame-hemmed cloak, lightning |
| `straw-hat.png` | Straw Hat | `themes/anime` | Laughing pirate in a straw hat, sunset sea, ship |
| `three-blades.png` | Three Blades | `themes/anime` | Green-haired swordsman with three katana, moonlit bamboo |
| `water-breathing.png` | Water Breathing | `themes/anime` | Dark-haired swordsman in a patterned haori, breaking waves |
| `white-fang.png` | White Fang | `themes/anime` | Masked silver-haired ninja, blue lightning in hand |
| `blue-flame.png` | Blue Flame | `themes/anime` | Stitched dark-haired villain, blue fire |
| `alchemy.png` | Alchemy | `themes/anime` | Blond alchemist with a steel hand, glowing circle |
| `space-cowboy.png` | Space Cowboy | `themes/anime` | Bounty hunter in a blue suit, violet city, ringed moon |
| `red-scarf.png` | Red Scarf | `themes/heroines` | Dark-haired soldier in a long red scarf, ruins at sunset |
| `thorn-rose.png` | Thorn Rose | `themes/heroines` | Black-haired woman with a gold rose, night palace, roses |
| `butterfly.png` | Butterfly | `themes/heroines` | Swordswoman in a butterfly-wing haori, wisteria |
| `blue-bloom.png` | Blue Bloom | `themes/heroines` | Dark-haired woman among hydrangeas, rainy temple |
| `pirate-queen.png` | Pirate Queen | `themes/heroines` | Long-haired captain in a crimson coat, sunset sea |
| `evergreen.png` | Evergreen | `themes/heroines` | Silver-haired elf mage holding a blue flower, forest ruins |
| `violet-letters.png` | Violet Letters | `themes/heroines` | Blonde letter writer with a green brooch, sunlit window |
| `starlight.png` | Starlight | `themes/heroines` | Blonde moon guardian in a sailor collar, pink crescent |
| `lo-fi-library.png` | Lo-fi Library | `themes/heroines` | Woman in headphones writing by a rainy window |
| `peach-soda.png` | Peach Soda | `themes/heroines` | Pink-haired woman at a seaside cafe, peach soda |
| `night-drive.png` | Night Drive | `themes/heroines` | Woman in a racing jacket, purple sports car, neon rain |
| `matcha-break.png` | Matcha Break | `themes/heroines` | Woman in a green sweater with matcha and a sleeping cat |
| `vinyl-dreams.png` | Vinyl Dreams | `themes/heroines` | Woman with an afro holding a record, neon record shop |
| `sakura-train.png` | Sakura Train | `themes/heroines` | Woman on a train, cherry blossom and city tower |
| `rain-check.png` | Rain Check | `themes/heroines` | Woman in a yellow raincoat under a clear umbrella |
| `last-chord.png` | Last Chord | `themes/heroines` | Guitarist in a leather jacket, red stage light |
| `arc-reactor.png` | Arc Reactor | `themes/superheroes` | Red and gold reactor core with cyan light, gantry |
| `webslinger.png` | Webslinger | `themes/superheroes` | Dew-covered web, red moon, navy skyline |
| `symbiote.png` | Symbiote | `themes/superheroes` | Glossy black and white organic tendrils |
| `asgard.png` | Asgard | `themes/superheroes` | Golden cloud fortress, waterfalls, blue lightning |
| `wakanda.png` | Wakanda | `themes/superheroes` | Violet futuristic city, waterfall, acacia |
| `mystic-arts.png` | Mystic Arts | `themes/superheroes` | Glowing orange astrolabe runes, emerald nebula |
| `multiverse.png` | Multiverse | `themes/superheroes` | Red skyline mirrored by an inverted city |
| `god-of-mischief.png` | God of Mischief | `themes/superheroes` | Green and gold theatre mask, golden serpent |
| `gryffindor.png` | Gryffindor | `themes/wizarding` | Resting lion, crimson drapes, fireplace |
| `slytherin.png` | Slytherin | `themes/wizarding` | Silver serpent on emerald velvet, gothic stone, torches |
| `ravenclaw.png` | Ravenclaw | `themes/wizarding` | Bronze eagle in flight, observatory, telescope |
| `hufflepuff.png` | Hufflepuff | `themes/wizarding` | Badger among sunflowers in a greenhouse |
| `hogwarts-winter.png` | Hogwarts Winter | `themes/wizarding` | Snowy owl on old books, snowbound gothic academy, floating candles |
| `forbidden-forest.png` | Forbidden Forest | `themes/wizarding` | Dark woodland, moonbeams, mist, unicorn |
| `patronus.png` | Patronus | `themes/wizarding` | Glowing blue spectral stag |
| `dark-arts.png` | Dark Arts | `themes/wizarding` | Ruined abbey, green smoke forming a skull |
| `tokyo-midnight.png` | Tokyo Midnight | `themes/cinematic` | Rainy neon alley, umbrella, vending machines |
| `rainy-seoul.png` | Rainy Seoul | `themes/cinematic` | Rain on glass, hill tower, blurred traffic |
| `cyberpunk.png` | Cyberpunk | `themes/cinematic` | Futuristic motorcycle, neon highway, billboards |
| `japanese-sakura.png` | Japanese Sakura | `themes/cinematic` | Cherry blossom, snow-capped mountain, pagoda, sunset |
| `cosmic-space.png` | Cosmic Space | `themes/cinematic` | Astronaut, ringed planet, drifting rocks |
| `nordic-mountains.png` | Nordic Mountains | `themes/cinematic` | Snowy peaks, fjord, green aurora |
| `cristiano-ronaldo.png` | Cristiano Ronaldo | `themes/sports` | Footballer in red, clenched fist, night stadium |
| `virat-kohli.png` | Virat Kohli | `themes/sports` | Cricketer in blue raising a bat, cheering crowd |
| `lionel-messi.png` | Lionel Messi | `themes/sports` | Footballer in sky blue and white lifting a gold trophy |
| `ms-dhoni.png` | MS Dhoni | `themes/sports` | Cricketer in yellow finishing a big swing |
| `kobe-bryant.png` | Kobe Bryant | `themes/sports` | Basketball player in purple and gold, ball in hand |
| `serena-williams.png` | Serena Williams | `themes/sports` | Tennis player mid-backhand, dark green court |
| `lewis-hamilton.png` | Lewis Hamilton | `themes/sports` | Racing driver in red with a yellow helmet, pit lane |
| `usain-bolt.png` | Usain Bolt | `themes/sports` | Sprinter in yellow and green, pointing pose, floodlights |
| `porsche-911-gt3-rs.png` | Porsche 911 GT3 RS | `themes/cars` | Silver track car, misty alpine road |
| `nissan-gt-r-r34.png` | Nissan GT-R R34 | `themes/cars` | Blue coupe from behind, rainy neon city |
| `ferrari-f40.png` | Ferrari F40 | `themes/cars` | Red supercar, hillside villa at sunset |
| `lamborghini-revuelto.png` | Lamborghini Revuelto | `themes/cars` | Lime supercar, concrete tunnel |
| `toyota-supra-mk4.png` | Toyota Supra MK4 | `themes/cars` | Orange coupe drifting, mountain dusk |
| `bmw-m4.png` | BMW M4 | `themes/cars` | Emerald coupe, wet concrete plaza at night |
| `ford-mustang.png` | Ford Mustang | `themes/cars` | Black muscle car, desert buttes |
| `mclaren-p1.png` | McLaren P1 | `themes/cars` | Purple hypercar, waterfront skyline at night |
| `retro-terminal.png` | Retro Terminal | `themes/minimal` | Green phosphor computer and keyboard on black |
| `coffee-house.png` | Coffee House | `themes/minimal` | Espresso, old books, dried flowers, window light |
| `pure-oled-black.png` | Pure OLED Black | `themes/minimal` | Single silver light ribbon on pure black |
| `minimal-ivory.png` | Minimal Ivory | `themes/minimal` | Folded ivory paper |
| `matcha-green.png` | Matcha Green | `themes/minimal` | Matcha bowl, whisk, bamboo leaves, dark stone |
| `vintage-newspaper.png` | Vintage Newspaper | `themes/minimal` | Engraved typewriter over sepia newsprint |

## Adding a theme

Add the master, add one `theme(...)` line to `src/config/themes.ts`, and run the encoder. Raise
`gradientStrength` if text over the artwork is hard to read; use `imagePosition` to reframe the subject.
