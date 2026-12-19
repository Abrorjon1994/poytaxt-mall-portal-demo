"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Compass, Eye, Home, Layers, Maximize2, Minimize2, RotateCcw } from "lucide-react";

type ViewPreset = "front" | "inside" | "top" | "tour360";

interface BoutiqueViewer3DProps {
  modelUrl: string;
  storeName: string;
  lang: "uz" | "ru";
  useDynamicSign?: boolean;
  fasciaColor?: string;
}

function createSignTexture(title: string, bgColor: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const upper = title.toUpperCase();
    const fontSize = upper.length > 14 ? 58 : upper.length > 10 ? 70 : 82;
    ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(255, 240, 210, 0.35)";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#FCF5E8";
    ctx.fillText(upper, canvas.width / 2, canvas.height / 2 + 4, canvas.width - 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface PresetPose {
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

export default function BoutiqueViewer3D({
  modelUrl,
  storeName,
  lang,
  useDynamicSign = false,
  fasciaColor = "#1A212F",
}: BoutiqueViewer3DProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const presetsRef = useRef<Record<ViewPreset, PresetPose> | null>(null);
  const wallRefsRef = useRef<Array<{ mesh: THREE.Mesh; side: "back" | "left" | "right" }>>([]);
  const boutiqueCenterRef = useRef<THREE.Vector3>(new THREE.Vector3());
  const boutiqueHalfSizeRef = useRef<THREE.Vector3>(new THREE.Vector3(3, 1.6, 2));
  const activePresetRef = useRef<ViewPreset>("front");

  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<ViewPreset>("front");
  const [isFullscreen, setIsFullscreen] = useState(false);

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

  const applyPreset = (preset: ViewPreset) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    const poses = presetsRef.current;
    if (!cam || !ctrl || !poses) return;
    const pose = poses[preset];
    cam.position.copy(pose.pos);
    ctrl.target.copy(pose.target);

    if (preset === "tour360") {
      // First-person 360° look-around right inside the boutique
      ctrl.minDistance = 0.05;
      ctrl.maxDistance = 0.35;
      ctrl.maxPolarAngle = Math.PI * 0.85;
      ctrl.rotateSpeed = -0.45; // natural drag-to-look direction
    } else {
      ctrl.minDistance = 1.0;
      ctrl.maxDistance = 20;
      ctrl.maxPolarAngle = Math.PI * 0.49;
      ctrl.rotateSpeed = 0.8;
    }

    ctrl.update();
    activePresetRef.current = preset;
    setActivePreset(preset);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setLoading(true);
    setProgress(0);
    setError(null);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 520;

    // Scene — sunlit luxury showroom atmosphere
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#F2ECE8");
    scene.fog = new THREE.Fog("#F2ECE8", 18, 42);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 100);
    camera.position.set(5.4, 3.1, 8.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.2;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 1.35, 0);
    controlsRef.current = controls;

    // Soft architectural lighting
    const hemi = new THREE.HemisphereLight("#FFFBF7", "#D8CFC7", 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight("#FFF5EA", 1.65);
    keyLight.position.set(6, 10, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    const d = 8;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#E6EEF8", 0.55);
    fillLight.position.set(-7, 5, -5);
    scene.add(fillLight);

    // Warm interior pendant pool lights
    const innerLeft = new THREE.PointLight("#FFE3C2", 2.2, 8, 1.8);
    innerLeft.position.set(-1.6, 2.55, 0.2);
    scene.add(innerLeft);

    const innerCenter = new THREE.PointLight("#FFE9CE", 2.6, 9, 1.8);
    innerCenter.position.set(0, 2.55, 0.4);
    scene.add(innerCenter);

    const innerRight = new THREE.PointLight("#FFE3C2", 2.2, 8, 1.8);
    innerRight.position.set(1.6, 2.55, 0.2);
    scene.add(innerRight);

    // Subtle ground apron so the boutique sits naturally in space
    const groundGeo = new THREE.PlaneGeometry(50, 50);
    const groundMat = new THREE.MeshStandardMaterial({
      color: "#E8E0DA",
      roughness: 0.92,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    scene.add(ground);

    let disposed = false;
    let rafId = 0;
    let loadedRoot: THREE.Object3D | null = null;

    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        loadedRoot = root;

        let signReplaced = false;
        let signTexture: THREE.CanvasTexture | null = null;
        let signMesh: THREE.Mesh | null = null;
        const wallRefs: Array<{ mesh: THREE.Mesh; side: "back" | "left" | "right" }> = [];

        root.traverse((child) => {
          if (child.name.startsWith("Sign_") && useDynamicSign) {
            // Compute original sign position to align the dynamic plaque precisely
            const signBox = new THREE.Box3().setFromObject(child);
            const signCenter = signBox.getCenter(new THREE.Vector3());
            child.visible = false;

            if (!signReplaced) {
              signReplaced = true;
              signTexture = createSignTexture(storeName, fasciaColor);
              const plaqueGeo = new THREE.PlaneGeometry(4.2, 0.46);
              const plaqueMat = new THREE.MeshBasicMaterial({ map: signTexture });
              signMesh = new THREE.Mesh(plaqueGeo, plaqueMat);
              signMesh.position.set(0, signCenter.y, signBox.max.z + 0.008);
              scene.add(signMesh);
            }
            return;
          }

          if (child instanceof THREE.Mesh) {
            // Clone wall materials so Sims-style auto-fade only affects the blocking wall
            if (child.name === "Wall_Back" || child.name === "Wall_Left" || child.name === "Wall_Right") {
              if (child.material instanceof THREE.MeshStandardMaterial) {
                const cloned = child.material.clone();
                cloned.transparent = true;
                cloned.opacity = 1;
                child.material = cloned;
              }
              const side =
                child.name === "Wall_Back"
                  ? "back"
                  : child.name === "Wall_Left"
                  ? "left"
                  : "right";
              wallRefs.push({ mesh: child, side });
            }

            const mat = child.material;
            const isGlass =
              mat instanceof THREE.MeshStandardMaterial &&
              (mat.transparent || mat.opacity < 0.95) &&
              child.name !== "Wall_Back" &&
              child.name !== "Wall_Left" &&
              child.name !== "Wall_Right";
            child.castShadow = !isGlass;
            child.receiveShadow = true;
            if (isGlass && mat instanceof THREE.MeshStandardMaterial) {
              mat.depthWrite = false;
              mat.side = THREE.DoubleSide;
            }
          }
        });
        wallRefsRef.current = wallRefs;

        scene.add(root);

        // Auto-frame using bounding box
        const box = new THREE.Box3().setFromObject(root);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z, 1);

        // Align boutique bottom to ground
        if (Math.abs(box.min.y) > 0.001) {
          root.position.y -= box.min.y;
          if (signMesh) (signMesh as THREE.Mesh).position.y -= box.min.y;
          center.y -= box.min.y;
        }

        const presets: Record<ViewPreset, PresetPose> = {
          front: {
            pos: new THREE.Vector3(
              center.x + maxDim * 0.42,
              center.y + size.y * 0.38,
              center.z + maxDim * 1.18
            ),
            target: new THREE.Vector3(center.x, center.y * 0.92, center.z),
          },
          inside: {
            pos: new THREE.Vector3(
              center.x,
              Math.min(size.y * 0.50, 1.58),
              center.z + size.z * 0.28
            ),
            target: new THREE.Vector3(
              center.x,
              Math.min(size.y * 0.39, 1.22),
              center.z - size.z * 0.38
            ),
          },
          top: {
            pos: new THREE.Vector3(
              center.x,
              center.y + maxDim * 1.38,
              center.z + maxDim * 0.42
            ),
            target: new THREE.Vector3(center.x, center.y * 0.45, center.z),
          },
          tour360: {
            // Camera sits at eye level inside the center of the boutique looking straight in
            pos: new THREE.Vector3(center.x, Math.min(size.y * 0.50, 1.56), center.z + 0.45),
            target: new THREE.Vector3(center.x, Math.min(size.y * 0.48, 1.50), center.z + 0.25),
          },
        };
        presetsRef.current = presets;
        boutiqueCenterRef.current.copy(center);
        boutiqueHalfSizeRef.current.set(size.x / 2, size.y / 2, size.z / 2);

        camera.position.copy(presets.front.pos);
        controls.target.copy(presets.front.target);
        controls.update();
        setActivePreset("front");
        setLoading(false);
      },
      (evt) => {
        if (disposed || !evt.total) return;
        setProgress(Math.round((evt.loaded / evt.total) * 100));
      },
      (err) => {
        if (disposed) return;
        console.error("GLTF load error:", err);
        setError(
          lang === "ru"
            ? "Не удалось загрузить 3D модель бутика."
            : "3D butik modelini yuklab bo'lmadi."
        );
        setLoading(false);
      }
    );

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      controls.update();

      // Sims-style auto-transparent walls: fade out any wall that stands between camera & interior
      const walls = wallRefsRef.current;
      if (walls.length > 0) {
        const c = boutiqueCenterRef.current;
        const h = boutiqueHalfSizeRef.current;
        const inTour = activePresetRef.current === "tour360";
        for (const w of walls) {
          const mat = w.mesh.material;
          if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
          let targetOpacity = 1;
          if (!inTour) {
            if (w.side === "back" && camera.position.z < c.z - h.z * 0.35) targetOpacity = 0.08;
            if (w.side === "left" && camera.position.x < c.x - h.x * 0.45) targetOpacity = 0.08;
            if (w.side === "right" && camera.position.x > c.x + h.x * 0.45) targetOpacity = 0.08;
          }
          mat.opacity += (targetOpacity - mat.opacity) * 0.14;
          mat.depthWrite = mat.opacity > 0.6;
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      if (loadedRoot) {
        loadedRoot.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach((m) => m.dispose());
          }
        });
      }
      renderer.dispose();
    };
  }, [modelUrl, storeName, useDynamicSign, fasciaColor, lang]);

  const presetButtons: Array<{ key: ViewPreset; label: string; icon: typeof Eye }> = [
    {
      key: "front",
      label: lang === "ru" ? "Снаружи" : "Tashqi ko'rinish",
      icon: Home,
    },
    {
      key: "inside",
      label: lang === "ru" ? "Внутри" : "Ichkari",
      icon: Eye,
    },
    {
      key: "top",
      label: lang === "ru" ? "Сверху" : "Yuqoridan",
      icon: Layers,
    },
    {
      key: "tour360",
      label: lang === "ru" ? "360° тур" : "360° tur",
      icon: Compass,
    },
  ];

  return (
    <div
      ref={wrapperRef}
      className={`overflow-hidden bg-[var(--surface)] ${
        isFullscreen
          ? "fixed inset-0 z-50 flex h-screen w-screen flex-col rounded-none border-0"
          : "rounded-3xl border border-[var(--border)]"
      }`}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          {presetButtons.map(({ key, label, icon: Icon }) => {
            const active = activePreset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                disabled={loading || !!error}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                  active
                    ? "bg-[var(--ink)] text-white"
                    : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--copper-soft)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--copper-soft)]"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                {lang === "ru" ? "Свернуть" : "Chiqish"}
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                {lang === "ru" ? "Во весь экран" : "To'liq ekran"}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => applyPreset("front")}
            disabled={loading || !!error}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--copper-soft)] hover:text-[var(--ink)] disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.8} />
            {lang === "ru" ? "Сброс" : "Asl holat"}
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div
        className={`relative w-full ${
          isFullscreen ? "flex-1 min-h-0" : "h-[440px] sm:h-[540px] lg:h-[600px]"
        }`}
      >
        <div
          ref={containerRef}
          aria-label={`${storeName} 3D`}
          className="h-full w-full cursor-grab active:cursor-grabbing"
        />

        {loading && !error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F2ECE8]/90 backdrop-blur-sm">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--copper)]" />
            <p className="mt-3 text-sm font-medium text-[var(--ink)]">
              {lang === "ru" ? "Загрузка 3D бутика..." : "3D butik yuklanmoqda..."}
              {progress > 0 ? ` ${progress}%` : ""}
            </p>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F2ECE8] p-6 text-center">
            <p className="text-sm font-medium text-[var(--ink)]">{error}</p>
          </div>
        )}

        {!loading && !error && (
          <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-white/85 px-3 py-1 text-[11px] font-medium text-[var(--ink-muted)] shadow-sm backdrop-blur">
            {lang === "ru"
              ? "Мышь / палец — вращать · Колесо — зум"
              : "Sichqoncha / barmoq — aylantirish · G'ildirak — yaqinlashtirish"}
          </div>
        )}
      </div>
    </div>
  );
}
