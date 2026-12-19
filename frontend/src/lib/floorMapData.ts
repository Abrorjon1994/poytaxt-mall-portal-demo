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

export interface FloorMapLayout {
  floorNumber: number;
  startNodeId: string;
  startKind: "entrance" | "lift";
  zones: MapZoneRect[];
  nodes: Record<string, RouteNode>;
  edges: Array<[string, string]>;
}

export const MAP_VIEWBOX = { width: 800, height: 560 };

/**
 * 1st floor: 12 stores (A-01..A-12) arranged around the central atrium.
 */
const FLOOR_1_LAYOUT: FloorMapLayout = {
  floorNumber: 1,
  startNodeId: "entrance",
  startKind: "entrance",
  zones: [
    // Top wing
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
    // Bottom wing (split by main entrance)
    { zoneId: "A-09", x: 48, y: 422, w: 136, h: 92, doorNodeId: "n-a09", pinX: 116, pinY: 410 },
    { zoneId: "A-10", x: 200, y: 422, w: 136, h: 92, doorNodeId: "n-a10", pinX: 268, pinY: 410 },
    { zoneId: "A-11", x: 464, y: 422, w: 136, h: 92, doorNodeId: "n-a11", pinX: 532, pinY: 410 },
    { zoneId: "A-12", x: 616, y: 422, w: 136, h: 92, doorNodeId: "n-a12", pinX: 684, pinY: 410 },
  ],
  nodes: {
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
  },
  edges: [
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
  ],
};

/**
 * 2nd floor: 8 boutique stores (B-01..B-08) in a gallery around the atrium; route starts at Lift/Escalator.
 */
const FLOOR_2_LAYOUT: FloorMapLayout = {
  floorNumber: 2,
  startNodeId: "lift",
  startKind: "lift",
  zones: [
    // Top wing (3 wider boutiques)
    { zoneId: "B-01", x: 64, y: 46, w: 204, h: 100, doorNodeId: "n-b01", pinX: 166, pinY: 166 },
    { zoneId: "B-02", x: 298, y: 46, w: 204, h: 100, doorNodeId: "n-b02", pinX: 400, pinY: 166 },
    { zoneId: "B-03", x: 532, y: 46, w: 204, h: 100, doorNodeId: "n-b03", pinX: 634, pinY: 166 },
    // Sides
    { zoneId: "B-04", x: 52, y: 188, w: 140, h: 184, doorNodeId: "n-b04", pinX: 210, pinY: 280 },
    { zoneId: "B-05", x: 608, y: 188, w: 140, h: 184, doorNodeId: "n-b05", pinX: 590, pinY: 280 },
    // Bottom wing (3 wider boutiques)
    { zoneId: "B-06", x: 64, y: 414, w: 204, h: 98, doorNodeId: "n-b06", pinX: 166, pinY: 402 },
    { zoneId: "B-07", x: 298, y: 414, w: 204, h: 98, doorNodeId: "n-b07", pinX: 400, pinY: 402 },
    { zoneId: "B-08", x: 532, y: 414, w: 204, h: 98, doorNodeId: "n-b08", pinX: 634, pinY: 402 },
  ],
  nodes: {
    lift: { id: "lift", x: 400, y: 318 },
    "south-mid": { id: "south-mid", x: 400, y: 396 },
    "south-l": { id: "south-l", x: 210, y: 396 },
    "south-l2": { id: "south-l2", x: 166, y: 396 },
    "south-r": { id: "south-r", x: 590, y: 396 },
    "south-r2": { id: "south-r2", x: 634, y: 396 },
    "west-mid": { id: "west-mid", x: 210, y: 280 },
    "east-mid": { id: "east-mid", x: 590, y: 280 },
    "north-l": { id: "north-l", x: 210, y: 164 },
    "north-l2": { id: "north-l2", x: 166, y: 164 },
    "north-mid": { id: "north-mid", x: 400, y: 164 },
    "north-r": { id: "north-r", x: 590, y: 164 },
    "north-r2": { id: "north-r2", x: 634, y: 164 },
    "n-b01": { id: "n-b01", x: 166, y: 146 },
    "n-b02": { id: "n-b02", x: 400, y: 146 },
    "n-b03": { id: "n-b03", x: 634, y: 146 },
    "n-b04": { id: "n-b04", x: 192, y: 280 },
    "n-b05": { id: "n-b05", x: 608, y: 280 },
    "n-b06": { id: "n-b06", x: 166, y: 414 },
    "n-b07": { id: "n-b07", x: 400, y: 414 },
    "n-b08": { id: "n-b08", x: 634, y: 414 },
  },
  edges: [
    ["lift", "south-mid"],
    ["south-mid", "south-l"],
    ["south-l", "south-l2"],
    ["south-mid", "south-r"],
    ["south-r", "south-r2"],
    ["south-l", "west-mid"],
    ["west-mid", "north-l"],
    ["south-r", "east-mid"],
    ["east-mid", "north-r"],
    ["north-l", "north-l2"],
    ["north-l", "north-mid"],
    ["north-mid", "north-r"],
    ["north-r", "north-r2"],
    ["north-l2", "n-b01"],
    ["north-mid", "n-b02"],
    ["north-r2", "n-b03"],
    ["west-mid", "n-b04"],
    ["east-mid", "n-b05"],
    ["south-l2", "n-b06"],
    ["south-mid", "n-b07"],
    ["south-r2", "n-b08"],
  ],
};

