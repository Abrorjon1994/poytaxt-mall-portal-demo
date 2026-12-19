"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RotateCcw } from "lucide-react";
import type { Store } from "@/lib/api";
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
const FLOOR_HEIGHT = 4.2;
const STORE_HEIGHT = 2.0;

function toWorldX(svgX: number): number {
  return (svgX - MAP_VIEWBOX.width / 2) * SCALE;
}

function toWorldZ(svgY: number): number {
  return (svgY - MAP_VIEWBOX.height / 2) * SCALE;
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
    ctx.fillText(text, 128, 33);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: texture, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(4.6, 1.15, 1);
  return sprite;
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

  const containerRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const onSelectRef = useRef(onSelectStore);
  onSelectRef.current = onSelectStore;

  const resetCamera = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    if (activeFloor === 0) {
      cameraRef.current.position.set(28, 22, 34);
      controlsRef.current.target.set(0, 4.2, 0);
    } else {
      const y = (activeFloor - 1) * FLOOR_HEIGHT;
      cameraRef.current.position.set(0, y + 26, 20);
      controlsRef.current.target.set(0, y, 0);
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
    scene.fog = new THREE.Fog("#F3ECE8", 55, 115);

    // Camera
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 200);
    if (activeFloor === 0) {
      camera.position.set(28, 22, 34);
    } else {
      const y = (activeFloor - 1) * FLOOR_HEIGHT;
      camera.position.set(0, y + 26, 20);
    }
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 12;
    controls.maxDistance = 68;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.target.set(0, activeFloor === 0 ? 4.2 : (activeFloor - 1) * FLOOR_HEIGHT, 0);
    controls.update();
    controlsRef.current = controls;

    // Lighting (sunlit luxury clay style)
    const hemi = new THREE.HemisphereLight("#FFFBF8", "#D7C9C0", 1.1);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight("#FFF5EB", 1.25);
    sun.position.set(24, 38, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -28;
    sun.shadow.camera.right = 28;
    sun.shadow.camera.top = 24;
    sun.shadow.camera.bottom = -24;
    scene.add(sun);

    const fill = new THREE.DirectionalLight("#D6E0EE", 0.45);
    fill.position.set(-22, 16, -18);
    scene.add(fill);

    // Ground plinth
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(42, 42, 0.4, 48),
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

    // Continuous vertical elevator shafts (Lift 1 West, Lift 2 East)
    const shaftMat = new THREE.MeshStandardMaterial({
      color: "#1A212F",
      transparent: true,
      opacity: activeFloor === 0 ? 0.22 : 0.14,
      roughness: 0.2,
      metalness: 0.3,
    });
    const liftPositions = [
      { x: toWorldX(85), z: toWorldZ(318), label: "Lift 1" },
      { x: toWorldX(875), z: toWorldZ(318), label: "Lift 2" },
    ];
    for (const lp of liftPositions) {
      const shaft = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, FLOOR_HEIGHT * 3 + 0.8, 1.8),
        shaftMat
      );
      shaft.position.set(lp.x, (FLOOR_HEIGHT * 3) / 2 - 0.2, lp.z);
      scene.add(shaft);
    }

    // Slanted escalator linking floors along south atrium edge
    const escMat = new THREE.MeshStandardMaterial({
      color: "#95594A",
      roughness: 0.4,
      metalness: 0.2,
    });
    for (let fl = 1; fl <= 2; fl++) {
      if (activeFloor !== 0 && fl > activeFloor) continue;
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.24, 1.1), escMat);
      ramp.position.set(toWorldX(480), (fl - 1) * FLOOR_HEIGHT + FLOOR_HEIGHT / 2, toWorldZ(400));
      ramp.rotation.z = fl % 2 === 1 ? 0.72 : -0.72;
      scene.add(ramp);
    }

    // Render all 3 floors (cutaway fade for floors above activeFloor)
    const plateW = 920 * SCALE;
    const plateD = 604 * SCALE;

    for (const floorNum of [1, 2, 3]) {
      const layout = FLOOR_LAYOUTS[floorNum];
      const baseY = (floorNum - 1) * FLOOR_HEIGHT;
      const isHiddenAbove = activeFloor !== 0 && floorNum > activeFloor;
      const isFocused = activeFloor === 0 || floorNum === activeFloor;
      const floorOpacity = isHiddenAbove ? 0.08 : isFocused ? 1.0 : 0.35;

      const group = new THREE.Group();
      group.position.y = isHiddenAbove ? baseY + 6.0 : baseY;
      scene.add(group);

      // Floor slab with open central atrium visual frame
      const slabMat = new THREE.MeshStandardMaterial({
        color: "#F7F2F0",
        roughness: 0.9,
        transparent: floorOpacity < 1,
        opacity: floorOpacity,
      });
      const slab = new THREE.Mesh(new THREE.BoxGeometry(plateW, 0.26, plateD), slabMat);
      slab.position.y = -0.13;
      slab.receiveShadow = !isHiddenAbove;
      group.add(slab);

      // Open Atrium skylight tint ring
      const atriumW = 336 * SCALE;
      const atriumD = 156 * SCALE;
      const atriumFrame = new THREE.Mesh(
        new THREE.BoxGeometry(atriumW, 0.3, atriumD),
        new THREE.MeshStandardMaterial({
          color: "#DDE6F0",
          transparent: true,
          opacity: isHiddenAbove ? 0.05 : 0.48,
          roughness: 0.15,
          metalness: 0.15,
        })
      );
      atriumFrame.position.set(0, -0.05, 0);
      group.add(atriumFrame);

      // Store blocks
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

        const bodyMat = new THREE.MeshStandardMaterial({
          color: isSelected ? "#95594A" : "#FFFFFF",
          roughness: isSelected ? 0.45 : 0.72,
          transparent: floorOpacity < 1,
          opacity: floorOpacity,
        });

        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, STORE_HEIGHT, d), bodyMat);
        mesh.position.set(x, STORE_HEIGHT / 2, z);
        mesh.castShadow = !isHiddenAbove;
        mesh.receiveShadow = !isHiddenAbove;
        mesh.userData = { floorNumber: floorNum, zoneId: zone.zoneId };
        group.add(mesh);
        if (!isHiddenAbove) {
          clickableMeshes.push(mesh);
        }

        // Subtle dark roof cap rim
        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.06, 0.08, d + 0.06),
          new THREE.MeshStandardMaterial({
            color: isSelected ? "#7D483B" : "#D6C8C0",
            transparent: floorOpacity < 1,
            opacity: floorOpacity,
          })
        );
        cap.position.set(x, STORE_HEIGHT + 0.04, z);
        group.add(cap);

        // Promo glowing dot above store
        if (hasPromo && !isHiddenAbove) {
          const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.28, 16, 16),
            new THREE.MeshStandardMaterial({
              color: isSelected ? "#FFFFFF" : "#BC7D6B",
              emissive: "#95594A",
              emissiveIntensity: 0.45,
            })
          );
          dot.position.set(x + w / 2 - 0.5, STORE_HEIGHT + 0.45, z - d / 2 + 0.5);
          group.add(dot);
        }

        // Selected store floating label sprite
        if (isSelected && store && !isHiddenAbove) {
          const sprite = createTextSprite(store.name, "#1A212F", "#FFFFFF");
          sprite.position.set(x, STORE_HEIGHT + 1.45, z);
          group.add(sprite);
        }
      }

      // Main entrance awning on floor 1
      if (floorNum === 1 && !isHiddenAbove) {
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

    // 3D Dijkstra Route Ribbon on the selected store's floor
    const targetStore = storeByZone.get(selectedZoneId.toUpperCase());
    const routeFloorNum =
      targetStore?.floor.number || (activeFloor > 0 ? activeFloor : 1);
    const routeLayout = getFloorLayout(routeFloorNum);
    const routeZone = routeLayout.zones.find(
      (z) => z.zoneId.toUpperCase() === selectedZoneId.toUpperCase()
    );

    if (showRoute && routeZone) {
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
        const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.08);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 64, 0.16, 8, false),
          new THREE.MeshStandardMaterial({
            color: "#1A212F",
            emissive: "#95594A",
            emissiveIntensity: 0.2,
          })
        );
        scene.add(tube);

        // Destination red pin sphere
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
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (moved > 6) return; // user dragged to rotate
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

    // Animation loop
    let animId = 0;
    const animate = () => {
      animId = window.requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(animId);
      observer.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      renderer.dispose();
    };
  }, [stores, activeFloor, selectedZoneId, showRoute, startNodeId, ru]);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[#F3ECE8]">
      <div
        ref={containerRef}
        className="h-[460px] w-full sm:h-[540px]"
        aria-label={ru ? "3D карта торгового центра" : "3D savdo markazi xaritasi"}
      />

      <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-[var(--border)] bg-[var(--surface)]/90 px-3 py-1 text-xs font-medium text-[var(--ink-muted)] backdrop-blur-sm">
        {ru ? "Перетаскивайте для вращения · Колёсико для зума" : "Aylantirish uchun suring · Zoom uchun g'ildirak"}
      </div>

      <button
        type="button"
        onClick={resetCamera}
        title={ru ? "Сбросить камеру" : "Kamerani asl holatga qaytarish"}
        className="absolute bottom-3 right-3 flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)]/95 px-3.5 py-2 text-xs font-semibold text-[var(--ink)] shadow-sm backdrop-blur-sm hover:border-[var(--copper-soft)]"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>{ru ? "Сброс" : "Asl holat"}</span>
      </button>
    </div>
  );
}
