"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Building2, Maximize2, Minimize2, RotateCcw, Square, Video } from "lucide-react";
import type { Store } from "@/lib/api";
import { BOUTIQUE_MODELS, resolveBoutiqueModel } from "@/lib/boutique3d";
import { buildMallExterior } from "@/lib/mallExterior3d";
import {
  FLOOR_LAYOUTS,
  MAP_VIEWBOX,
  findNearestShortestPath,
  getFloorLayout,
} from "@/lib/floorMapData";
import { useLanguage } from "./LanguageProvider";

interface MallMap3DProps {
  stores: Store[];
  /** 0 = full 3-floor building, 1/2/3 = focused floor cutaway */
  activeFloor: number;
  selectedZoneId: string;
  showRoute: boolean;
  startNodeId?: string;
  onSelectStore: (floorNumber: number, zoneId: string) => void;
}

const SCALE = 0.04; // 960px -> 38.4 world units, 640px -> 25.6 world units
const FLOOR_HEIGHT = 4.6;
const STORE_HEIGHT = 2.65;

interface CachedTemplate {
  scene: THREE.Group;
  size: THREE.Vector3;
  minY: number;
}

// Module-level cache so switching floors or re-selecting stores never re-downloads GLBs
const templateCache = new Map<string, CachedTemplate>();
let preloadPromise: Promise<void> | null = null;

function preloadTemplates(): Promise<void> {
  if (preloadPromise) return preloadPromise;
  const loader = new GLTFLoader();
  const urls = Array.from(new Set(Object.values(BOUTIQUE_MODELS).map((m) => m.modelUrl)));
  preloadPromise = Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve) => {
          if (templateCache.has(url)) {
            resolve();
            return;
          }
          loader.load(
            url,
            (gltf) => {
              const root = gltf.scene;
              const box = new THREE.Box3().setFromObject(root);
              const size = box.getSize(new THREE.Vector3());
              templateCache.set(url, { scene: root, size, minY: box.min.y });
              resolve();
            },
            undefined,
            () => resolve() // gracefully skip if one model fails
          );
        })
    )
  ).then(() => undefined);
  return preloadPromise;
}

function toWorldX(svgX: number): number {
  return (svgX - MAP_VIEWBOX.width / 2) * SCALE;
}

function toWorldZ(svgY: number): number {
  return (svgY - MAP_VIEWBOX.height / 2) * SCALE;
}

/**
 * Determine which direction a store's glass storefront should face
 * so its open front always looks inward toward the atrium / corridor.
 */
function getStoreFrontRotationY(zoneCenterX: number, zoneCenterY: number): number {
  const cx = MAP_VIEWBOX.width / 2;
  const cy = MAP_VIEWBOX.height / 2;
  const dx = zoneCenterX - cx;
  const dy = zoneCenterY - cy;

  // Compare normalized distance from atrium center
  const normX = Math.abs(dx) / (MAP_VIEWBOX.width * 0.5);
  const normY = Math.abs(dy) / (MAP_VIEWBOX.height * 0.5);

  if (normX > normY * 1.15) {
    // Side wings face inward horizontally
    return dx < 0 ? Math.PI / 2 : -Math.PI / 2;
  }
  // Top rows face +Z (south, 0), bottom rows face -Z (north, PI)
  return dy < 0 ? 0 : Math.PI;
}

function createTextSprite(text: string, bg: string, color: string): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(8, 10, 240, 44, 22);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.font = "600 22px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 33, 212);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: texture, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(4.6, 1.15, 1);
  return sprite;
}

function createFasciaSignTexture(title: string, bgColor: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 88;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const upper = title.toUpperCase();
    const fontSize = upper.length > 14 ? 32 : upper.length > 10 ? 38 : 44;
    ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#FCF5E8";
    ctx.fillText(upper, canvas.width / 2, canvas.height / 2 + 2, canvas.width - 28);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Detailed panoramic glass elevator shaft with steel frame + animated cabin.
 */
function buildElevatorShaft(
  x: number,
  z: number,
  label: string,
  totalFloors: number,
  dimmed: boolean,
  facingRotY: number
): { group: THREE.Group; cabin: THREE.Group } {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = facingRotY;

  const shaftW = 2.6;
  const shaftD = 1.9;
  const totalH = FLOOR_HEIGHT * totalFloors + 0.55;

  const frameMat = new THREE.MeshStandardMaterial({
    color: "#1A212F",
    roughness: 0.32,
    metalness: 0.72,
    transparent: dimmed,
    opacity: dimmed ? 0.35 : 1,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: "#DCE8F4",
    transparent: true,
    opacity: dimmed ? 0.12 : 0.24,
    roughness: 0.08,
    metalness: 0.15,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Transparent glass enclosure
  const glassBox = new THREE.Mesh(new THREE.BoxGeometry(shaftW, totalH, shaftD), glassMat);
  glassBox.position.y = totalH / 2 - 0.15;
  group.add(glassBox);

  // 4 steel corner mullions
  const corners = [
    [-shaftW / 2, -shaftD / 2],
    [shaftW / 2, -shaftD / 2],
    [-shaftW / 2, shaftD / 2],
    [shaftW / 2, shaftD / 2],
  ];
  for (const [cx, cz] of corners) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.11, totalH + 0.1, 0.11), frameMat);
    col.position.set(cx, totalH / 2 - 0.15, cz);
    group.add(col);
  }

  // Horizontal steel collar rings at every floor level + top crown
  for (let f = 0; f <= totalFloors; f++) {
    const fy = f * FLOOR_HEIGHT + (f === totalFloors ? 0.38 : 0.0);
    const ring = new THREE.Mesh(
      new THREE.BoxGeometry(shaftW + 0.16, 0.14, shaftD + 0.16),
      frameMat
    );
    ring.position.y = fy;
    group.add(ring);
  }

  // Center hoist cable
  const cableMat = new THREE.MeshStandardMaterial({ color: "#64748B", metalness: 0.8, roughness: 0.3 });
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, totalH, 8), cableMat);
  cable.position.set(0, totalH / 2, -shaftD * 0.28);
  group.add(cable);

  // Animated cabin car (local +Z faces inward toward the atrium)
  const cabin = new THREE.Group();
  const cabBody = new THREE.Mesh(
    new THREE.BoxGeometry(shaftW - 0.38, 2.25, shaftD - 0.38),
    new THREE.MeshStandardMaterial({ color: "#95594A", roughness: 0.35, metalness: 0.42 })
  );
  cabBody.position.y = 1.15;
  cabin.add(cabBody);

  // Twin sliding glass/brushed-steel elevator doors clearly on the +Z front face
  const doorMat = new THREE.MeshStandardMaterial({
    color: "#E8EEF5",
    roughness: 0.16,
    metalness: 0.68,
  });
  const doorW = (shaftW - 0.68) / 2 - 0.03;
  const frontZ = (shaftD - 0.38) / 2 + 0.025;
  const doorLeft = new THREE.Mesh(new THREE.BoxGeometry(doorW, 1.98, 0.04), doorMat);
  doorLeft.position.set(-doorW / 2 - 0.02, 1.05, frontZ);
  const doorRight = new THREE.Mesh(new THREE.BoxGeometry(doorW, 1.98, 0.04), doorMat);
  doorRight.position.set(doorW / 2 + 0.02, 1.05, frontZ);
  cabin.add(doorLeft, doorRight);

  // Dark door frame surround + thin center seam
  const doorFrameMat = new THREE.MeshStandardMaterial({ color: "#1A212F", roughness: 0.4, metalness: 0.5 });
  const doorTop = new THREE.Mesh(new THREE.BoxGeometry(shaftW - 0.56, 0.09, 0.07), doorFrameMat);
  doorTop.position.set(0, 2.08, frontZ);
  cabin.add(doorTop);

  const cabGlow = new THREE.Mesh(
    new THREE.BoxGeometry(shaftW - 0.56, 0.09, shaftD - 0.56),
    new THREE.MeshStandardMaterial({
      color: "#FFF4E0",
      emissive: "#FFDDA8",
      emissiveIntensity: 1.6,
    })
  );
  cabGlow.position.y = 2.30;
  cabin.add(cabGlow);

  cabin.position.y = 0.2;
  group.add(cabin);

  // Label badge
  const badge = createTextSprite(label, "#1A212F", "#FFFFFF");
  badge.scale.set(3.2, 0.8, 1);
  badge.position.set(0, totalH + 0.9, 0);
  group.add(badge);

  return { group, cabin };
}

