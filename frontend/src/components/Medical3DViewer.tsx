import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCw, Loader2, Maximize2 } from 'lucide-react';

type SpecimenKey = 'skeleton' | 'heart' | 'brain';

interface SpecimenConfig {
  id: SpecimenKey;
  label: string;
  subtitle: string;
  modelUrl: string;
  targetSize: number;
  cameraPos: [number, number, number];
  autoRotateSpeed: number;
  badge: string;
}

const SPECIMENS: SpecimenConfig[] = [
  {
    id: 'skeleton',
    label: 'Full Skeleton',
    subtitle: 'All-Body Fracture & Chest X-Ray',
    modelUrl: '/models/skeleton.glb',
    targetSize: 3.15,
    cameraPos: [0.6, 0.35, 3.85],
    autoRotateSpeed: 1.15,
    badge: 'BodyParts3D Real Anatomical Mesh',
  },
  {
    id: 'heart',
    label: 'Heart & Vessels',
    subtitle: 'Cardiomegaly & Thoracic CT/X-Ray',
    modelUrl: '/models/heart.glb',
    targetSize: 2.35,
    cameraPos: [0.55, 0.25, 3.3],
    autoRotateSpeed: 1.4,
    badge: '3D Anatomical Cardiac Specimen',
  },
  {
    id: 'brain',
    label: 'Brain Atlas',
    subtitle: 'Neuro MRI & Cranial CT Triage',
    modelUrl: '/models/brain.glb',
    targetSize: 2.45,
    cameraPos: [1.9, 0.75, 2.75],
    autoRotateSpeed: 1.35,
    badge: '3D Cortical & Neuro Atlas Mesh',
  },
];

