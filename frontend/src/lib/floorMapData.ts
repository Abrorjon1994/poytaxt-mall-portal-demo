export interface MapZoneRect {
  zoneId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  doorNodeId: string;
  /** Pin anchor near the store entrance facing the walkway */
  pinX: number;
  pinY: number;
}

export interface RouteNode {
  id: string;
  x: number;
  y: number;
}

export const MAP_VIEWBOX = { width: 800, height: 560 };

/**
 * 1st floor pilot layout: 12 stores (A-01..A-12) arranged around the central atrium.
 * Top row: A-01, A-02, A-03, A-04
 * Left wing: A-05, A-06
 * Right wing: A-07, A-08
 * Bottom row (split by main entrance): A-09, A-10 | ENTRANCE | A-11, A-12
 */
export const FLOOR_1_ZONES: MapZoneRect[] = [
  // Top wing (pin placed cleanly in the walkway just below the store door)
  { zoneId: "A-01", x: 48, y: 40, w: 164, h: 98, doorNodeId: "n-a01", pinX: 130, pinY: 160 },
  { zoneId: "A-02", x: 228, y: 40, w: 164, h: 98, doorNodeId: "n-a02", pinX: 310, pinY: 160 },
  { zoneId: "A-03", x: 408, y: 40, w: 164, h: 98, doorNodeId: "n-a03", pinX: 490, pinY: 160 },
  { zoneId: "A-04", x: 588, y: 40, w: 164, h: 98, doorNodeId: "n-a04", pinX: 670, pinY: 160 },

  // Left wing
  { zoneId: "A-05", x: 48, y: 170, w: 136, h: 100, doorNodeId: "n-a05", pinX: 204, pinY: 220 },
  { zoneId: "A-06", x: 48, y: 290, w: 136, h: 100, doorNodeId: "n-a06", pinX: 204, pinY: 340 },

  // Right wing
  { zoneId: "A-07", x: 616, y: 170, w: 136, h: 100, doorNodeId: "n-a07", pinX: 596, pinY: 220 },
  { zoneId: "A-08", x: 616, y: 290, w: 136, h: 100, doorNodeId: "n-a08", pinX: 596, pinY: 340 },

  // Bottom wing (left of main entrance)
  { zoneId: "A-09", x: 48, y: 422, w: 136, h: 92, doorNodeId: "n-a09", pinX: 116, pinY: 410 },
  { zoneId: "A-10", x: 200, y: 422, w: 136, h: 92, doorNodeId: "n-a10", pinX: 268, pinY: 410 },

  // Bottom wing (right of main entrance)
  { zoneId: "A-11", x: 464, y: 422, w: 136, h: 92, doorNodeId: "n-a11", pinX: 532, pinY: 410 },
  { zoneId: "A-12", x: 616, y: 422, w: 136, h: 92, doorNodeId: "n-a12", pinX: 684, pinY: 410 },
];

export const ROUTE_NODES: Record<string, RouteNode> = {
  entrance: { id: "entrance", x: 400, y: 500 },
  "south-mid": { id: "south-mid", x: 400, y: 406 },
  "south-l1": { id: "south-l1", x: 268, y: 406 },
  "south-l2": { id: "south-l2", x: 200, y: 406 },
  "south-l3": { id: "south-l3", x: 116, y: 406 },
  "south-r1": { id: "south-r1", x: 532, y: 406 },
  "south-r2": { id: "south-r2", x: 600, y: 406 },
  "south-r3": { id: "south-r3", x: 684, y: 406 },
  "west-low": { id: "west-low", x: 200, y: 340 },
  "west-up": { id: "west-up", x: 200, y: 220 },
  "west-top": { id: "west-top", x: 200, y: 156 },
  "east-low": { id: "east-low", x: 600, y: 340 },
  "east-up": { id: "east-up", x: 600, y: 220 },
  "east-top": { id: "east-top", x: 600, y: 156 },
  "north-l1": { id: "north-l1", x: 130, y: 156 },
  "north-l2": { id: "north-l2", x: 310, y: 156 },
  "north-mid": { id: "north-mid", x: 400, y: 156 },
  "north-r1": { id: "north-r1", x: 490, y: 156 },
  "north-r2": { id: "north-r2", x: 670, y: 156 },

  // Store doors
  "n-a01": { id: "n-a01", x: 130, y: 138 },
  "n-a02": { id: "n-a02", x: 310, y: 138 },
  "n-a03": { id: "n-a03", x: 490, y: 138 },
  "n-a04": { id: "n-a04", x: 670, y: 138 },
  "n-a05": { id: "n-a05", x: 184, y: 220 },
  "n-a06": { id: "n-a06", x: 184, y: 340 },
  "n-a07": { id: "n-a07", x: 616, y: 220 },
  "n-a08": { id: "n-a08", x: 616, y: 340 },
  "n-a09": { id: "n-a09", x: 116, y: 422 },
  "n-a10": { id: "n-a10", x: 268, y: 422 },
  "n-a11": { id: "n-a11", x: 532, y: 422 },
  "n-a12": { id: "n-a12", x: 684, y: 422 },
};