/**
 * Detailed stepped escalator with brushed steel trusses, glass balustrades, and dark handrails.
 */
function buildEscalator(
  x: number,
  baseY: number,
  z: number,
  direction: 1 | -1,
  mode: "up" | "down" = "up"
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, baseY, z);

  const run = 10.8; // spans flush to atrium edges (-6.72 to +6.72) with gentle 23° luxury mall slope
  const rise = FLOOR_HEIGHT;
  const width = 1.10;
  const stepCount = 24;
  const length = Math.hypot(run, rise);
  const angle = Math.atan2(rise, run) * direction;

  const trussMat = new THREE.MeshStandardMaterial({
    color: "#334155",
    roughness: 0.35,
    metalness: 0.78,
  });
  const stepMat = new THREE.MeshStandardMaterial({
    color: "#94A3B8",
    roughness: 0.42,
    metalness: 0.6,
  });
  const plateMat = new THREE.MeshStandardMaterial({
    color: "#475569",
    roughness: 0.35,
    metalness: 0.72,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: "#111827",
    roughness: 0.5,
    metalness: 0.2,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: "#DCE8F4",
    transparent: true,
    opacity: 0.36,
    roughness: 0.08,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: "#FDE68A",
    emissive: "#F59E0B",
    emissiveIntensity: 0.9,
  });

  // Main diagonal steel support truss
  const truss = new THREE.Mesh(new THREE.BoxGeometry(length, 0.36, width), trussMat);
  truss.position.set(0, rise / 2 - 0.14, 0);
  truss.rotation.z = angle;
  truss.castShadow = true;
  group.add(truss);

  // Horizontal brushed-steel bottom & top landing plates flush with the solid floor slabs (±6.72)
  const plateLen = 1.56;
  const botPlate = new THREE.Mesh(new THREE.BoxGeometry(plateLen, 0.14, width + 0.12), plateMat);
  botPlate.position.set((-run / 2 - plateLen / 2 + 0.12) * direction, 0.03, 0);
  const topPlate = new THREE.Mesh(new THREE.BoxGeometry(plateLen, 0.14, width + 0.12), plateMat);
  topPlate.position.set((run / 2 + plateLen / 2 - 0.12) * direction, rise - 0.03, 0);
  group.add(botPlate, topPlate);

  // Individual horizontal ribbed steps
  const stepGeo = new THREE.BoxGeometry((run / stepCount) * 0.96, 0.10, width - 0.20);
  for (let i = 0; i <= stepCount; i++) {
    const t = i / stepCount - 0.5;
    const sx = t * run * direction;
    const sy = (i / stepCount) * rise;
    const step = new THREE.Mesh(stepGeo, stepMat);
    step.position.set(sx, sy + 0.06, 0);
    group.add(step);
  }

  // Left & right glass balustrades + black handrails + subtle LED trim
  for (const side of [-1, 1]) {
    const sz = side * (width / 2 - 0.04);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(length, 0.68, 0.04), glassMat);
    panel.position.set(0, rise / 2 + 0.36, sz);
    panel.rotation.z = angle;
    group.add(panel);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(length + 0.24, 0.08, 0.09), railMat);
    rail.position.set(0, rise / 2 + 0.72, sz);
    rail.rotation.z = angle;
    group.add(rail);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(length, 0.035, 0.035), ledMat);
    strip.position.set(0, rise / 2 + 0.06, sz * 0.85);
    strip.rotation.z = angle;
    group.add(strip);
  }

  // Subtle UP (emerald) / DOWN (copper-amber) entry indicator bars flush at landing edges
  const dirMat = new THREE.MeshStandardMaterial({
    color: mode === "up" ? "#10B981" : "#D97706",
    emissive: mode === "up" ? "#059669" : "#B45309",
    emissiveIntensity: 0.9,
  });
  const botIndicator = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, width * 0.68), dirMat);
  botIndicator.position.set((-run / 2 - plateLen + 0.34) * direction, 0.11, 0);
  const topIndicator = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, width * 0.68), dirMat);
  topIndicator.position.set((run / 2 + plateLen - 0.34) * direction, rise + 0.05, 0);
  group.add(botIndicator, topIndicator);

  return group;
}