export const Medical3DViewer: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const activeCameraPosRef = useRef<[number, number, number]>([0.6, 0.35, 3.85]);

  const [activeSpecimen, setActiveSpecimen] = useState<SpecimenKey>('skeleton');
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [isLoadingModel, setIsLoadingModel] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const currentSpec = SPECIMENS.find((s) => s.id === activeSpecimen) || SPECIMENS[0];

  const handleResetView = () => {
    const controls = controlsRef.current;
    if (!controls) return;
    const [cx, cy, cz] = activeCameraPosRef.current;
    controls.object.position.set(cx, cy, cz);
    controls.target.set(0, 0, 0);
    controls.update();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 360;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 100);
    camera.position.set(...currentSpec.cameraPos);
    activeCameraPosRef.current = currentSpec.cameraPos;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Clinical Studio IBL environment for realistic anatomical surface shading
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.75);
    fillLight.position.set(-5, 2, -4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x99f6e4, 0.55);
    rimLight.position.set(0, -3, -5);
    scene.add(rimLight);

    // Subtle calibration floor ring
    const ringGeo = new THREE.RingGeometry(1.18, 1.21, 72);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x0f766e,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -1.62;
    scene.add(ring);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 1.6;
    controls.maxDistance = 7.5;
    controls.autoRotate = true;
    controls.autoRotateSpeed = currentSpec.autoRotateSpeed;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

    // Pause auto-rotation briefly while dragging, resume smoothly after
    let resumeTimer: number | null = null;
    const onControlStart = () => {
      controls.autoRotate = false;
      if (resumeTimer) window.clearTimeout(resumeTimer);
    };
    const onControlEnd = () => {
      if (resumeTimer) window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => {
        controls.autoRotate = true;
      }, 2200);
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    // Load Real GLB Anatomical Asset
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');

    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);

    let loadedModel: THREE.Object3D | null = null;
    let isDisposed = false;

    setIsLoadingModel(true);
    setLoadProgress(5);
    setLoadError(null);

    loader.load(
      currentSpec.modelUrl,
      (gltf) => {
        if (isDisposed) return;

        const root = gltf.scene;
        // Center and normalize physical proportions inside the studio viewport
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = currentSpec.targetSize / maxDim;
        root.scale.setScalar(scale);
        root.position.set(
          -center.x * scale,
          -center.y * scale + 0.04,
          -center.z * scale
        );

        // Enhance anatomical PBR readability on light clinical background
        root.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = false;
            mesh.receiveShadow = false;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((mat) => {
              if (!mat) return;
              if ('envMapIntensity' in mat) {
                (mat as THREE.MeshStandardMaterial).envMapIntensity = 0.9;
              }
              // Keep realistic ivory-bone tint if skeleton has default neutral material without texture
              if (
                currentSpec.id === 'skeleton' &&
                mat instanceof THREE.MeshStandardMaterial &&
                !mat.map
              ) {
                const lum =
                  mat.color.r * 0.299 + mat.color.g * 0.587 + mat.color.b * 0.114;
                if (lum > 0.85 || lum < 0.15) {
                  mat.color.setHex(0xdfd7c8);
                  mat.roughness = 0.58;
                  mat.metalness = 0.04;
                }
              }
              mat.needsUpdate = true;
            });
          }
        });

        loadedModel = root;
        scene.add(root);
        setIsLoadingModel(false);
        setLoadProgress(100);
      },
      (xhr) => {
        if (isDisposed) return;
        if (xhr.total > 0) {
          const pct = Math.min(99, Math.round((xhr.loaded / xhr.total) * 100));
          setLoadProgress(pct);
        }
      },
      (err) => {
        if (isDisposed) return;
        console.error('Failed to load anatomical GLB:', err);
        setLoadError('Could not load 3D anatomical mesh.');
        setIsLoadingModel(false);
      }
    );

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      if (resumeTimer) window.clearTimeout(resumeTimer);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.dispose();
      dracoLoader.dispose();

      if (loadedModel) {
        loadedModel.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.geometry?.dispose();
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            mats.forEach((mat) => mat?.dispose());
          }
        });
      }
      ringGeo.dispose();
      ringMat.dispose();
      envTexture.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
    };
  }, [activeSpecimen]);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      {/* Top Bar */}
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
        <div className="flex items-center gap-2 min-w-0">
          <RotateCw className="w-4 h-4 text-teal-700 animate-[spin_10s_linear_infinite] flex-shrink-0" />
          <span className="text-xs font-semibold text-slate-800 truncate">
            Real 3D Anatomical Viewer
          </span>
          <span className="hidden sm:inline-block text-[10px] font-medium px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 flex-shrink-0">
            {currentSpec.badge}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-[11px] text-slate-500 hidden sm:inline">
            Drag to rotate • Scroll to zoom
          </span>
          <button
            type="button"
            onClick={handleResetView}
            className="px-2 py-1 rounded-md bg-white hover:bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-700 flex items-center gap-1 transition-colors"
            title="Reset 3D camera"
          >
            <Maximize2 className="w-3 h-3 text-teal-700" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* 3D Canvas Stage */}
      <div className="relative h-[340px] sm:h-[380px] w-full bg-[radial-gradient(circle_at_50%_40%,#ffffff_0%,#eef2f6_100%)]">
        <div
          ref={mountRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
        />

        {/* Loading Overlay */}
        {isLoadingModel && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center pointer-events-none">
            <Loader2 className="w-7 h-7 text-teal-700 animate-spin mb-2.5" />
            <p className="text-xs font-semibold text-slate-800">
              Loading 3D {currentSpec.label} Mesh... {loadProgress}%
            </p>
            <div className="w-44 h-1.5 bg-slate-200 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-teal-700 transition-all duration-200"
                style={{ width: `${Math.max(8, loadProgress)}%` }}
              />
            </div>
          </div>
        )}

        {loadError && (
          <div className="absolute inset-0 flex items-center justify-center p-4 text-center">
            <span className="text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
              {loadError}
            </span>
          </div>
        )}
      </div>

      {/* Specimen Selector Tabs */}
      <div className="p-3 bg-white border-t border-slate-100 grid grid-cols-3 gap-2">
        {SPECIMENS.map((spec) => {
          const isActive = spec.id === activeSpecimen;
          return (
            <button
              key={spec.id}
              type="button"
              onClick={() => setActiveSpecimen(spec.id)}
              className={`px-3 py-2 rounded-xl text-left border transition-all min-w-0 ${
                isActive
                  ? 'bg-teal-50 border-teal-600/40 text-teal-900 shadow-2xs'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="block text-xs font-semibold truncate">{spec.label}</span>
              <span className="block text-[10px] text-slate-500 mt-0.5 truncate">
                {spec.subtitle}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
