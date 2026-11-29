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
    targetSize: 2.85,
    cameraPos: [0.65, 0.35, 3.65],
    autoRotateSpeed: 1.05,
    badge: 'BodyParts3D Skeletal Mesh',
  },
  {
    id: 'heart',
    label: 'Heart & Vessels',
    subtitle: 'Cardiomegaly & Thoracic CT/X-Ray',
    modelUrl: '/models/heart.glb',
    targetSize: 2.25,
    cameraPos: [0.5, 0.25, 3.1],
    autoRotateSpeed: 1.25,
    badge: 'Anatomical Cardiac Specimen',
  },
  {
    id: 'brain',
    label: 'Brain Atlas',
    subtitle: 'Neuro MRI & Cranial CT Triage',
    modelUrl: '/models/brain.glb',
    targetSize: 2.2,
    cameraPos: [1.85, 0.72, 2.55],
    autoRotateSpeed: 1.2,
    badge: 'Cortical & Vascular Atlas',
  },
];

export const Medical3DViewer: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const activeCameraPosRef = useRef<[number, number, number]>([0.65, 0.35, 3.65]);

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

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.05, 100);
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
    renderer.toneMappingExposure = 0.94;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Controlled dark PACS studio IBL so bone, vessels, and brain sulci have crisp depth
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;

    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 0.55);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    fillLight.position.set(-5, 2, -4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x2dd4bf, 0.75);
    rimLight.position.set(0, 3, -5);
    scene.add(rimLight);

    // Grounded clinical turntable pedestal (positioned dynamically right under box.min.y)
    const pedestalGroup = new THREE.Group();
    const baseDiscGeo = new THREE.CylinderGeometry(1.12, 1.24, 0.06, 64);
    const baseDiscMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.35,
      roughness: 0.45,
      envMapIntensity: 0.6,
    });
    const baseDisc = new THREE.Mesh(baseDiscGeo, baseDiscMat);

    const outerRingGeo = new THREE.RingGeometry(1.18, 1.22, 72);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: 0x14b8a6,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.032;

    const innerRingGeo = new THREE.RingGeometry(0.76, 0.78, 64);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.033;

    pedestalGroup.add(baseDisc, outerRing, innerRing);
    pedestalGroup.visible = false;
    scene.add(pedestalGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 1.6;
    controls.maxDistance = 6.8;
    controls.autoRotate = true;
    controls.autoRotateSpeed = currentSpec.autoRotateSpeed;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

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

        // Special anatomical framing for brain.glb: trim long lower spinal cord/nerve threads
        // so the brain + brainstem stays large and rests squarely on the turntable pedestal.
        if (currentSpec.id === 'brain') {
          root.updateMatrixWorld(true);
          const cortexBox = new THREE.Box3();
          root.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const name = (child.name || '').toLowerCase();
              const matName =
                !Array.isArray((child as THREE.Mesh).material) &&
                ((child as THREE.Mesh).material as THREE.Material)?.name
                  ? ((child as THREE.Mesh).material as THREE.Material).name.toLowerCase()
                  : '';
              if (
                name.includes('lobe') ||
                name.includes('cerebell') ||
                name.includes('cortex') ||
                matName.includes('temporal lobe') ||
                matName === 'brain'
              ) {
                cortexBox.expandByObject(child);
              }
            }
          });

          const cutoffY = !cortexBox.isEmpty() ? cortexBox.min.y - 0.14 : -Infinity;
          root.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              const name = (mesh.name || '').toLowerCase();
              const meshBox = new THREE.Box3().setFromObject(mesh);
              if (
                name.includes('spinal') ||
                name.includes('lumbar') ||
                name.includes('sacral') ||
                name.includes('coccy') ||
                name.includes('thoracic') ||
                name.includes('cauda') ||
                name.includes('filum') ||
                meshBox.max.y < cutoffY ||
                meshBox.min.y < cutoffY - 0.15
              ) {
                mesh.visible = false;
              }
            }
          });
        }

        // Compute visible bounding box only so framing is exact
        root.updateMatrixWorld(true);
        const box = new THREE.Box3();
        root.traverse((child) => {
          if ((child as THREE.Mesh).isMesh && child.visible) {
            box.expandByObject(child);
          }
        });
        if (box.isEmpty()) {
          box.setFromObject(root);
        }

        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = currentSpec.targetSize / maxDim;
        root.scale.setScalar(scale);
        root.position.set(
          -center.x * scale,
          -center.y * scale + 0.06,
          -center.z * scale
        );

        // Apply rich anatomical PBR shading tailored to dark clinical studio
        root.traverse((child) => {
          if ((child as THREE.Mesh).isMesh && child.visible) {
            const mesh = child as THREE.Mesh;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((mat) => {
              if (!mat) return;
              if ('envMapIntensity' in mat) {
                (mat as THREE.MeshStandardMaterial).envMapIntensity = 0.45;
              }
              if (mat instanceof THREE.MeshStandardMaterial) {
                const matName = (mat.name || '').toLowerCase();
                if (currentSpec.id === 'skeleton' && !mat.map) {
                  const lum =
                    mat.color.r * 0.299 + mat.color.g * 0.587 + mat.color.b * 0.114;
                  if (lum > 0.85 || lum < 0.15) {
                    mat.color.setHex(0xe5dec9);
                    mat.roughness = 0.52;
                    mat.metalness = 0.05;
                  }
                } else if (currentSpec.id === 'brain' && !mat.map) {
                  // Replace flat default white cortical materials with natural neuro tissue tones
                  if (matName.includes('temporal lobe') || matName === 'brain') {
                    mat.color.setHex(0xdca094);
                    mat.roughness = 0.48;
                    mat.metalness = 0.04;
                  } else if (matName.includes('artery')) {
                    mat.color.setHex(0xdc2626);
                    mat.roughness = 0.35;
                  } else if (matName.includes('nerve')) {
                    mat.color.setHex(0xeab308);
                    mat.roughness = 0.45;
                  } else if (matName.includes('cartilage') || matName.includes('bone')) {
                    mat.color.setHex(0xcbd5e1);
                    mat.roughness = 0.55;
                  } else if (matName.includes('cerebellum')) {
                    mat.color.setHex(0xb8766a);
                    mat.roughness = 0.52;
                  }
                }
              }
              mat.needsUpdate = true;
            });
          }
        });

        loadedModel = root;
        scene.add(root);

        // Ground pedestal flush underneath the lowest visible anatomical point
        root.updateMatrixWorld(true);
        const finalBox = new THREE.Box3();
        root.traverse((child) => {
          if ((child as THREE.Mesh).isMesh && child.visible) {
            finalBox.expandByObject(child);
          }
        });
        const pedestalWidth = Math.max(
          0.95,
          Math.min(1.35, Math.max(finalBox.max.x - finalBox.min.x, finalBox.max.z - finalBox.min.z) * 0.65)
        );
        pedestalGroup.scale.set(pedestalWidth / 1.12, 1, pedestalWidth / 1.12);
        pedestalGroup.position.set(0, finalBox.min.y - 0.045, 0);
        pedestalGroup.visible = true;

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
      baseDiscGeo.dispose();
      baseDiscMat.dispose();
      outerRingGeo.dispose();
      outerRingMat.dispose();
      innerRingGeo.dispose();
      innerRingMat.dispose();
      envTexture.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
    };
  }, [activeSpecimen]);

  return (
    <div className="bg-white border border-slate-300/80 rounded-2xl shadow-md overflow-hidden">
      {/* Top Bar */}
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50">
        <div className="flex items-center gap-2 min-w-0">
          <RotateCw className="w-4 h-4 text-teal-700 animate-[spin_10s_linear_infinite] flex-shrink-0" />
          <span className="text-xs font-semibold text-slate-900 truncate">
            Real 3D Anatomical Viewer
          </span>
          <span className="hidden sm:inline-block text-[10px] font-semibold px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 flex-shrink-0">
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
            className="px-2 py-1 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-[11px] font-medium text-slate-700 flex items-center gap-1 transition-colors"
            title="Reset 3D camera"
          >
            <Maximize2 className="w-3 h-3 text-teal-700" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* High-Contrast Dark PACS Studio Viewport for Crisp Anatomical Rendering */}
      <div className="relative h-[340px] sm:h-[380px] w-full bg-[radial-gradient(ellipse_at_50%_38%,#1e293b_0%,#0b1120_100%)]">
        <div
          ref={mountRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
        />

        {/* Subtle Viewport Spec Stamp */}
        <div className="absolute bottom-3 left-3 pointer-events-none px-2.5 py-1 rounded-md bg-slate-950/65 border border-slate-700/70 text-[10px] font-mono text-teal-300">
          SPECIMEN: {currentSpec.label.toUpperCase()} • CALIBRATED TURNTABLE
        </div>

        {/* Loading Overlay */}
        {isLoadingModel && (
          <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center pointer-events-none">
            <Loader2 className="w-7 h-7 text-teal-400 animate-spin mb-2.5" />
            <p className="text-xs font-semibold text-slate-100">
              Loading 3D {currentSpec.label} Mesh... {loadProgress}%
            </p>
            <div className="w-44 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-teal-400 transition-all duration-200"
                style={{ width: `${Math.max(8, loadProgress)}%` }}
              />
            </div>
          </div>
        )}

        {loadError && (
          <div className="absolute inset-0 flex items-center justify-center p-4 text-center">
            <span className="text-xs text-rose-200 bg-rose-950/80 border border-rose-500/40 px-3 py-2 rounded-lg">
              {loadError}
            </span>
          </div>
        )}
      </div>

      {/* Specimen Selector Tabs */}
      <div className="p-3 bg-slate-50 border-t border-slate-200 grid grid-cols-3 gap-2">
        {SPECIMENS.map((spec) => {
          const isActive = spec.id === activeSpecimen;
          return (
            <button
              key={spec.id}
              type="button"
              onClick={() => setActiveSpecimen(spec.id)}
              className={`px-3 py-2 rounded-xl text-left border transition-all min-w-0 ${
                isActive
                  ? 'bg-teal-700 border-teal-800 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-teal-400 hover:bg-teal-50/40'
              }`}
            >
              <span className="block text-xs font-semibold truncate">{spec.label}</span>
              <span
                className={`block text-[10px] mt-0.5 truncate ${
                  isActive ? 'text-teal-100' : 'text-slate-500'
                }`}
              >
                {spec.subtitle}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
