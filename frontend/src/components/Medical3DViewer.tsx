import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Rotate3d, Layers, Brain, Bone } from 'lucide-react';

type SpecimenMode = 'thorax' | 'cranial' | 'skeletal';

const SPECIMENS: { key: SpecimenMode; label: string; subtitle: string; icon: React.FC<{ className?: string }> }[] = [
  { key: 'thorax', label: 'Thorax & Lungs', subtitle: 'BioViL-T Chest Pipeline', icon: Layers },
  { key: 'cranial', label: 'Cranial / Neuro', subtitle: 'BiomedCLIP Brain MRI/CT', icon: Brain },
  { key: 'skeletal', label: 'Bone & Joint', subtitle: 'All-Body Fracture X-Ray', icon: Bone },
];

export const Medical3DViewer: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<SpecimenMode>('thorax');
  const isDraggingRef = useRef(false);
  const prevMouseRef = useRef({ x: 0, y: 0 });
  const targetRotRef = useRef({ x: 0.15, y: 0.4 });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 340;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 6.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Clinical Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x0f766e, 1.1);
    rimLight.position.set(-5, -2, -4);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0x0284c7, 0.8);
    fillLight.position.set(0, -3, 4);
    scene.add(fillLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Materials (Clean Clinical Palette: Slate Bone, Teal Focus, Sky Tissue)
    const boneMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.35,
      metalness: 0.05,
      clearcoat: 0.25,
    });
    const spineMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.45,
    });
    const tealAccentMat = new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      roughness: 0.25,
      metalness: 0.15,
    });
    const softTissueMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.28,
      roughness: 0.2,
      side: THREE.DoubleSide,
    });
    const wireframeMat = new THREE.MeshBasicMaterial({
      color: 0x0f766e,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x0369a1,
      transparent: true,
      opacity: 0.35,
    });

    const buildThorax = () => {
      // Thoracic Spine Column
      for (let i = -5; i <= 5; i++) {
        const vertebra = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.18, 0.2, 16),
          spineMat
        );
        vertebra.position.set(0, i * 0.26, -0.68);
        rootGroup.add(vertebra);
      }

      // Sternum
      const sternum = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 1.55, 0.1),
        boneMat
      );
      sternum.position.set(0, 0.15, 0.72);
      rootGroup.add(sternum);

      // Curved Bilateral Rib Pairs (6 anatomical pairs)
      for (let r = 0; r < 6; r++) {
        const y = 0.82 - r * 0.31;
        const spread = 0.85 + Math.sin((r / 5) * Math.PI * 0.82) * 0.45;
        const depth = 0.72 + Math.sin((r / 5) * Math.PI * 0.7) * 0.16;

        [-1, 1].forEach((side) => {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.12, y + 0.08, -0.64),
            new THREE.Vector3(side * (spread * 0.85), y + 0.04, -0.35),
            new THREE.Vector3(side * spread, y - 0.06, 0.12),
            new THREE.Vector3(side * (spread * 0.55), y - 0.14, depth * 0.78),
            new THREE.Vector3(side * 0.12, y - 0.12, 0.7),
          ]);
          const ribGeo = new THREE.TubeGeometry(curve, 24, 0.048, 10, false);
          const rib = new THREE.Mesh(ribGeo, boneMat);
          rootGroup.add(rib);
        });
      }

      // Left & Right Translucent Lung Volumes + Wireframe Mesh
      [-1, 1].forEach((side) => {
        const lungGeo = new THREE.SphereGeometry(0.68, 24, 24);
        lungGeo.scale(0.68, 1.38, 0.75);
        const lung = new THREE.Mesh(lungGeo, softTissueMat);
        lung.position.set(side * 0.55, 0.1, -0.02);
        rootGroup.add(lung);

        const lungWire = new THREE.Mesh(lungGeo, wireframeMat);
        lungWire.position.copy(lung.position);
        rootGroup.add(lungWire);
      });

      // Localized Right Lower Lobe Diagnostic Marker Ring
      const roiMarker = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 16, 40), tealAccentMat);
      roiMarker.position.set(-0.55, -0.38, 0.42);
      rootGroup.add(roiMarker);
    };

    const buildCranial = () => {
      // Cerebral Hemispheres
      [-1, 1].forEach((side) => {
        const hemiGeo = new THREE.SphereGeometry(0.95, 28, 24);
        hemiGeo.scale(0.62, 0.88, 1.12);
        const hemi = new THREE.Mesh(hemiGeo, softTissueMat);
        hemi.position.set(side * 0.48, 0.05, 0);
        rootGroup.add(hemi);

        const wire = new THREE.Mesh(hemiGeo, wireframeMat);
        wire.position.copy(hemi.position);
        rootGroup.add(wire);
      });

      // Outer Cranial Reference Shell
      const craniumGeo = new THREE.SphereGeometry(1.32, 24, 20);
      craniumGeo.scale(0.92, 0.96, 1.12);
      const craniumWire = new THREE.Mesh(
        craniumGeo,
        new THREE.MeshBasicMaterial({ color: 0x94a3b8, wireframe: true, transparent: true, opacity: 0.25 })
      );
      rootGroup.add(craniumWire);

      // Axial MRI Slice Plane Ring
      const sliceRing = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.02, 12, 64), ringMat);
      sliceRing.rotation.x = Math.PI / 2;
      sliceRing.position.y = -0.15;
      rootGroup.add(sliceRing);

      // Occipital Focal Lesion Sphere
      const lesion = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 20), tealAccentMat);
      lesion.position.set(-0.42, -0.18, -0.62);
      rootGroup.add(lesion);
    };

    const buildSkeletal = () => {
      // Long Bone Diaphysis (Femur / Humerus representation)
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.22, 2.3, 24),
        boneMat
      );
      shaft.rotation.z = 0.22;
      rootGroup.add(shaft);

      // Proximal Head & Neck
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.55, 20), boneMat);
      neck.position.set(-0.48, 1.15, 0);
      neck.rotation.z = 0.85;
      rootGroup.add(neck);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 24), boneMat);
      head.position.set(-0.74, 1.32, 0);
      rootGroup.add(head);

      // Distal Condyles
      [-0.18, 0.18].forEach((offset) => {
        const condyle = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 20), boneMat);
        condyle.position.set(0.26 + offset, -1.18, 0);
        rootGroup.add(condyle);
      });

      // Cortical Fracture Localization Ring
      const fxRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.032, 16, 48), tealAccentMat);
      fxRing.rotation.x = Math.PI / 2 - 0.2;
      fxRing.position.set(0.02, 0.05, 0);
      rootGroup.add(fxRing);

      const scanHalo = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.014, 12, 64), ringMat);
      scanHalo.rotation.x = Math.PI / 2;
      scanHalo.position.set(0.02, 0.05, 0);
      rootGroup.add(scanHalo);
    };

    if (mode === 'thorax') buildThorax();
    else if (mode === 'cranial') buildCranial();
    else buildSkeletal();

    // Base Orbit Ring
    const baseRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.85, 0.012, 12, 80),
      new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.65 })
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = -1.75;
    scene.add(baseRing);

    let animFrame = 0;
    const animate = () => {
      animFrame = requestAnimationFrame(animate);
      if (!isDraggingRef.current) {
        targetRotRef.current.y += 0.0055;
      }
      rootGroup.rotation.y += (targetRotRef.current.y - rootGroup.rotation.y) * 0.1;
      rootGroup.rotation.x += (targetRotRef.current.x - rootGroup.rotation.x) * 0.1;
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animFrame);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, [mode]);

  const onPointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    prevMouseRef.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - prevMouseRef.current.x;
    const dy = e.clientY - prevMouseRef.current.y;
    targetRotRef.current.y += dx * 0.01;
    targetRotRef.current.x = Math.max(-0.6, Math.min(0.6, targetRotRef.current.x + dy * 0.01));
    prevMouseRef.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = () => {
    isDraggingRef.current = false;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Top Specimen Bar */}
      <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
        <div className="flex items-center gap-2">
          <Rotate3d className="w-4 h-4 text-teal-700" />
          <span className="text-xs font-semibold text-slate-800">
            Interactive 3D Anatomical Preview
          </span>
        </div>
        <span className="text-[11px] text-slate-500">Drag to rotate</span>
      </div>

      {/* 3D Canvas */}
      <div
        ref={mountRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        className="w-full h-[300px] sm:h-[330px] cursor-grab active:cursor-grabbing bg-gradient-to-b from-slate-50 to-teal-50/30 select-none"
      />

      {/* Modality Switcher */}
      <div className="p-2.5 border-t border-slate-100 bg-white grid grid-cols-3 gap-2">
        {SPECIMENS.map((s) => {
          const Icon = s.icon;
          const active = mode === s.key;
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => setMode(s.key)}
              className={`px-2.5 py-2 rounded-xl border text-left transition-all ${
                active
                  ? 'bg-teal-50 border-teal-600/40 text-teal-900 shadow-xs'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-teal-700' : 'text-slate-400'}`} />
                <span className="truncate">{s.label}</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5 truncate">{s.subtitle}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
