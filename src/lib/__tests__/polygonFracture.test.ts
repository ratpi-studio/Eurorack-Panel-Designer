import { describe, expect, it } from "vite-plus/test";

import { circleRing, type SurfacePolygon, type SurfaceRing } from "@lib/panelSurface";
import { fracturePolygon } from "@lib/polygonFracture";

const SQUARE: SurfaceRing = [
  [0, 0],
  [40, 0],
  [40, 30],
  [0, 30],
];

function area(ring: SurfaceRing): number {
  return (
    ring.reduce((sum, [x, y], index) => {
      const [nextX, nextY] = ring[(index + 1) % ring.length];
      return sum + x * nextY - nextX * y;
    }, 0) / 2
  );
}

/** Even-odd test over the rings of a polygon. */
function isFilled(x: number, y: number, rings: SurfaceRing[]): boolean {
  let inside = false;
  for (const ring of rings) {
    ring.forEach(([ax, ay], index) => {
      const [bx, by] = ring[(index + 1) % ring.length];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) {
        inside = !inside;
      }
    });
  }
  return inside;
}

/** Whether joining the holes of a polygon to its outline leaves the same area and the same fill. */
function keepsFill(polygon: SurfacePolygon): boolean {
  const ring = fracturePolygon(polygon);
  const holes = polygon.slice(1).reduce((sum, hole) => sum + Math.abs(area(hole)), 0);
  if (Math.abs(Math.abs(area(ring)) - (Math.abs(area(polygon[0])) - holes)) > 1e-6) {
    return false;
  }
  for (let x = 0.37; x < 40; x += 1.13) {
    for (let y = 0.41; y < 30; y += 1.07) {
      if (isFilled(x, y, [ring]) !== isFilled(x, y, polygon)) {
        return false;
      }
    }
  }
  return true;
}

describe("fracturePolygon", () => {
  it("leaves a polygon without holes as it is", () => {
    expect(fracturePolygon([SQUARE])).toEqual(SQUARE);
    expect(fracturePolygon([[...SQUARE, SQUARE[0]]])).toEqual(SQUARE);
  });

  it("joins a hole to its outline without changing what is filled", () => {
    expect(keepsFill([SQUARE, circleRing({ x: 20, y: 15 }, 6)])).toBe(true);
  });

  it("takes holes that turn either way", () => {
    expect(keepsFill([SQUARE, circleRing({ x: 20, y: 15 }, 6).reverse()])).toBe(true);
    expect(keepsFill([[...SQUARE].reverse(), circleRing({ x: 20, y: 15 }, 6)])).toBe(true);
  });

  it("joins holes in a row, one behind the other, through each other", () => {
    const rows: SurfacePolygon = [
      SQUARE,
      circleRing({ x: 32, y: 15 }, 4),
      circleRing({ x: 10, y: 15 }, 4),
      circleRing({ x: 21, y: 15 }, 4),
      circleRing({ x: 21, y: 25 }, 3),
    ];
    expect(keepsFill(rows)).toBe(true);
  });
});
