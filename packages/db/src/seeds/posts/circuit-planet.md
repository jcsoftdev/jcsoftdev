The planet on [my home page](/) used to be a Three.js scene with six postprocessing passes. It looked busy and it said nothing. I rewrote it in plain WebGL2, and then I gave it a reason to exist.

![The home page of jcsoftdev.com, with the circuit planet, its homes, trees and inhabitants, and the satellite in orbit](/writing/circuit-planet.webp)

## One sphere, one draw call

A sphere does not need triangles. For every pixel, the shader sends a ray from the camera and works out where it touches the sphere. That point tells it which part of the circuit to paint.

The circuits are drawn once, when the page loads. A small program places the chips and finds a path for every trace, the way a board designer would, so no two traces cross.

| | Before | After the rewrite |
| --- | --- | --- |
| Download, compressed | 206 KB | about 12 KB |
| Draw calls per frame | 301 | 1 |
| Script time per frame | about 7 ms | 0.1 ms |

The inhabitants and the satellite came later and add a little to that.

## A click has to land where you clicked

When you click the planet, the inhabitants walk to that exact spot. Finding the spot uses the same ray as the shader. Take the pixel, build the ray, find where it touches the sphere, then undo the rotation the planet has at that moment.

```ts
const reach = approach - Math.sqrt(depth);
const [x, y, z] = ray.map((axis) => axis * reach);
const facing = [x, y, CAMERA_DISTANCE + z];
return normalize(undoSpin(facing));
```

The math was right and the click still felt wrong. The planet kept turning while they walked, so by the time they arrived the spot was about 90 pixels away from the cursor. Now the planet slows to a stop until they get there, and a light marks the point right away.

## A satellite that obeys gravity

The satellite follows an ellipse, not a circle. It moves faster when it is close to the planet and slower when it is far, and it always points along its path. That is Kepler's equation, solved a few steps at a time on every frame.

My first version changed the speed by eye. It looked fine in a still image and wrong in motion, even if you could not say why.

## One size for everything

Doors, homes and trees are all measured in inhabitants. Before that rule, some homes were smaller than the people who lived in them.

## Who does not get it

The planet does not load with data saver on, on devices with 4 GB of memory or less, or on touch screens. Those visitors see a drawing of the circuits instead. It is decoration, and decoration should not cost anyone their battery.