export function MallMap3D({
  stores,
  activeFloor,
  selectedZoneId,
  showRoute,
  startNodeId,
  onSelectStore,
}: MallMap3DProps) {
  const { lang } = useLanguage();
  const ru = lang === "ru";

  const [modelsReady, setModelsReady] = useState(templateCache.size > 0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showExterior, setShowExterior] = useState(true);
  const [isDroneActive, setIsDroneActive] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const droneActiveRef = useRef(false);
  const droneTimeRef = useRef(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const onSelectRef = useRef(onSelectStore);
  onSelectRef.current = onSelectStore;

  const stopRecording = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stop();
    }
    setIsRecording(false);
  };

  const toggleDrone = () => {
    setIsDroneActive((prev) => {
      const next = !prev;
      droneActiveRef.current = next;
      if (next) droneTimeRef.current = 0;
      if (!next && mediaRecorderRef.current?.state === "recording") {
        stopRecording();
      }
      return next;
    });
  };

  const DRONE_DURATION = activeFloor === 0 && showExterior ? 26 : 16;

  const startDroneAndRecord = () => {
    if (isRecording) {
      stopRecording();
      return;
    }
    const renderer = rendererRef.current;
    if (!renderer || typeof MediaRecorder === "undefined") return;

    const canvas = renderer.domElement;
    if (!("captureStream" in canvas)) return;

    // Ensure smooth drone flight starts automatically from the beginning
    droneTimeRef.current = 0;
    droneActiveRef.current = true;
    setIsDroneActive(true);

    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 6_000_000,
      });

      recordedChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `poytaxt-mall-${activeFloor === 0 ? (showExterior ? "fpv-tour" : "interior") : `floor-${activeFloor}`}-drone.webm`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);

      let elapsed = 0;
      recordTimerRef.current = window.setInterval(() => {
        elapsed += 1;
        setRecordSeconds(elapsed);
        if (elapsed >= DRONE_DURATION) {
          stopRecording();
        }
      }, 1000);
    } catch {
      setIsRecording(false);
    }
  };

  useEffect(() => {
    return () => {
      if (recordTimerRef.current !== null) window.clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    const el = wrapperRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  // Preload all 6 Blender GLB boutique templates once
  useEffect(() => {
    let alive = true;
    preloadTemplates().then(() => {
      if (alive) setModelsReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const resetCamera = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    if (activeFloor === 0) {
      if (showExterior) {
        cameraRef.current.position.set(32, 23, 44);
        controlsRef.current.target.set(0, 5.2, 2.5);
      } else {
        cameraRef.current.position.set(30, 24, 36);
        controlsRef.current.target.set(0, 4.6, 0);
      }
    } else {
      const y = (activeFloor - 1) * FLOOR_HEIGHT;
      cameraRef.current.position.set(0, y + 25, 22);
      controlsRef.current.target.set(0, y + 1.0, 0);
    }
    controlsRef.current.update();
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 520;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#F3ECE8");
    scene.fog = new THREE.Fog("#F3ECE8", 65, 130);

    // Camera (tight near plane so close-up boutique inspection never clips)
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.15, 240);
    if (activeFloor === 0) {
      if (showExterior) {
        camera.position.set(32, 23, 44);
      } else {
        camera.position.set(30, 24, 36);
      }
    } else {
      const y = (activeFloor - 1) * FLOOR_HEIGHT;
      camera.position.set(0, y + 25, 22);
    }
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // OrbitControls — allow zooming all the way into individual boutiques
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.5;
    controls.maxDistance = 85;
    controls.maxPolarAngle = Math.PI / 2.02;
    controls.target.set(
      0,
      activeFloor === 0 ? (showExterior ? 5.2 : 4.6) : (activeFloor - 1) * FLOOR_HEIGHT + 1.0,
      activeFloor === 0 && showExterior ? 2.5 : 0
    );
    controls.update();
    controlsRef.current = controls;

    // Sunlit architectural lighting
    const hemi = new THREE.HemisphereLight("#FFFBF8", "#D7C9C0", 1.25);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight("#FFF5EB", 1.45);
    sun.position.set(24, 42, 24);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -30;
    sun.shadow.camera.right = 30;
    sun.shadow.camera.top = 26;
    sun.shadow.camera.bottom = -26;
    scene.add(sun);

    const fill = new THREE.DirectionalLight("#D6E0EE", 0.55);
    fill.position.set(-22, 16, -18);
    scene.add(fill);

    // Ground plinth
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(44, 44, 0.4, 48),
      new THREE.MeshStandardMaterial({ color: "#E8DDD7", roughness: 0.95 })
    );
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    scene.add(ground);

    // Map stores by zone_id
    const storeByZone = new Map<string, Store>();
    for (const s of stores) {
      storeByZone.set(s.zone_id.toUpperCase(), s);
    }

    const clickableMeshes: THREE.Mesh[] = [];
    const elevatorCabins: Array<{ cabin: THREE.Group; phase: number }> = [];
    const createdTextures: THREE.Texture[] = [];

    // Detailed panoramic glass elevators (doors rotated inward toward atrium)
    const liftSpecs = [
      { x: toWorldX(85), z: toWorldZ(318), label: "Lift 1", phase: 0, facingRotY: Math.PI / 2 },
      { x: toWorldX(875), z: toWorldZ(318), label: "Lift 2", phase: Math.PI, facingRotY: -Math.PI / 2 },
    ];
    for (const lp of liftSpecs) {
      const { group, cabin } = buildElevatorShaft(
        lp.x,
        lp.z,
        lp.label,
        3,
        activeFloor !== 0,
        lp.facingRotY
      );
      scene.add(group);
      elevatorCabins.push({ cabin, phase: lp.phase });
    }

    // Atrium dimensions (expanded open void so escalators leave a wide, sunlit central atrium!)
    const plateW = 920 * SCALE;
    const plateD = 604 * SCALE;
    const atriumW = 336 * SCALE; // 13.44 -> X from -6.72 to +6.72
    const atriumD = 216 * SCALE; // 8.64 -> Z from -4.32 to +4.32

    // Two FULL twin-lane escalator pairs (UP + DOWN) tucked cleanly near the South & North edges:
    // Leaves a generous open sunlit atrium space (~3.4m wide) right down the center!
    // Pair 1 (Floor 1 <-> 2): South bank centered at z = +2.85
    // Pair 2 (Floor 2 <-> 3): North bank centered at z = -2.85
    const escPairCenterZ: Record<number, number> = { 1: 2.85, 2: -2.85 };
    const escRun = 10.8;
    const escHalfRun = escRun / 2; // 5.4

    for (let fl = 1; fl <= 2; fl++) {
      if (activeFloor !== 0 && fl >= activeFloor) continue;
      const cz = escPairCenterZ[fl];
      const dir: 1 | -1 = fl === 1 ? 1 : -1;
      const baseY = (fl - 1) * FLOOR_HEIGHT;
      // UP escalator
      scene.add(buildEscalator(0, baseY, cz + 0.60, dir, "up"));
      // DOWN escalator paired cleanly right beside it
      scene.add(buildEscalator(0, baseY, cz - 0.60, dir, "down"));
    }

    // Render all 3 floors (cutaway hides upper floors cleanly)
    for (const floorNum of [1, 2, 3]) {
      const layout = FLOOR_LAYOUTS[floorNum];
      const baseY = (floorNum - 1) * FLOOR_HEIGHT;
      const isHiddenAbove = activeFloor !== 0 && floorNum > activeFloor;
      const isFocused = activeFloor === 0 || floorNum === activeFloor;
      if (isHiddenAbove) continue; // cleanly reveal interior when focusing a lower floor!

      const floorOpacity = isFocused ? 1.0 : 0.42;

      const group = new THREE.Group();
      group.position.y = baseY;
      scene.add(group);

      // Floor slab material
      const slabMat = new THREE.MeshStandardMaterial({
        color: "#F7F2F0",
        roughness: 0.88,
        transparent: floorOpacity < 1,
        opacity: floorOpacity,
      });

      if (floorNum === 1) {
        // Ground floor is solid with a subtle marble atrium centerpiece inlay
        const slab = new THREE.Mesh(new THREE.BoxGeometry(plateW, 0.26, plateD), slabMat);
        slab.position.y = -0.13;
        slab.receiveShadow = true;
        group.add(slab);

        const inlay = new THREE.Mesh(
          new THREE.BoxGeometry(atriumW, 0.04, atriumD),
          new THREE.MeshStandardMaterial({
            color: "#E8E0DA",
            roughness: 0.42,
            metalness: 0.05,
          })
        );
        inlay.position.set(0, 0.01, 0);
        inlay.receiveShadow = true;
        group.add(inlay);
      } else {
        // Floors 2 & 3: TRUE open central atrium hole built from 4 perimeter slab strips
        const sideW = (plateW - atriumW) / 2;
        const topBotD = (plateD - atriumD) / 2;

        const northSlab = new THREE.Mesh(new THREE.BoxGeometry(plateW, 0.26, topBotD), slabMat);
        northSlab.position.set(0, -0.13, -(atriumD / 2 + topBotD / 2));
        northSlab.receiveShadow = true;

        const southSlab = new THREE.Mesh(new THREE.BoxGeometry(plateW, 0.26, topBotD), slabMat);
        southSlab.position.set(0, -0.13, atriumD / 2 + topBotD / 2);
        southSlab.receiveShadow = true;

        const westSlab = new THREE.Mesh(new THREE.BoxGeometry(sideW, 0.26, atriumD), slabMat);
        westSlab.position.set(-(atriumW / 2 + sideW / 2), -0.13, 0);
        westSlab.receiveShadow = true;

        const eastSlab = new THREE.Mesh(new THREE.BoxGeometry(sideW, 0.26, atriumD), slabMat);
        eastSlab.position.set(atriumW / 2 + sideW / 2, -0.13, 0);
        eastSlab.receiveShadow = true;

        group.add(northSlab, southSlab, westSlab, eastSlab);

        // Glass atrium balustrade around all 4 sides — leaving an open gap at the escalator exit!
        const railCapMat = new THREE.MeshStandardMaterial({
          color: "#95594A",
          roughness: 0.38,
          metalness: 0.55,
        });
        const railGlassMat = new THREE.MeshStandardMaterial({
          color: "#DCE8F4",
          transparent: true,
          opacity: 0.30,
          roughness: 0.08,
          depthWrite: false,
          side: THREE.DoubleSide,
        });

        // Helper for a balustrade segment along X or Z
        const addRailX = (x1: number, x2: number, z: number) => {
          const len = Math.abs(x2 - x1);
          if (len < 0.2) return;
          const cx = (x1 + x2) / 2;
          const glass = new THREE.Mesh(new THREE.BoxGeometry(len, 0.62, 0.04), railGlassMat);
          glass.position.set(cx, 0.31, z);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(len, 0.07, 0.09), railCapMat);
          cap.position.set(cx, 0.64, z);
          group.add(glass, cap);
        };

        const addRailZ = (z1: number, z2: number, x: number) => {
          const len = Math.abs(z2 - z1);
          if (len < 0.2) return;
          const cz = (z1 + z2) / 2;
          const glass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.62, len), railGlassMat);
          glass.position.set(x, 0.31, cz);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, len), railCapMat);
          cap.position.set(x, 0.64, cz);
          group.add(glass, cap);
        };

        // North & South full edges
        addRailX(-atriumW / 2, atriumW / 2, -atriumD / 2);
        addRailX(-atriumW / 2, atriumW / 2, atriumD / 2);

        // Helper to draw a vertical balustrade segment along Z tightly hugging escalator outer handrails
        const addRailZWithGaps = (x: number, gapCenters: number[]) => {
          const gapHalf = 1.24; // exact tight fit around two 1.10m lanes spaced 1.20m apart — zero fall gap!
          const sorted = [...gapCenters].sort((a, b) => a - b);
          let cursor = -atriumD / 2;
          for (const g of sorted) {
            const gStart = Math.max(cursor, g - gapHalf);
            if (gStart - cursor > 0.1) addRailZ(cursor, gStart, x);
            cursor = Math.min(atriumD / 2, g + gapHalf);
          }
          if (atriumD / 2 - cursor > 0.1) addRailZ(cursor, atriumD / 2, x);
        };

        // North & South edges are already closed by addRailX above.
        if (floorNum === 2) {
          // Floor 2: West edge 100% closed guardrail; East edge opens ONLY at escalator mouths
          addRailZWithGaps(-atriumW / 2, []);
          addRailZWithGaps(atriumW / 2, [escPairCenterZ[1], escPairCenterZ[2]]);
        } else {
          // Floor 3: East edge 100% closed guardrail; West edge opens ONLY at Pair 2 exit
          addRailZWithGaps(-atriumW / 2, [escPairCenterZ[2]]);
          addRailZWithGaps(atriumW / 2, []);
        }
      }

      // Store slots — assemble real Blender GLB boutiques!
      for (const zone of layout.zones) {
        const store = storeByZone.get(zone.zoneId.toUpperCase());
        const isSelected =
          zone.zoneId.toUpperCase() === selectedZoneId.toUpperCase() &&
          (activeFloor === 0 || floorNum === activeFloor);
        const hasPromo = (store?.active_promo_count || 0) > 0;

        const w = zone.w * SCALE;
        const d = zone.h * SCALE;
        const x = toWorldX(zone.x + zone.w / 2);
        const z = toWorldZ(zone.y + zone.h / 2);
        const rotY = getStoreFrontRotationY(zone.x + zone.w / 2, zone.y + zone.h / 2);

        const modelInfo = store
          ? resolveBoutiqueModel(store.slug, store.category.slug)
          : null;
        const cached = modelInfo ? templateCache.get(modelInfo.modelUrl) : undefined;

        if (cached && store && isFocused) {
          // Place the real cloned Blender GLB boutique scaled neatly to the zone slot
          const instance = cached.scene.clone(true);
          const rotGroup = new THREE.Group();
          rotGroup.position.set(x, 0, z);
          rotGroup.rotation.y = rotY;

          const rotatedXZ = Math.abs(Math.sin(rotY)) > 0.5;
          const slotW = (rotatedXZ ? d : w) * 0.94;
          const slotD = (rotatedXZ ? w : d) * 0.92;

          const sx = slotW / Math.max(cached.size.x, 0.1);
          const sz = slotD / Math.max(cached.size.z, 0.1);
          const sy = STORE_HEIGHT / Math.max(cached.size.y, 0.1);
          instance.scale.set(sx, sy, sz);
          instance.position.y = -cached.minY * sy;

          // Replace original Sign_* text with this store's own name flush on the fascia
          if (!modelInfo?.isCustom) {
            instance.traverse((child) => {
              if (child.name.startsWith("Sign_")) {
                const sBox = new THREE.Box3().setFromObject(child);
                const sCenter = sBox.getCenter(new THREE.Vector3());
                const signY = (sCenter.y - cached.minY) * sy;
                child.visible = false;

                const tex = createFasciaSignTexture(
                  store.name,
                  modelInfo?.fasciaColor || "#1A212F"
                );
                createdTextures.push(tex);
                const plaque = new THREE.Mesh(
                  new THREE.PlaneGeometry(slotW * 0.72, 0.34),
                  new THREE.MeshBasicMaterial({ map: tex })
                );
                plaque.position.set(0, signY, slotD / 2 + 0.045);
                rotGroup.add(plaque);
              }
            });
          }

          rotGroup.add(instance);
          group.add(rotGroup);
        } else {
          // Fallback clay placeholder (while GLBs preload or for dimmed lower floors)
          const bodyMat = new THREE.MeshStandardMaterial({
            color: isSelected ? "#95594A" : "#FFFFFF",
            roughness: 0.72,
            transparent: floorOpacity < 1,
            opacity: floorOpacity,
          });
          const fallbackBox = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, STORE_HEIGHT, d * 0.92), bodyMat);
          fallbackBox.position.set(x, STORE_HEIGHT / 2, z);
          fallbackBox.castShadow = isFocused;
          fallbackBox.receiveShadow = isFocused;
          group.add(fallbackBox);
        }

        // Invisible click hitbox matching the exact zone footprint
        const hitMesh = new THREE.Mesh(
          new THREE.BoxGeometry(w, STORE_HEIGHT + 0.1, d),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitMesh.position.set(x, STORE_HEIGHT / 2, z);
        hitMesh.userData = { floorNumber: floorNum, zoneId: zone.zoneId };
        group.add(hitMesh);
        clickableMeshes.push(hitMesh);

        // Selection highlight frame around the active store
        if (isSelected) {
          const highlight = new THREE.Mesh(
            new THREE.BoxGeometry(w + 0.18, 0.14, d + 0.18),
            new THREE.MeshStandardMaterial({
              color: "#95594A",
              emissive: "#95594A",
              emissiveIntensity: 0.5,
            })
          );
          highlight.position.set(x, 0.08, z);
          group.add(highlight);
        }

        // Promo glowing dot above store
        if (hasPromo) {
          const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.28, 16, 16),
            new THREE.MeshStandardMaterial({
              color: isSelected ? "#FFFFFF" : "#BC7D6B",
              emissive: "#95594A",
              emissiveIntensity: 0.55,
            })
          );
          dot.position.set(x + w / 2 - 0.5, STORE_HEIGHT + 0.52, z - d / 2 + 0.5);
          group.add(dot);
        }

        // Floating store label for selected store
        if (isSelected && store) {
          const sprite = createTextSprite(store.name, "#1A212F", "#FFFFFF");
          sprite.position.set(x, STORE_HEIGHT + 1.5, z);
          group.add(sprite);
        }
      }

      // Main entrance awning on floor 1 (hidden when full exterior facade is active to avoid duplicate awnings)
      if (floorNum === 1 && !(activeFloor === 0 && showExterior)) {
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(5.6, 0.35, 1.8),
          new THREE.MeshStandardMaterial({ color: "#1A212F", roughness: 0.5 })
        );
        awning.position.set(toWorldX(480), 1.4, toWorldZ(590));
        group.add(awning);
        const entSprite = createTextSprite(
          ru ? "Главный вход" : "Asosiy kirish",
          "#1A212F",
          "#FFFFFF"
        );
        entSprite.scale.set(4.2, 1.0, 1);
        entSprite.position.set(toWorldX(480), 2.6, toWorldZ(592));
        group.add(entSprite);
      }
    }

    // Optional architectural exterior shell (POYTAXT facade, sliding doors, skylight roof, plaza, fountain, trees)
    let exteriorDoors: { left: THREE.Mesh; right: THREE.Mesh; baseX: number } | null = null;
    if (activeFloor === 0 && showExterior) {
      const exterior = buildMallExterior({
        plateW,
        plateD,
        atriumW,
        atriumD,
        floorHeight: FLOOR_HEIGHT,
      });
      scene.add(exterior.group);
      createdTextures.push(...exterior.disposables);
      exteriorDoors = {
        left: exterior.leftDoor,
        right: exterior.rightDoor,
        baseX: Math.abs(exterior.leftDoor.position.x),
      };
    }

    // 3D Dijkstra Route Ribbon on the selected store's floor
    const targetStore = storeByZone.get(selectedZoneId.toUpperCase());
    const routeFloorNum =
      targetStore?.floor.number || (activeFloor > 0 ? activeFloor : 1);
    const routeLayout = getFloorLayout(routeFloorNum);
    const routeZone = routeLayout.zones.find(
      (z) => z.zoneId.toUpperCase() === selectedZoneId.toUpperCase()
    );

    if (showRoute && routeZone && (activeFloor === 0 || routeFloorNum <= activeFloor)) {
      const pathNodes = findNearestShortestPath(
        routeLayout,
        routeZone.doorNodeId,
        startNodeId
      );
      if (pathNodes.length > 1) {
        const y = (routeFloorNum - 1) * FLOOR_HEIGHT + 0.25;
        const pts = pathNodes.map(
          (n) => new THREE.Vector3(toWorldX(n.x), y, toWorldZ(n.y))
        );

        // Snap the 3D route start point directly to the actual open 3D escalator exit landing on this floor
        const firstId = pathNodes[0].id.toLowerCase();
        if (firstId.includes("esc")) {
          if (routeFloorNum === 3) {
            const escX = -atriumW / 2 - 0.55;
            const escZ = escPairCenterZ[2];
            const corX = toWorldX(222);
            const destNorth = routeZone.y < 320;
            const walkZ = toWorldZ(destNorth ? 174 : 454);
            const endPt = pts[pts.length - 1];
            pts.splice(
              0,
              pts.length,
              new THREE.Vector3(escX, y, escZ),
              new THREE.Vector3(corX, y, escZ),
              new THREE.Vector3(corX, y, walkZ),
              new THREE.Vector3(endPt.x, y, walkZ),
              endPt
            );
          } else if (routeFloorNum === 2) {
            const escX = atriumW / 2 + 0.55;
            const escZ = escPairCenterZ[1];
            const corX = toWorldX(738);
            const destNorth = routeZone.y < 320;
            const walkZ = toWorldZ(destNorth ? 174 : 454);
            const endPt = pts[pts.length - 1];
            pts.splice(
              0,
              pts.length,
              new THREE.Vector3(escX, y, escZ),
              new THREE.Vector3(corX, y, escZ),
              new THREE.Vector3(corX, y, walkZ),
              new THREE.Vector3(endPt.x, y, walkZ),
              endPt
            );
          } else if (routeFloorNum === 1) {
            const escX = -atriumW / 2 - 0.55;
            const escZ = escPairCenterZ[1];
            const corX = toWorldX(222);
            pts.splice(
              0,
              1,
              new THREE.Vector3(escX, y, escZ),
              new THREE.Vector3(corX, y, escZ),
              new THREE.Vector3(corX, y, toWorldZ(454))
            );
          }
        }

        const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.08);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 64, 0.16, 8, false),
          new THREE.MeshStandardMaterial({
            color: "#1A212F",
            emissive: "#95594A",
            emissiveIntensity: 0.25,
          })
        );
        scene.add(tube);

        const last = pts[pts.length - 1];
        const pin = new THREE.Mesh(
          new THREE.SphereGeometry(0.38, 16, 16),
          new THREE.MeshStandardMaterial({ color: "#D92D20", emissive: "#D92D20", emissiveIntensity: 0.25 })
        );
        pin.position.set(last.x, y + 0.75, last.z);
        scene.add(pin);
      }
    }

    // Raycaster for clicking stores in 3D
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
      if (
        droneActiveRef.current &&
        (!mediaRecorderRef.current || mediaRecorderRef.current.state !== "recording")
      ) {
        droneActiveRef.current = false;
        setIsDroneActive(false);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (moved > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const { floorNumber, zoneId } = hits[0].object.userData as {
          floorNumber: number;
          zoneId: string;
        };
        onSelectRef.current(floorNumber, zoneId);
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    // ResizeObserver
    const observer = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    observer.observe(container);

    // Full 26s single-take FPV drone shot (collinear eye-level entry straight through open sliding doors!)
    const isFpvFull = activeFloor === 0 && showExterior;
    const tourDuration = isFpvFull ? 26 : 16;

    const droneCurve = isFpvFull
      ? new THREE.CatmullRomCurve3(
          [
            new THREE.Vector3(18, 9.5, 38),       // 0: Hero 3-floor exterior
            new THREE.Vector3(0, 2.8, 25),        // 1: Drop early over entrance plaza
            new THREE.Vector3(0, 1.75, 17.5),     // 2: Eye level in front of sliding doors
            new THREE.Vector3(0, 1.75, 12.1),     // 3: Dead-center THROUGH open doorway (under 3.55m canopy!)
            new THREE.Vector3(0, 1.75, 7.6),      // 4: Inside Floor 1 lobby
            new THREE.Vector3(-4.8, 1.80, 4.8),   // 5: Floor 1 boutique showcase curve
            new THREE.Vector3(-5.8, 1.82, 2.15),  // 6: Align cleanly with 1->2 UP escalator bottom
            new THREE.Vector3(-3.4, 2.25, 2.15),  // 7: Ride UP 1->2 steps
            new THREE.Vector3(3.4, 5.95, 2.15),   // 8: Top of 1->2 escalator
            new THREE.Vector3(7.4, 6.20, 1.45),   // 9: Floor 2 East landing exit
            new THREE.Vector3(8.5, 6.20, 0.2),    // 10: Brief Floor 2 sweep
            new THREE.Vector3(7.2, 6.20, -0.95),  // 11: Align cleanly with 2->3 UP escalator bottom
            new THREE.Vector3(3.4, 6.80, -0.95),  // 12: Ride UP 2->3 steps
            new THREE.Vector3(-3.4, 10.50, -0.95), // 13: Top of 2->3 escalator
            new THREE.Vector3(-7.6, 10.85, -0.95), // 14: Floor 3 West landing exit
            new THREE.Vector3(-5.8, 11.4, 2.2),    // 15: Floor 3 boutique showcase arc
            new THREE.Vector3(-1.8, 12.0, 0.2),    // 16: Glide onto open atrium edge
            new THREE.Vector3(0.35, 11.2, 0.0),    // 17: Center top of atrium void
            new THREE.Vector3(-0.35, 8.0, 0.0),    // 18: Gentle spiral dive through Floor 2
            new THREE.Vector3(0.35, 5.0, 0.0),     // 19: Continue downward smoothly
            new THREE.Vector3(0.0, 2.2, 0.0),      // 20: Reach Floor 1 atrium floor
            new THREE.Vector3(0.0, 2.0, 4.8),      // 21: Hero final interior reveal
          ],
          false,
          "centripetal"
        )
      : new THREE.CatmullRomCurve3(
          (() => {
            const ty = activeFloor === 0 ? 5 : (activeFloor - 1) * FLOOR_HEIGHT + 1.2;
            const h = activeFloor === 0 ? 22 : ty + 20;
            const r = activeFloor === 0 ? 34 : 26;
            return [
              new THREE.Vector3(r, h, r * 0.85),
              new THREE.Vector3(0, h - 3, r),
              new THREE.Vector3(-r, h, r * 0.85),
              new THREE.Vector3(-r * 0.9, h + 4, -r * 0.65),
              new THREE.Vector3(0, h + 6, -r * 0.8),
              new THREE.Vector3(r * 0.9, h + 2, -r * 0.65),
            ];
          })(),
          true,
          "centripetal"
        );

    const droneTargetCurve = isFpvFull
      ? new THREE.CatmullRomCurve3(
          [
            new THREE.Vector3(0, 5.2, 4),        // 0: Full POYTAXT building
            new THREE.Vector3(0, 2.4, 14),       // 1: Sliding entrance doors
            new THREE.Vector3(0, 1.85, 8),       // 2: Straight inside lobby
            new THREE.Vector3(0, 1.85, 2),       // 3: Through open doors
            new THREE.Vector3(-3.5, 2.0, 1.8),   // 4: Floor 1 shops & escalators
            new THREE.Vector3(-1.5, 2.6, 2.15),  // 5: Floor 1 view
            new THREE.Vector3(3.0, 5.2, 2.15),   // 6: Look UP 1->2 escalator
            new THREE.Vector3(5.0, 6.2, 2.15),   // 7: Climb 1->2
            new THREE.Vector3(8.5, 6.0, 0.5),    // 8: Floor 2 East corridor
            new THREE.Vector3(9.0, 6.1, -0.5),   // 9: Floor 2 shops
            new THREE.Vector3(4.5, 6.1, -1.0),   // 10: Pivot to 2->3 entry
            new THREE.Vector3(-3.0, 9.8, -0.95), // 11: Look UP 2->3 escalator
            new THREE.Vector3(-5.5, 10.6, -0.95), // 12: Climb 2->3
            new THREE.Vector3(-8.5, 10.6, 0.2),   // 13: Floor 3 West corridor
            new THREE.Vector3(-1.0, 10.4, 0.8),   // 14: Floor 3 shops
            new THREE.Vector3(0, 9.2, 0.0),       // 15: Atrium overlook
            new THREE.Vector3(0, 4.0, 0.0),       // 16: Tilt down into atrium void
            new THREE.Vector3(0, 0.8, 0.0),       // 17: Dive focus
            new THREE.Vector3(0, 0.5, 0.0),       // 18: Mid-atrium descent
            new THREE.Vector3(0, 0.8, 0.0),       // 19: Approaching marble floor
            new THREE.Vector3(0, 2.0, -3.5),      // 20: Level out looking at atrium
            new THREE.Vector3(0, 3.2, 0.0),       // 21: Grand finale shot
          ],
          false,
          "centripetal"
        )
      : null;

    const droneLookTarget = new THREE.Vector3(
      0,
      activeFloor === 0 ? (showExterior ? 5.2 : 4.6) : (activeFloor - 1) * FLOOR_HEIGHT + 1.0,
      activeFloor === 0 && showExterior ? 2.5 : 0
    );

    // Animation loop (elevator cabins + automatic sliding entrance doors + FPV drone camera)
    const clock = new THREE.Clock();
    let prevElapsed = 0;
    let animId = 0;
    const animate = () => {
      animId = window.requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const dt = Math.min(t - prevElapsed, 0.1);
      prevElapsed = t;

      for (const { cabin, phase } of elevatorCabins) {
        const wave = (Math.sin(t * 0.42 + phase) + 1) / 2;
        cabin.position.y = 0.2 + wave * (FLOOR_HEIGHT * 2);
      }

      if (droneActiveRef.current) {
        droneTimeRef.current = (droneTimeRef.current + dt) % tourDuration;
        const u = droneTimeRef.current / tourDuration;
        const pos = droneCurve.getPointAt(u);
        camera.position.copy(pos);
        const lookAtPt = droneTargetCurve
          ? droneTargetCurve.getPointAt(u)
          : droneLookTarget;
        controls.target.lerp(lookAtPt, 0.16);
      }

      // Smoothly slide main entrance doors open when drone approaches (or keep slightly ajar welcoming visitors!)
      if (exteriorDoors) {
        const u = droneActiveRef.current ? droneTimeRef.current / tourDuration : -1;
        const doorTargetOpen =
          isFpvFull && u >= 0.02 && u <= 0.24
            ? 2.25
            : 1.35; // welcoming half-open state when browsing normally
        const curOffset = Math.abs(exteriorDoors.left.position.x) - exteriorDoors.baseX;
        const nextOffset = curOffset + (doorTargetOpen - curOffset) * 0.08;
        exteriorDoors.left.position.x = -(exteriorDoors.baseX + nextOffset);
        exteriorDoors.right.position.x = exteriorDoors.baseX + nextOffset;
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(animId);
      observer.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      for (const tex of createdTextures) tex.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, [stores, activeFloor, selectedZoneId, showRoute, startNodeId, ru, modelsReady, showExterior]);

  return (
    <div
      ref={wrapperRef}
      className={`relative overflow-hidden bg-[#F3ECE8] ${
        isFullscreen
          ? "fixed inset-0 z-50 h-screen w-screen rounded-none border-0"
          : "rounded-3xl border border-[var(--border)]"
      }`}
    >
      <div
        ref={containerRef}
        className={isFullscreen ? "h-full w-full" : "h-[480px] w-full sm:h-[580px]"}
        aria-label={ru ? "3D карта торгового центра" : "3D savdo markazi xaritasi"}
      />

      <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-[var(--border)] bg-[var(--surface)]/90 px-3 py-1 text-xs font-medium text-[var(--ink-muted)] backdrop-blur-sm">
        {!modelsReady
          ? ru
            ? "Загрузка 3D бутиков..."
            : "3D butiklar yuklanmoqda..."
          : ru
          ? "Перетаскивайте для вращения · Колёсико для зума"
          : "Aylantirish uchun suring · Zoom uchun g'ildirak"}
      </div>

      <div className="absolute bottom-3 right-3 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={toggleDrone}
          title={
            isDroneActive
              ? ru
                ? "Остановить полёт дрона"
                : "Dron uchishini to'xtatish"
              : ru
              ? "Запустить кино-облёт дроном"
              : "Dron / kino kamerasini yoqish"
          }
          className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold shadow-sm backdrop-blur-sm transition-colors ${
            isDroneActive
              ? "border-[var(--copper)] bg-[var(--copper)] text-white"
              : "border-[var(--border)] bg-[var(--surface)]/95 text-[var(--ink)] hover:border-[var(--copper-soft)]"
          }`}
        >
          {isDroneActive ? (
            <>
              <Square className="h-3 w-3 fill-current" />
              <span>{ru ? "Стоп" : "To'xtatish"}</span>
            </>
          ) : (
            <>
              <Video className="h-3.5 w-3.5" />
              <span>{ru ? "Дрон-облёт" : "Dron uchishi"}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={startDroneAndRecord}
          title={
            isRecording
              ? ru
                ? "Остановить и сохранить видео"
                : "To'xtatish va .webm saqlash"
              : ru
              ? "Записать 16-сек видео (.webm)"
              : "16 soniyalik dron video yozib olish (.webm)"
          }
          className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold shadow-sm backdrop-blur-sm transition-colors ${
            isRecording
              ? "border-red-600 bg-red-600 text-white"
              : "border-[var(--border)] bg-[var(--surface)]/95 text-[var(--ink)] hover:border-[var(--copper-soft)]"
          }`}
        >
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              isRecording ? "animate-pulse bg-white" : "bg-red-500"
            }`}
          />
          <span>
            {isRecording
              ? `${ru ? "Запись" : "Yozilmoqda"} ${recordSeconds}s / ${DRONE_DURATION}s`
              : ru
              ? "Записать видео"
              : "Video yozish"}
          </span>
        </button>

        {activeFloor === 0 && (
          <button
            type="button"
            onClick={() => setShowExterior((prev) => !prev)}
            title={
              showExterior
                ? ru
                  ? "Скрыть фасад и посмотреть внутри"
                  : "Fasadni yashirib ichkarini ko'rish"
                : ru
                ? "Показать внешний фасад"
                : "Tashqi fasadni ko'rsatish"
            }
            className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold shadow-sm backdrop-blur-sm transition-colors ${
              showExterior
                ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                : "border-[var(--border)] bg-[var(--surface)]/95 text-[var(--ink)] hover:border-[var(--copper-soft)]"
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>
              {showExterior
                ? ru
                  ? "Внутри"
                  : "Ichkarini ko'rish"
                : ru
                ? "Фасад"
                : "Tashqi ko'rinish"}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={toggleFullscreen}
          title={
            isFullscreen
              ? ru
                ? "Выйти из полного экрана"
                : "To'liq ekrandan chiqish"
              : ru
              ? "На весь экран"
              : "To'liq ekran"
          }
          className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)]/95 px-3.5 py-2 text-xs font-semibold text-[var(--ink)] shadow-sm backdrop-blur-sm hover:border-[var(--copper-soft)]"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="h-3.5 w-3.5" />
              <span>{ru ? "Свернуть" : "Chiqish"}</span>
            </>
          ) : (
            <>
              <Maximize2 className="h-3.5 w-3.5" />
              <span>{ru ? "Во весь экран" : "To'liq ekran"}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={resetCamera}
          title={ru ? "Сбросить камеру" : "Kamerani asl holatga qaytarish"}
          className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)]/95 px-3.5 py-2 text-xs font-semibold text-[var(--ink)] shadow-sm backdrop-blur-sm hover:border-[var(--copper-soft)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{ru ? "Сброс" : "Asl holat"}</span>
        </button>
      </div>
    </div>
  );
}
