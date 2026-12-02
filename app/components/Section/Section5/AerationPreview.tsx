"use client";

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { useEffect, useRef } from "react";

interface Bubble {
  mesh: THREE.Mesh;
  phase: number;
  speed: number;
  x: number;
  z: number;
}

export default function AerationPreview() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    mount.textContent = "";
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      mount.textContent =
        "WebGL tidak tersedia di browser ini, sehingga model 3D blower tidak dapat ditampilkan.";
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(2.7, 2.35, 3.7);
    camera.lookAt(0, 0.65, 0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.setAttribute(
      "aria-label",
      "Blower kolam 3D mengalirkan udara ke diffuser dan menghasilkan gelembung",
    );
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 2));
    const keyLight = new THREE.DirectionalLight(0xffffff, 3);
    keyLight.position.set(-3, 5, 4);
    scene.add(keyLight);

    const blowerBodyMaterial = new THREE.MeshStandardMaterial({
      color: 0x16865f,
      roughness: 0.32,
      metalness: 0.12,
    });
    const blowerLidMaterial = new THREE.MeshStandardMaterial({
      color: 0x176c50,
      roughness: 0.3,
      metalness: 0.1,
    });
    const blackMaterial = new THREE.MeshStandardMaterial({
      color: 0x161b22,
      roughness: 0.48,
    });
    const ribMaterial = new THREE.MeshStandardMaterial({
      color: 0x239c70,
      roughness: 0.35,
    });
    const labelMaterial = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.6,
    });
    const hoseMaterial = new THREE.MeshStandardMaterial({
      color: 0x20252d,
      roughness: 0.55,
    });
    const diffuserMaterial = new THREE.MeshStandardMaterial({
      color: 0x252a32,
      roughness: 0.42,
      metalness: 0.12,
    });
    const bubbleMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xe0f7ff,
      emissive: 0x5bb8d1,
      emissiveIntensity: 0.35,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.78,
      clearcoat: 1,
    });

    const addMesh = (
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      position: THREE.Vector3,
      rotation?: THREE.Euler,
    ) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.copy(position);
      if (rotation) mesh.rotation.copy(rotation);
      scene.add(mesh);
      return mesh;
    };

    const blowerX = -1;
    addMesh(
      new RoundedBoxGeometry(1.18, 0.8, 0.88, 5, 0.1),
      blowerBodyMaterial,
      new THREE.Vector3(blowerX, 0.48, 0),
    );
    addMesh(
      new RoundedBoxGeometry(1.22, 0.2, 0.92, 5, 0.09),
      blowerLidMaterial,
      new THREE.Vector3(blowerX, 0.96, 0),
    );
    for (let index = 0; index < 6; index += 1) {
      addMesh(
        new RoundedBoxGeometry(0.055, 0.49, 0.07, 3, 0.025),
        ribMaterial,
        new THREE.Vector3(blowerX - 0.43 + index * 0.17, 0.46, 0.445),
      );
    }
    addMesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.12, 24),
      blackMaterial,
      new THREE.Vector3(blowerX + 0.12, 1.12, -0.08),
    );
    addMesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.28, 20),
      blowerLidMaterial,
      new THREE.Vector3(-0.34, 0.48, 0),
      new THREE.Euler(0, 0, -Math.PI / 2),
    );
    addMesh(
      new THREE.BoxGeometry(0.35, 0.18, 0.025),
      labelMaterial,
      new THREE.Vector3(blowerX + 0.26, 0.49, 0.454),
    );

    for (const xOffset of [-0.42, 0.42]) {
      for (const zOffset of [-0.3, 0.3]) {
        addMesh(
          new THREE.CylinderGeometry(0.07, 0.07, 0.1, 16),
          blackMaterial,
          new THREE.Vector3(blowerX + xOffset, 0.05, zOffset),
        );
      }
    }

    const diffuserX = 1.2;
    const bubbleStartY = 0.2;
    const bubbleRiseHeight = 1.15;

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.2, 0.48, 0),
      new THREE.Vector3(0.04, 0.46, 0),
      new THREE.Vector3(0.3, 0.32, 0),
      new THREE.Vector3(0.55, 0.1, 0),
      new THREE.Vector3(diffuserX - 0.46, 0.08, 0),
    ]);
    addMesh(
      new THREE.TubeGeometry(hoseCurve, 36, 0.035, 8, false),
      hoseMaterial,
      new THREE.Vector3(0, 0, 0),
    );

    addMesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.92, 18),
      diffuserMaterial,
      new THREE.Vector3(diffuserX, 0.08, 0),
      new THREE.Euler(0, 0, -Math.PI / 2),
    );
    for (let index = 0; index < 9; index += 1) {
      addMesh(
        new THREE.SphereGeometry(0.025, 8, 8),
        blackMaterial,
        new THREE.Vector3(diffuserX - 0.4 + index * 0.1, 0.12, 0),
      );
    }

    const bubbles: Bubble[] = [];
    for (let index = 0; index < 36; index += 1) {
      const x = diffuserX - 0.42 + (index % 9) * 0.105;
      const z = ((index % 3) - 1) * 0.1;
      const bubble = addMesh(
        new THREE.SphereGeometry(0.04 + (index % 3) * 0.012, 12, 12),
        bubbleMaterial,
        new THREE.Vector3(x, bubbleStartY, z),
      );
      bubble.renderOrder = 2;
      bubbles.push({
        mesh: bubble,
        phase: index / 36,
        speed: 0.26 + (index % 4) * 0.025,
        x,
        z,
      });
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.35;
    controls.target.set(0, 0.65, 0);
    controls.minDistance = 3.2;
    controls.maxDistance = 9;
    controls.maxPolarAngle = Math.PI * 0.48;

    const resizeObserver = new ResizeObserver(() => {
      const width = mount.clientWidth || 430;
      const height = mount.clientHeight || 280;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });
    resizeObserver.observe(mount);
    const width = mount.clientWidth || 430;
    const height = mount.clientHeight || 280;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);

    let animationFrame = 0;
    const startedAt = performance.now();
    const render = () => {
      const elapsed = (performance.now() - startedAt) / 1000;
      for (const bubble of bubbles) {
        const progress = (elapsed * bubble.speed + bubble.phase) % 1;
        bubble.mesh.position.set(
          bubble.x + Math.sin(elapsed * 2 + bubble.phase * 20) * 0.025,
          bubbleStartY + progress * bubbleRiseHeight,
          bubble.z + Math.cos(elapsed * 1.7 + bubble.phase * 18) * 0.02,
        );
        bubble.mesh.scale.setScalar(0.85 + progress * 0.45);
      }
      controls.update();
      renderer.render(scene, camera);
      animationFrame = window.requestAnimationFrame(render);
    };
    render();

    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      controls.dispose();
      scene.traverse((object) => {
        if (
          object instanceof THREE.Mesh ||
          object instanceof THREE.Line ||
          object instanceof THREE.LineSegments
        ) {
          object.geometry.dispose();
        }
      });
      blowerBodyMaterial.dispose();
      blowerLidMaterial.dispose();
      blackMaterial.dispose();
      ribMaterial.dispose();
      labelMaterial.dispose();
      hoseMaterial.dispose();
      diffuserMaterial.dispose();
      bubbleMaterial.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="h-[280px] w-full touch-none text-center text-sm text-slate-300"
    />
  );
}