/**
 * 3rd floor: 6 food & entertainment venues (C-01..C-06); route starts at Lift/Escalator.
 */
const FLOOR_3_LAYOUT: FloorMapLayout = {
  floorNumber: 3,
  startNodeId: "lift",
  startKind: "lift",
  zones: [
    // Top wing (3 dining spaces)
    { zoneId: "C-01", x: 64, y: 50, w: 204, h: 112, doorNodeId: "n-c01", pinX: 166, pinY: 180 },
    { zoneId: "C-02", x: 298, y: 50, w: 204, h: 112, doorNodeId: "n-c02", pinX: 400, pinY: 180 },
    { zoneId: "C-03", x: 532, y: 50, w: 204, h: 112, doorNodeId: "n-c03", pinX: 634, pinY: 180 },
    // Bottom wing (Cinema, Play Zone, Book Lounge)
    { zoneId: "C-04", x: 64, y: 398, w: 224, h: 112, doorNodeId: "n-c04", pinX: 176, pinY: 386 },
    { zoneId: "C-05", x: 312, y: 398, w: 210, h: 112, doorNodeId: "n-c05", pinX: 417, pinY: 386 },
    { zoneId: "C-06", x: 546, y: 398, w: 190, h: 112, doorNodeId: "n-c06", pinX: 641, pinY: 386 },
  ],
  nodes: {
    lift: { id: "lift", x: 400, y: 318 },
    "south-mid": { id: "south-mid", x: 417, y: 382 },
    "south-l": { id: "south-l", x: 210, y: 382 },
    "south-l2": { id: "south-l2", x: 176, y: 382 },
    "south-r": { id: "south-r", x: 590, y: 382 },
    "south-r2": { id: "south-r2", x: 641, y: 382 },
    "west-mid": { id: "west-mid", x: 210, y: 280 },
    "east-mid": { id: "east-mid", x: 590, y: 280 },
    "north-l": { id: "north-l", x: 210, y: 178 },
    "north-l2": { id: "north-l2", x: 166, y: 178 },
    "north-mid": { id: "north-mid", x: 400, y: 178 },
    "north-r": { id: "north-r", x: 590, y: 178 },
    "north-r2": { id: "north-r2", x: 634, y: 178 },
    "n-c01": { id: "n-c01", x: 166, y: 162 },
    "n-c02": { id: "n-c02", x: 400, y: 162 },
    "n-c03": { id: "n-c03", x: 634, y: 162 },
    "n-c04": { id: "n-c04", x: 176, y: 398 },
    "n-c05": { id: "n-c05", x: 417, y: 398 },
    "n-c06": { id: "n-c06", x: 641, y: 398 },
  },
  edges: [
    ["lift", "south-mid"],
    ["south-mid", "south-l"],
    ["south-l", "south-l2"],
    ["south-mid", "south-r"],
    ["south-r", "south-r2"],
    ["south-l", "west-mid"],
    ["west-mid", "north-l"],
    ["south-r", "east-mid"],
    ["east-mid", "north-r"],
    ["north-l", "north-l2"],
    ["north-l", "north-mid"],
    ["north-mid", "north-r"],
    ["north-r", "north-r2"],
    ["north-l2", "n-c01"],
    ["north-mid", "n-c02"],
    ["north-r2", "n-c03"],
    ["south-l2", "n-c04"],
    ["south-mid", "n-c05"],
    ["south-r2", "n-c06"],
  ],
};

export const FLOOR_LAYOUTS: Record<number, FloorMapLayout> = {
  1: FLOOR_1_LAYOUT,
  2: FLOOR_2_LAYOUT,
  3: FLOOR_3_LAYOUT,
};

export function getFloorLayout(floorNumber: number): FloorMapLayout {
  return FLOOR_LAYOUTS[floorNumber] || FLOOR_1_LAYOUT;
}

/** Compute shortest path between two walkway/door nodes on a floor using Dijkstra's algorithm. */
export function findShortestPath(
  layout: FloorMapLayout,
  startId: string,
  endId: string
): RouteNode[] {
  const { nodes, edges } = layout;
  if (!nodes[startId] || !nodes[endId]) return [];

  const adj: Record<string, Array<{ to: string; weight: number }>> = {};
  for (const id of Object.keys(nodes)) {
    adj[id] = [];
  }
  for (const [a, b] of edges) {
    const na = nodes[a];
    const nb = nodes[b];
    if (!na || !nb) continue;
    const w = Math.hypot(na.x - nb.x, na.y - nb.y);
    adj[a].push({ to: b, weight: w });
    adj[b].push({ to: a, weight: w });
  }

  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const unvisited = new Set<string>(Object.keys(nodes));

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

    for (const edge of adj[current]) {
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
    path.unshift(nodes[cursor]);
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
  return Math.max(5, Math.round(px / 12));
}
