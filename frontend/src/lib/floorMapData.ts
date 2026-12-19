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

export interface LandmarkBadge {
  id: string;
  kind: "lift" | "escalator" | "wc" | "entrance";
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RouteNode {
  id: string;
  x: number;
  y: number;
}

export interface FloorMapLayout {
  floorNumber: number;
  startNodeIds: string[];
  startKind: "entrance" | "lift";
  zones: MapZoneRect[];
  landmarks: LandmarkBadge[];
  nodes: Record<string, RouteNode>;
  edges: Array<[string, string]>;
}

export const MAP_VIEWBOX = { width: 960, height: 640 };

/**
 * Shared realistic mall service core positions:
 * - Lift 1: West corridor (x=46..118, y=276..308)
 * - Lift 2: East corridor (x=842..914, y=276..308)
 * - Escalator: South edge of the open atrium (x=420..540, y=384..414)
 * - WC (West & East): North-West & North-East service niches (outside atrium!)
 */
const COMMON_CORE_NODES: Record<string, RouteNode> = {
  // Perimeter main promenade ring around the open central atrium
  "nw-cor": { id: "nw-cor", x: 222, y: 174 },
  "n-mid-l": { id: "n-mid-l", x: 356, y: 174 },
  "n-mid": { id: "n-mid", x: 480, y: 174 },
  "n-mid-r": { id: "n-mid-r", x: 604, y: 174 },
  "ne-cor": { id: "ne-cor", x: 738, y: 174 },

  "w-top": { id: "w-top", x: 222, y: 244 },
  "w-lift": { id: "w-lift", x: 222, y: 318 },
  "w-bot": { id: "w-bot", x: 222, y: 392 },

  "e-top": { id: "e-top", x: 738, y: 244 },
  "e-lift": { id: "e-lift", x: 738, y: 318 },
  "e-bot": { id: "e-bot", x: 738, y: 392 },

  "sw-cor": { id: "sw-cor", x: 222, y: 454 },
  "s-mid-l": { id: "s-mid-l", x: 356, y: 454 },
  "s-mid": { id: "s-mid", x: 480, y: 454 },
  "s-mid-r": { id: "s-mid-r", x: 604, y: 454 },
  "se-cor": { id: "se-cor", x: 738, y: 454 },

  // Service core anchors (outside the empty atrium)
  "lift-w": { id: "lift-w", x: 140, y: 318 },
  "lift-e": { id: "lift-e", x: 820, y: 318 },
  escalator: { id: "escalator", x: 480, y: 416 },
  entrance: { id: "entrance", x: 480, y: 582 },
};

const COMMON_CORE_EDGES: Array<[string, string]> = [
  ["nw-cor", "n-mid-l"],
  ["n-mid-l", "n-mid"],
  ["n-mid", "n-mid-r"],
  ["n-mid-r", "ne-cor"],

  ["nw-cor", "w-top"],
  ["w-top", "w-lift"],
  ["w-lift", "w-bot"],
  ["w-bot", "sw-cor"],

  ["ne-cor", "e-top"],
  ["e-top", "e-lift"],
  ["e-lift", "e-bot"],
  ["e-bot", "se-cor"],

  ["sw-cor", "s-mid-l"],
  ["s-mid-l", "s-mid"],
  ["s-mid", "s-mid-r"],
  ["s-mid-r", "se-cor"],

  ["lift-w", "w-lift"],
  ["lift-e", "e-lift"],
  ["escalator", "s-mid"],
];

const COMMON_LANDMARKS: LandmarkBadge[] = [
  { id: "lift-1", kind: "lift", label: "Lift 1", x: 48, y: 300, w: 74, h: 36 },
  { id: "lift-2", kind: "lift", label: "Lift 2", x: 838, y: 300, w: 74, h: 36 },
  { id: "escalator", kind: "escalator", label: "Eskalator", x: 422, y: 386, w: 116, h: 30 },
  { id: "wc-west", kind: "wc", label: "WC", x: 48, y: 158, w: 58, h: 28 },
  { id: "wc-east", kind: "wc", label: "WC", x: 854, y: 158, w: 58, h: 28 },
];

/**
 * 1st floor: 12 stores (A-01..A-12) around the open central atrium.
 */
const FLOOR_1_LAYOUT: FloorMapLayout = {
  floorNumber: 1,
  startNodeIds: ["entrance"],
  startKind: "entrance",
  landmarks: [
    ...COMMON_LANDMARKS,
    { id: "main-entrance", kind: "entrance", label: "Asosiy kirish", x: 414, y: 568, w: 132, h: 32 },
  ],
  zones: [
    // North wing (between NW and NE WC niches)
    { zoneId: "A-01", x: 126, y: 46, w: 164, h: 102, doorNodeId: "n-a01", pinX: 208, pinY: 168 },
    { zoneId: "A-02", x: 306, y: 46, w: 164, h: 102, doorNodeId: "n-a02", pinX: 388, pinY: 168 },
    { zoneId: "A-03", x: 490, y: 46, w: 164, h: 102, doorNodeId: "n-a03", pinX: 572, pinY: 168 },
    { zoneId: "A-04", x: 670, y: 46, w: 164, h: 102, doorNodeId: "n-a04", pinX: 752, pinY: 168 },

    // West wing (split cleanly by Lift 1!)
    { zoneId: "A-05", x: 48, y: 200, w: 146, h: 86, doorNodeId: "n-a05", pinX: 212, pinY: 243 },
    { zoneId: "A-06", x: 48, y: 350, w: 146, h: 86, doorNodeId: "n-a06", pinX: 212, pinY: 393 },

    // East wing (split cleanly by Lift 2!)
    { zoneId: "A-07", x: 766, y: 200, w: 146, h: 86, doorNodeId: "n-a07", pinX: 748, pinY: 243 },
    { zoneId: "A-08", x: 766, y: 350, w: 146, h: 86, doorNodeId: "n-a08", pinX: 748, pinY: 393 },

    // South wing (split by Main Entrance vestibule)
    { zoneId: "A-09", x: 48, y: 482, w: 164, h: 98, doorNodeId: "n-a09", pinX: 130, pinY: 468 },
    { zoneId: "A-10", x: 228, y: 482, w: 164, h: 98, doorNodeId: "n-a10", pinX: 310, pinY: 468 },
    { zoneId: "A-11", x: 568, y: 482, w: 164, h: 98, doorNodeId: "n-a11", pinX: 650, pinY: 468 },
    { zoneId: "A-12", x: 748, y: 482, w: 164, h: 98, doorNodeId: "n-a12", pinX: 830, pinY: 468 },
  ],
  nodes: {
    ...COMMON_CORE_NODES,
    "n-a01": { id: "n-a01", x: 208, y: 148 },
    "n-a02": { id: "n-a02", x: 388, y: 148 },
    "n-a03": { id: "n-a03", x: 572, y: 148 },
    "n-a04": { id: "n-a04", x: 752, y: 148 },
    "n-a05": { id: "n-a05", x: 194, y: 244 },
    "n-a06": { id: "n-a06", x: 194, y: 392 },
    "n-a07": { id: "n-a07", x: 766, y: 244 },
    "n-a08": { id: "n-a08", x: 766, y: 392 },
    "n-a09": { id: "n-a09", x: 130, y: 482 },
    "n-a10": { id: "n-a10", x: 310, y: 482 },
    "n-a11": { id: "n-a11", x: 650, y: 482 },
    "n-a12": { id: "n-a12", x: 830, y: 482 },
    "s-a09": { id: "s-a09", x: 130, y: 454 },
    "s-a10": { id: "s-a10", x: 310, y: 454 },
    "s-a11": { id: "s-a11", x: 650, y: 454 },
    "s-a12": { id: "s-a12", x: 830, y: 454 },
    "n-a01-w": { id: "n-a01-w", x: 208, y: 174 },
    "n-a02-w": { id: "n-a02-w", x: 388, y: 174 },
    "n-a03-w": { id: "n-a03-w", x: 572, y: 174 },
    "n-a04-w": { id: "n-a04-w", x: 752, y: 174 },
  },
  edges: [
    ...COMMON_CORE_EDGES,
    ["entrance", "s-mid"],
    // North doors
    ["nw-cor", "n-a01-w"],
    ["n-a01-w", "n-a01"],
    ["n-mid-l", "n-a02-w"],
    ["n-a02-w", "n-a02"],
    ["n-mid-r", "n-a03-w"],
    ["n-a03-w", "n-a03"],
    ["ne-cor", "n-a04-w"],
    ["n-a04-w", "n-a04"],
    // West & East doors
    ["w-top", "n-a05"],
    ["w-bot", "n-a06"],
    ["e-top", "n-a07"],
    ["e-bot", "n-a08"],
    // South doors
    ["sw-cor", "s-a09"],
    ["s-a09", "n-a09"],
    ["s-mid-l", "s-a10"],
    ["s-a10", "n-a10"],
    ["s-mid-r", "s-a11"],
    ["s-a11", "n-a11"],
    ["se-cor", "s-a12"],
    ["s-a12", "n-a12"],
  ],
};

/**
 * 2nd floor: 8 boutique stores (B-01..B-08) around the open central atrium.
 * Route automatically starts from the NEAREST of Lift 1, Lift 2, or Escalator.
 */
const FLOOR_2_LAYOUT: FloorMapLayout = {
  floorNumber: 2,
  startNodeIds: ["lift-w", "lift-e", "escalator"],
  startKind: "lift",
  landmarks: [...COMMON_LANDMARKS],
  zones: [
    // North wing (3 wide boutiques)
    { zoneId: "B-01", x: 126, y: 46, w: 222, h: 102, doorNodeId: "n-b01", pinX: 237, pinY: 168 },
    { zoneId: "B-02", x: 369, y: 46, w: 222, h: 102, doorNodeId: "n-b02", pinX: 480, pinY: 168 },
    { zoneId: "B-03", x: 612, y: 46, w: 222, h: 102, doorNodeId: "n-b03", pinX: 723, pinY: 168 },

    // Side anchor boutiques (below Lift 1 / Lift 2 on opposite wings)
    { zoneId: "B-04", x: 48, y: 200, w: 146, h: 86, doorNodeId: "n-b04", pinX: 212, pinY: 243 },
    { zoneId: "B-05", x: 766, y: 200, w: 146, h: 86, doorNodeId: "n-b05", pinX: 748, pinY: 243 },

    // South wing (3 wide boutiques)
    { zoneId: "B-06", x: 126, y: 482, w: 222, h: 98, doorNodeId: "n-b06", pinX: 237, pinY: 468 },
    { zoneId: "B-07", x: 369, y: 482, w: 222, h: 98, doorNodeId: "n-b07", pinX: 480, pinY: 468 },
    { zoneId: "B-08", x: 612, y: 482, w: 222, h: 98, doorNodeId: "n-b08", pinX: 723, pinY: 468 },
  ],
  nodes: {
    ...COMMON_CORE_NODES,
    "n-b01": { id: "n-b01", x: 237, y: 148 },
    "n-b02": { id: "n-b02", x: 480, y: 148 },
    "n-b03": { id: "n-b03", x: 723, y: 148 },
    "n-b04": { id: "n-b04", x: 194, y: 244 },
    "n-b05": { id: "n-b05", x: 766, y: 244 },
    "n-b06": { id: "n-b06", x: 237, y: 482 },
    "n-b07": { id: "n-b07", x: 480, y: 482 },
    "n-b08": { id: "n-b08", x: 723, y: 482 },
    "w-b01": { id: "w-b01", x: 237, y: 174 },
    "w-b03": { id: "w-b03", x: 723, y: 174 },
    "w-b06": { id: "w-b06", x: 237, y: 454 },
    "w-b08": { id: "w-b08", x: 723, y: 454 },
  },
  edges: [
    ...COMMON_CORE_EDGES,
    ["nw-cor", "w-b01"],
    ["w-b01", "n-b01"],
    ["n-mid", "n-b02"],
    ["ne-cor", "w-b03"],
    ["w-b03", "n-b03"],
    ["w-top", "n-b04"],
    ["e-top", "n-b05"],
    ["sw-cor", "w-b06"],
    ["w-b06", "n-b06"],
    ["s-mid", "n-b07"],
    ["se-cor", "w-b08"],
    ["w-b08", "n-b08"],
  ],
};

/**
 * 3rd floor: 6 dining & entertainment venues (C-01..C-06) around the open central atrium.
 */
const FLOOR_3_LAYOUT: FloorMapLayout = {
  floorNumber: 3,
  startNodeIds: ["lift-w", "lift-e", "escalator"],
  startKind: "lift",
  landmarks: [...COMMON_LANDMARKS],
  zones: [
    // North wing (3 restaurants)
    { zoneId: "C-01", x: 126, y: 46, w: 222, h: 108, doorNodeId: "n-c01", pinX: 237, pinY: 172 },
    { zoneId: "C-02", x: 369, y: 46, w: 222, h: 108, doorNodeId: "n-c02", pinX: 480, pinY: 172 },
    { zoneId: "C-03", x: 612, y: 46, w: 222, h: 108, doorNodeId: "n-c03", pinX: 723, pinY: 172 },

    // South wing (Cinema, Play Zone, Book Lounge)
    { zoneId: "C-04", x: 126, y: 478, w: 236, h: 106, doorNodeId: "n-c04", pinX: 244, pinY: 466 },
    { zoneId: "C-05", x: 378, y: 478, w: 214, h: 106, doorNodeId: "n-c05", pinX: 485, pinY: 466 },
    { zoneId: "C-06", x: 608, y: 478, w: 226, h: 106, doorNodeId: "n-c06", pinX: 721, pinY: 466 },
  ],
  nodes: {
    ...COMMON_CORE_NODES,
    "n-c01": { id: "n-c01", x: 237, y: 154 },
    "n-c02": { id: "n-c02", x: 480, y: 154 },
    "n-c03": { id: "n-c03", x: 723, y: 154 },
    "n-c04": { id: "n-c04", x: 244, y: 478 },
    "n-c05": { id: "n-c05", x: 485, y: 478 },
    "n-c06": { id: "n-c06", x: 721, y: 478 },
    "w-c01": { id: "w-c01", x: 237, y: 174 },
    "w-c03": { id: "w-c03", x: 723, y: 174 },
    "w-c04": { id: "w-c04", x: 244, y: 454 },
    "w-c06": { id: "w-c06", x: 721, y: 454 },
  },
  edges: [
    ...COMMON_CORE_EDGES,
    ["nw-cor", "w-c01"],
    ["w-c01", "n-c01"],
    ["n-mid", "n-c02"],
    ["ne-cor", "w-c03"],
    ["w-c03", "n-c03"],
    ["sw-cor", "w-c04"],
    ["w-c04", "n-c04"],
    ["s-mid", "n-c05"],
    ["se-cor", "w-c06"],
    ["w-c06", "n-c06"],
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

function dijkstraPath(
  layout: FloorMapLayout,
  startId: string,
  endId: string
): { path: RouteNode[]; length: number } {
  const { nodes, edges } = layout;
  if (!nodes[startId] || !nodes[endId]) return { path: [], length: Infinity };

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
  if (path.length === 0 || path[0].id !== startId) {
    return { path: [], length: Infinity };
  }
  return { path, length: dist[endId] };
}

/** Find the shortest path from a specific start node (e.g. QR `?from=lift-e`), or nearest allowed start. */
export function findNearestShortestPath(
  layout: FloorMapLayout,
  endId: string,
  forcedStartId?: string
): RouteNode[] {
  if (forcedStartId && layout.nodes[forcedStartId]) {
    return dijkstraPath(layout, forcedStartId, endId).path;
  }
  let bestPath: RouteNode[] = [];
  let bestLen = Infinity;
  for (const startId of layout.startNodeIds) {
    const res = dijkstraPath(layout, startId, endId);
    if (res.length < bestLen) {
      bestLen = res.length;
      bestPath = res.path;
    }
  }
  return bestPath;
}

export function pathToSvgPoints(path: RouteNode[]): string {
  return path.map((p) => `${p.x},${p.y}`).join(" ");
}

export function pathDistanceMeters(path: RouteNode[]): number {
  let px = 0;
  for (let i = 1; i < path.length; i++) {
    px += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
  }
  // Approximate scale for the larger realistic mall floorplate
  return Math.max(5, Math.round(px / 10));
}
