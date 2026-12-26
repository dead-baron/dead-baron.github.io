title: Sixteen-bit pixels under modern light
kind: devlog
game: City Life Auto
summary: Three days after the first build, the game stopped being flat tiles and became pixel art that takes light, shadow and weather. This is how a car in City Life Auto is drawn, and why.
image: /media/cla/play/neon-strip-rain.jpg
updated: 2026-12-26

The first build was drawn the way old top-down games were: flat tiles, painted-on shadows, roofs seen from straight above. On October 6 the whole game switched to a different way of drawing, and it is still drawn that way now.

<div class="then-now">
<figure><img class="shot" src="/media/cla/history/2026-10-03-neon-strip.jpg" alt="The Neon Strip in the first build: flat tiles seen from above" width="1280" height="720" loading="lazy"><figcaption>The Neon Strip on October 3.</figcaption></figure>
<figure><img class="shot" src="/media/cla/play/neon-strip-rain.jpg" alt="The Neon Strip at night in December, in the rain: lit signs, headlights and wet road" width="1280" height="720" loading="lazy"><figcaption>The Neon Strip in December, on a wet night.</figcaption></figure>
</div>

## A model, not a drawing

Every vehicle in the game is a small model built out of blocks. Nobody paints a car facing north-east. The game looks at the model from the camera's angle and turns what it sees into pixel art, at 32 headings round the compass.

![One sports car at eight headings](/media/cla/devlog/turnaround.png "One sports car at eight of its 32 headings, drawn by the game's own code from its model.")

For each pixel the game keeps more than a colour. It also keeps which way that bit of the surface faces, how high it sits, and whether it glows. That is the part that matters.

## Light comes later

Because each pixel knows which way it faces, the same picture can be lit after it is drawn. Noon, sunset and midnight are one sprite under three lights. At night nothing is repainted: the light goes down and the lamps come on, because a lamp is a material that glows.

![The same car at noon, at dusk and at night with its lamps on](/media/cla/devlog/one-model-three-hours.png "The same picture lit three ways. It is lit simply for this page; in the game the street lamps, shadows and weather are added too.")

The ground and the buildings are prepared the same way, in square pieces of the map, and lit live. The same week, the painted shadows were taken out of the art and replaced with live ones everywhere.

## Why the pixels are big

The art is drawn at half size and shown at double. One pixel of art covers two pixels of the world each way.

That does two things. It gives the game its chunky sixteen-bit look. And it means a quarter of the pixels to work out, which matters a great deal on a phone.

## What it bought

- **Night and weather for free.** Dusk, lightning, a lamp post's pool of light and a police car's siren all fall on the same art.
- **One model, many cars.** A paint colour is a material, so one model comes in every colour. A car that brakes is the same model with other lamps lit.
- **Damage you can see.** Dents and burnt shells are changes to the model, so they show from every side.

## What it cost

Turning models into pictures is heavy work, and at first every phone did that work for itself. The days after the switch went on getting phones and the Xbox browser to keep up.

The answer came on October 8. The server draws the world's art once and phones download it. By early December the test phone held 60 frames a second in the city.

All 98 vehicles, drawn exactly this way, are on the [vehicles page](/guide/city-life-auto/vehicles/) of the guide.
