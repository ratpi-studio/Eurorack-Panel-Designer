import type { SurfacePolygon, SurfaceRing } from "./panelSurface";

/** Twice the area of a ring; its sign tells which way the ring turns. */
function signedArea(ring: SurfaceRing): number {
  return ring.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = ring[(index + 1) % ring.length];
    return sum + x * nextY - nextX * y;
  }, 0);
}

/** Drops the closing point some rings repeat at their end. */
function openRing(ring: SurfaceRing): SurfaceRing {
  const first = ring[0];
  const last = ring[ring.length - 1];
  return ring.length > 1 && first[0] === last[0] && first[1] === last[1] ? ring.slice(0, -1) : ring;
}

/** The ring, starting from its leftmost point. */
function startFromLeft(ring: SurfaceRing): SurfaceRing {
  const leftmost = ring.reduce((best, [x], index) => (x < ring[best][0] ? index : best), 0);
  return [...ring.slice(leftmost), ...ring.slice(0, leftmost)];
}

/**
 * Joins a hole to the outline on its left with a cut of no width, there and back. The hole starts
 * from its leftmost point, and everything further left is already part of the outline, so the
 * nearest side on the left is always the outline's and the cut crosses nothing.
 */
function bridgeHole(outline: SurfaceRing, hole: SurfaceRing): SurfaceRing {
  const [holeX, holeY] = hole[0];
  let jointX = -Infinity;
  let jointIndex = -1;
  outline.forEach(([ax, ay], index) => {
    const [bx, by] = outline[(index + 1) % outline.length];
    if (ay <= holeY === by <= holeY) {
      return;
    }
    const x = ax + ((holeY - ay) * (bx - ax)) / (by - ay);
    if (x <= holeX && x > jointX) {
      jointX = x;
      jointIndex = index;
    }
  });
  if (jointIndex < 0) {
    return outline;
  }
  const joint: [number, number] = [jointX, holeY];
  return [
    ...outline.slice(0, jointIndex + 1),
    joint,
    ...hole,
    hole[0],
    joint,
    ...outline.slice(jointIndex + 1),
  ];
}

/**
 * A polygon with holes as a single ring, for the formats whose polygons have none, such as KiCad's:
 * its holes are joined to its outline by cuts of no width. KiCad writes its own filled areas the
 * same way.
 */
export function fracturePolygon(polygon: SurfacePolygon): SurfaceRing {
  const [outer, ...holes] = polygon.map(openRing);
  if (!outer) {
    return [];
  }
  const outerTurn = Math.sign(signedArea(outer));
  return holes
    .filter((hole) => hole.length >= 3)
    .map((hole) =>
      // Holes run the other way, so the single ring never turns twice around what it fills.
      startFromLeft(Math.sign(signedArea(hole)) === outerTurn ? [...hole].reverse() : hole),
    )
    .sort((a, b) => a[0][0] - b[0][0])
    .reduce(bridgeHole, outer);
}