const ROUTE_EDGES: Array<[string, string]> = [
  ["entrance", "south-mid"],
  ["south-mid", "south-l1"],
  ["south-l1", "south-l2"],
  ["south-l2", "south-l3"],
  ["south-mid", "south-r1"],
  ["south-r1", "south-r2"],
  ["south-r2", "south-r3"],
  ["south-l2", "west-low"],
  ["west-low", "west-up"],
  ["west-up", "west-top"],
  ["south-r2", "east-low"],
  ["east-low", "east-up"],
  ["east-up", "east-top"],
  ["west-top", "north-l1"],
  ["west-top", "north-l2"],
  ["north-l2", "north-mid"],
  ["north-mid", "north-r1"],
  ["north-r1", "east-top"],
  ["east-top", "north-r2"],

  // Doors
  ["north-l1", "n-a01"],
  ["north-l2", "n-a02"],
  ["north-r1", "n-a03"],
  ["north-r2", "n-a04"],
  ["west-up", "n-a05"],
  ["west-low", "n-a06"],
  ["east-up", "n-a07"],
  ["east-low", "n-a08"],
  ["south-l3", "n-a09"],
  ["south-l1", "n-a10"],
  ["south-r1", "n-a11"],
  ["south-r3", "n-a12"],
];

function buildAdjacency(): Record<string, Array<{ to: string; weight: number }>> {
  const adj: Record<string, Array<{ to: string; weight: number }>> = {};
  for (const id of Object.keys(ROUTE_NODES)) {
    adj[id] = [];
  }
  for (const [a, b] of ROUTE_EDGES) {
    const na = ROUTE_NODES[a];
    const nb = ROUTE_NODES[b];
    const w = Math.hypot(na.x - nb.x, na.y - nb.y);
    adj[a].push({ to: b, weight: w });
    adj[b].push({ to: a, weight: w });
  }
  return adj;
}

const ADJACENCY = buildAdjacency();

/** Compute shortest path between two walkway/door nodes using Dijkstra's algorithm. */
export function findShortestPath(startId: string, endId: string): RouteNode[] {
  if (!ROUTE_NODES[startId] || !ROUTE_NODES[endId]) return [];

  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const unvisited = new Set<string>(Object.keys(ROUTE_NODES));

  for (const id of unvisited) {
    dist[id] = Infinity;
    prev[id] = null;
  }
  dist[startId] = 0;

  while (unvisited.size > 0) {
    let current: string | null = null;
    let best = Infinity;
    for (const id of unvisited) {
      if (dist[id] < best) {
        best = dist[id];
        current = id;
      }
    }
    if (!current || best === Infinity) break;
    if (current === endId) break;
    unvisited.delete(current);

    for (const edge of ADJACENCY[current]) {
      if (!unvisited.has(edge.to)) continue;
      const alt = dist[current] + edge.weight;
      if (alt < dist[edge.to]) {
        dist[edge.to] = alt;
        prev[edge.to] = current;
      }
    }
  }

  const path: RouteNode[] = [];
  let cursor: string | null = endId;
  while (cursor) {
    path.unshift(ROUTE_NODES[cursor]);
    cursor = prev[cursor];
  }
  return path.length > 0 && path[0].id === startId ? path : [];
}

export function pathToSvgPoints(path: RouteNode[]): string {
  return path.map((p) => `${p.x},${p.y}`).join(" ");
}

export function pathDistanceMeters(path: RouteNode[]): number {
  let px = 0;
  for (let i = 1; i < path.length; i++) {
    px += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
  }
  // Approximate scale: 12 px ≈ 1 meter for demo floor
  return Math.max(5, Math.round(px / 12));
}
