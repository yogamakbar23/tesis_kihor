import Image from "next/image";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { useEffect, useRef, useState } from "react";
import InputSatuan from "../../InputSatuan";
import InputSatuanToggle from "../../InputSatuanToggle";
import { parseLocalizedNumber } from "../../../utils/number";

export type BentukKolam =
  | "persegi"
  | "persegi-panjang"
  | "lingkaran"
  | "kerucut"
  | "custom";

export type DimensiKolam =
  | {
      shape: "persegi" | "persegi-panjang";
      length: number;
      width: number;
      height: number;
      waterDepth: number;
    }
  | {
      shape: "lingkaran";
      diameter: number;
      height: number;
      waterDepth: number;
    }
  | {
      shape: "kerucut";
      diameter: number;
      upperHeight: number;
      coneHeight: number;
      waterDepth: number;
    }
  | { shape: "custom" };

interface Section2Props {
  onBack: () => void;
  onComplete: (
    bentuk: BentukKolam,
    volumeKolam: number,
    volumeAir: number,
    dimensi: DimensiKolam,
  ) => void;
}

type PreviewShape = "persegi" | "lingkaran" | "kerucut";
type PreviewFish = "lele" | "nila";

interface FishSwimmer {
  sprite: THREE.Sprite;
  phase: number;
  speed: number;
  radiusX: number;
  radiusZ: number;
  centerY: number;
  bob: number;
}

export interface Tank3DPreviewProps {
  shape: PreviewShape;
  fish?: PreviewFish;
  waterDepth: number;
  length: number;
  width: number;
  diameter: number;
  upperHeight: number;
  coneHeight: number;
}

export function Tank3DPreview({
  shape,
  fish,
  waterDepth,
  length,
  width,
  diameter,
  upperHeight,
  coneHeight,
}: Tank3DPreviewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const fishSwimmersRef = useRef<FishSwimmer[]>([]);
  const waterGroupRef = useRef<THREE.Group | null>(null);
  const waterMaterialRef = useRef<THREE.MeshPhysicalMaterial | null>(null);

  const totalHeight =
    shape === "kerucut" ? upperHeight + coneHeight : upperHeight;
  const footprintWidth = shape === "persegi" ? length : diameter;
  const footprintDepth = shape === "persegi" ? width : diameter;
  const largestDimension = Math.max(
    footprintWidth,
    footprintDepth,
    totalHeight,
    1,
  );
  const scale = 2.4 / largestDimension;
  const tankWidth = footprintWidth * scale;
  const tankDepth = footprintDepth * scale;
  const tankHeight = totalHeight * scale;
  const coneHeightModel = coneHeight * scale;
  const upperHeightModel =
    shape === "kerucut" ? upperHeight * scale : tankHeight;
  const radius = Math.min(tankWidth, tankDepth) / 2;
  const wallThickness = Math.min(tankWidth, tankDepth) * 0.045;
  const innerWidth = tankWidth - wallThickness * 2;
  const innerDepth = tankDepth - wallThickness * 2;
  const innerRadius = radius - wallThickness;
  const waterDepthModel = Math.min(
    Math.max(waterDepth * scale, 0),
    tankHeight - wallThickness,
  );

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    mount.textContent = "";
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      mount.textContent =
        "WebGL tidak tersedia di browser ini, sehingga visualisasi 3D tidak dapat ditampilkan.";
      return;
    }

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    const size = Math.max(tankWidth, tankDepth, tankHeight);
    camera.position.set(size * 1.8, size * 1.55, size * 1.8);
    camera.lookAt(0, tankHeight * 0.42, 0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute("role", "img");
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 2));
    const keyLight = new THREE.DirectionalLight(0xffffff, 3);
    keyLight.position.set(-3, 5, 4);
    scene.add(keyLight);

    const tankMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      metalness: 0.08,
      roughness: 0.2,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const outlineMaterial = new THREE.LineBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.75,
    });
    const addOutline = (points: THREE.Vector3[], closed = false) => {
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      scene.add(
        closed
          ? new THREE.LineLoop(geometry, outlineMaterial)
          : new THREE.LineSegments(geometry, outlineMaterial),
      );
    };
    const addCircleOutline = (y: number) => {
      const points = Array.from({ length: 48 }, (_, index) => {
        const angle = (index / 48) * Math.PI * 2;
        return new THREE.Vector3(
          Math.cos(angle) * radius,
          y,
          Math.sin(angle) * radius,
        );
      });
      addOutline(points, true);
    };

    if (shape === "persegi") {
      const addWall = (
        geometry: THREE.BoxGeometry,
        x: number,
        y: number,
        z: number,
      ) => {
        const wall = new THREE.Mesh(geometry, tankMaterial);
        wall.position.set(x, y, z);
        scene.add(wall);
      };
      addWall(
        new THREE.BoxGeometry(wallThickness, tankHeight, tankDepth),
        -tankWidth / 2 + wallThickness / 2,
        tankHeight / 2,
        0,
      );
      addWall(
        new THREE.BoxGeometry(wallThickness, tankHeight, tankDepth),
        tankWidth / 2 - wallThickness / 2,
        tankHeight / 2,
        0,
      );
      addWall(
        new THREE.BoxGeometry(tankWidth, tankHeight, wallThickness),
        0,
        tankHeight / 2,
        -tankDepth / 2 + wallThickness / 2,
      );
      addWall(
        new THREE.BoxGeometry(tankWidth, tankHeight, wallThickness),
        0,
        tankHeight / 2,
        tankDepth / 2 - wallThickness / 2,
      );
      addWall(
        new THREE.BoxGeometry(tankWidth, wallThickness, tankDepth),
        0,
        wallThickness / 2,
        0,
      );
      addOutline(
        [
          new THREE.Vector3(-tankWidth / 2, tankHeight, -tankDepth / 2),
          new THREE.Vector3(tankWidth / 2, tankHeight, -tankDepth / 2),
          new THREE.Vector3(tankWidth / 2, tankHeight, tankDepth / 2),
          new THREE.Vector3(-tankWidth / 2, tankHeight, tankDepth / 2),
        ],
        true,
      );
    } else if (shape === "lingkaran") {
      const cylinderWall = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, tankHeight, 48, 1, true),
        tankMaterial,
      );
      cylinderWall.position.y = tankHeight / 2;
      scene.add(cylinderWall);
      const floor = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, wallThickness, 48),
        tankMaterial,
      );
      floor.position.y = wallThickness / 2;
      scene.add(floor);
      addCircleOutline(tankHeight);
      addCircleOutline(0);
    } else {
      const coneWall = new THREE.Mesh(
        new THREE.ConeGeometry(radius, coneHeightModel, 48, 1, true),
        tankMaterial,
      );
      coneWall.geometry.rotateX(Math.PI);
      coneWall.position.y = coneHeightModel / 2;
      scene.add(coneWall);

      const cylinderWall = new THREE.Mesh(
        new THREE.CylinderGeometry(
          radius,
          radius,
          upperHeightModel,
          48,
          1,
          true,
        ),
        tankMaterial,
      );
      cylinderWall.position.y = coneHeightModel + upperHeightModel / 2;
      scene.add(cylinderWall);
      addCircleOutline(tankHeight);
      addCircleOutline(coneHeightModel);

      const coneRays: THREE.Vector3[] = [];
      const cylinderEdges: THREE.Vector3[] = [];
      for (let index = 0; index < 8; index += 1) {
        const angle = (index / 8) * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        coneRays.push(
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(x, coneHeightModel, z),
        );
        cylinderEdges.push(
          new THREE.Vector3(x, coneHeightModel, z),
          new THREE.Vector3(x, tankHeight, z),
        );
      }
      addOutline(coneRays);
      addOutline(cylinderEdges);
    }

    const waterMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x06b6d4,
      metalness: 0.05,
      roughness: 0.16,
      transparent: true,
      opacity: 0.82,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      depthWrite: false,
    });
    const waterGroup = new THREE.Group();
    scene.add(waterGroup);
    waterGroupRef.current = waterGroup;
    waterMaterialRef.current = waterMaterial;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.45;
    controls.target.set(0, tankHeight * 0.42, 0);
    controls.minDistance = size * 1.2;
    controls.maxDistance = size * 5;
    controls.maxPolarAngle = Math.PI * 0.48;

    const resizeObserver = new ResizeObserver(() => {
      const renderWidth = mount.clientWidth || 360;
      const renderHeight = mount.clientHeight || 260;
      camera.aspect = renderWidth / renderHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(renderWidth, renderHeight);
    });
    resizeObserver.observe(mount);
    const renderWidth = mount.clientWidth || 360;
    const renderHeight = mount.clientHeight || 260;
    camera.aspect = renderWidth / renderHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(renderWidth, renderHeight);

    let animationFrame = 0;
    const startedAt = performance.now();
    const render = () => {
      const elapsed = (performance.now() - startedAt) / 1000;
      for (const swimmer of fishSwimmersRef.current) {
        const angle = elapsed * swimmer.speed + swimmer.phase;
        swimmer.sprite.position.set(
          Math.sin(angle) * swimmer.radiusX,
          swimmer.centerY +
            Math.sin(elapsed * 1.5 + swimmer.phase) * swimmer.bob,
          Math.cos(angle) * swimmer.radiusZ,
        );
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
      waterMaterial.dispose();
      tankMaterial.dispose();
      outlineMaterial.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      sceneRef.current = null;
      fishSwimmersRef.current = [];
      waterGroupRef.current = null;
      waterMaterialRef.current = null;
    };
  }, [
    coneHeightModel,
    radius,
    shape,
    tankDepth,
    tankHeight,
    tankWidth,
    upperHeightModel,
    wallThickness,
  ]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !fish || waterDepthModel <= 0.12) return;

    let cancelled = false;
    let fishMaterial: THREE.SpriteMaterial | null = null;
    const fishSprites: THREE.Sprite[] = [];
    const texture = new THREE.TextureLoader().load(
      `/images/${fish}.png`,
      (loadedTexture) => {
        if (cancelled) {
          loadedTexture.dispose();
          return;
        }

        loadedTexture.colorSpace = THREE.SRGBColorSpace;
        fishMaterial = new THREE.SpriteMaterial({
          map: loadedTexture,
          transparent: true,
          alphaTest: 0.08,
          depthWrite: false,
        });

        const aspectRatio =
          loadedTexture.image.width / loadedTexture.image.height || 1;
        const bottomY = shape === "kerucut" ? 0 : wallThickness;
        const topY = bottomY + waterDepthModel;

        for (let index = 0; index < 4; index += 1) {
          const level = 0.35 + index * 0.13;
          const baseY = bottomY + waterDepthModel * level;
          const waterRadius =
            shape === "kerucut" && baseY < coneHeightModel
              ? innerRadius * (baseY / coneHeightModel)
              : innerRadius;
          const fishWidth = Math.min(
            Math.min(innerWidth, innerDepth) * 0.42,
            waterRadius * 1.05,
            waterDepthModel * 0.6 * aspectRatio,
          );
          const fishHeight = fishWidth / aspectRatio;
          const centerY = THREE.MathUtils.clamp(
            baseY,
            bottomY + fishHeight / 2,
            topY - fishHeight / 2,
          );
          const swimRadiusX =
            shape === "persegi"
              ? Math.max(0, innerWidth / 2 - fishWidth * 0.6) * 0.72
              : Math.max(0, waterRadius - fishWidth * 0.6) * 0.72;
          const swimRadiusZ =
            shape === "persegi"
              ? Math.max(0, innerDepth / 2 - fishWidth * 0.6) * 0.72
              : Math.max(0, waterRadius - fishWidth * 0.6) * 0.72;
          const size = 1 - (index % 2) * 0.12;
          const sprite = new THREE.Sprite(fishMaterial);
          sprite.scale.set(fishWidth * size, fishHeight * size, 1);
          scene.add(sprite);
          fishSprites.push(sprite);
          fishSwimmersRef.current.push({
            sprite,
            phase: (index / 4) * Math.PI * 2,
            speed: 0.35 + index * 0.025,
            radiusX: swimRadiusX,
            radiusZ: swimRadiusZ,
            centerY,
            bob: Math.min(fishHeight * 0.08, waterDepthModel * 0.025),
          });
        }
      },
      undefined,
      (error) => {
        if (!cancelled) {
          console.error(`Gagal memuat tekstur ikan ${fish}.`, error);
        }
      },
    );

    return () => {
      cancelled = true;
      for (const sprite of fishSprites) {
        scene.remove(sprite);
      }
      fishSwimmersRef.current = fishSwimmersRef.current.filter(
        ({ sprite }) => !fishSprites.includes(sprite),
      );
      fishMaterial?.dispose();
      texture.dispose();
    };
  }, [
    coneHeightModel,
    fish,
    innerDepth,
    innerRadius,
    innerWidth,
    shape,
    wallThickness,
    waterDepthModel,
  ]);

  useEffect(() => {
    const waterGroup = waterGroupRef.current;
    const waterMaterial = waterMaterialRef.current;
    if (!waterGroup || !waterMaterial) return;

    for (const child of [...waterGroup.children]) {
      if (child instanceof THREE.Mesh) child.geometry.dispose();
      waterGroup.remove(child);
    }

    const fillHeight = waterDepthModel;
    const addWater = (geometry: THREE.BufferGeometry, y: number) => {
      const water = new THREE.Mesh(geometry, waterMaterial);
      water.position.y = y;
      waterGroup.add(water);
    };

    if (fillHeight > 0 && shape === "persegi") {
      addWater(
        new THREE.BoxGeometry(innerWidth, fillHeight, innerDepth),
        wallThickness + fillHeight / 2,
      );
    } else if (fillHeight > 0 && shape === "lingkaran") {
      addWater(
        new THREE.CylinderGeometry(innerRadius, innerRadius, fillHeight, 48),
        wallThickness + fillHeight / 2,
      );
    } else if (fillHeight > 0 && shape === "kerucut") {
      const coneFillHeight = Math.min(fillHeight, coneHeightModel);
      if (coneFillHeight > 0) {
        const waterCone = new THREE.ConeGeometry(
          innerRadius * (coneFillHeight / coneHeightModel),
          coneFillHeight,
          48,
        );
        waterCone.rotateX(Math.PI);
        addWater(waterCone, coneFillHeight / 2);
      }
      const cylinderFillHeight = fillHeight - coneHeightModel;
      if (cylinderFillHeight > 0) {
        addWater(
          new THREE.CylinderGeometry(
            innerRadius,
            innerRadius,
            cylinderFillHeight,
            48,
          ),
          coneHeightModel + cylinderFillHeight / 2,
        );
      }
    }

    const canvas = mountRef.current?.querySelector("canvas");
    canvas?.setAttribute(
      "aria-label",
      `Visualisasi 3D bak ${shape}, kedalaman air ${waterDepth} meter`,
    );
  }, [
    coneHeightModel,
    innerDepth,
    innerRadius,
    innerWidth,
    shape,
    wallThickness,
    waterDepth,
    waterDepthModel,
  ]);

  return (
    <div
      ref={mountRef}
      className="flex h-[260px] w-full items-center justify-center text-center text-sm text-slate-300 touch-none"
    />
  );
}

export default function Section2({ onBack, onComplete }: Section2Props) {
  const [bentuk, setBentuk] = useState<BentukKolam>("persegi");

  const [panjang, setPanjang] = useState("");
  const [lebar, setLebar] = useState("");
  const [diameter, setDiameter] = useState("");
  const [tinggi, setTinggi] = useState("");
  const [tinggiAtas, setTinggiAtas] = useState("");
  const [tinggiBawah, setTinggiBawah] = useState("");
  const [kedalamanAir, setKedalamanAir] = useState("");
  const [volumeKolamCustom, setVolumeKolamCustom] = useState("");
  const [satuanKedalaman, setSatuanKedalaman] = useState("%");

  const previewShape: PreviewShape | null =
    bentuk === "persegi" || bentuk === "lingkaran" || bentuk === "kerucut"
      ? bentuk
      : null;
  const tinggiVisualisasi =
    bentuk === "kerucut"
      ? parseLocalizedNumber(tinggiAtas) + parseLocalizedNumber(tinggiBawah)
      : parseLocalizedNumber(tinggi);
  const kedalamanAirBak = parseLocalizedNumber(kedalamanAir);
  const kedalamanAirVisualisasi =
    bentuk === "kerucut"
      ? kedalamanAirBak / 100
      : satuanKedalaman === "%"
        ? (tinggiVisualisasi * kedalamanAirBak) / 100
        : kedalamanAirBak / 100;
  const isKedalamanVisualisasiValid =
    previewShape !== null &&
    tinggiVisualisasi > 0 &&
    kedalamanAirVisualisasi > 0 &&
    kedalamanAirVisualisasi <= tinggiVisualisasi &&
    (bentuk === "kerucut" || satuanKedalaman !== "%" || kedalamanAirBak <= 100);
  const kedalamanAirPreview = isKedalamanVisualisasiValid
    ? kedalamanAirVisualisasi
    : 0;
  const rasioAir = isKedalamanVisualisasiValid
    ? kedalamanAirVisualisasi / tinggiVisualisasi
    : 0;

  const hitungVolume = () => {
    const t = parseLocalizedNumber(tinggi);
    const kedalaman = parseLocalizedNumber(kedalamanAir);

    if (bentuk === "kerucut") {
      const d = parseLocalizedNumber(diameter);
      const tAtas = parseLocalizedNumber(tinggiAtas);
      const tBawah = parseLocalizedNumber(tinggiBawah);
      const kedalamanMeter = kedalaman / 100;

      if (
        !diameter ||
        !tinggiAtas ||
        !tinggiBawah ||
        !kedalamanAir ||
        !Number.isFinite(d) ||
        !Number.isFinite(tAtas) ||
        !Number.isFinite(tBawah) ||
        !Number.isFinite(kedalamanMeter) ||
        d <= 0 ||
        tAtas <= 0 ||
        tBawah <= 0 ||
        kedalaman <= 0
      ) {
        alert("Masukkan diameter, tinggi kolam, dan kedalaman air yang valid.");
        return;
      }

      if (kedalamanMeter < tBawah || kedalamanMeter > tAtas + tBawah) {
        alert(
          "Kedalaman air harus minimal setinggi kerucut bawah dan tidak melebihi tinggi total kolam.",
        );
        return;
      }

      const luasPenampang = Math.PI * Math.pow(d / 2, 2);
      const volumeAtas = luasPenampang * tAtas;
      const volumeBawah = (luasPenampang * tBawah) / 3;
      const volumeKolam = volumeAtas + volumeBawah;
      const ketinggianAirAtas = kedalamanMeter - tBawah;
      const volumeAir = volumeBawah + luasPenampang * ketinggianAirAtas;

      onComplete("kerucut", volumeKolam, volumeAir, {
        shape: "kerucut",
        diameter: d,
        upperHeight: tAtas,
        coneHeight: tBawah,
        waterDepth: kedalamanMeter,
      });
      return;
    }

    if (bentuk === "custom") {
      const volumeKolam = parseLocalizedNumber(volumeKolamCustom);

      if (
        !volumeKolamCustom ||
        !Number.isFinite(volumeKolam) ||
        volumeKolam <= 0 ||
        !kedalamanAir ||
        !Number.isFinite(kedalaman) ||
        kedalaman <= 0 ||
        kedalaman > 100
      ) {
        alert("Masukkan volume kolam dan kedalaman air (1-100%) yang valid.");
        return;
      }

      onComplete("custom", volumeKolam, volumeKolam * (kedalaman / 100), {
        shape: "custom",
      });
      return;
    }

    if (
      !tinggi ||
      !kedalamanAir ||
      !Number.isFinite(t) ||
      !Number.isFinite(kedalaman) ||
      t <= 0 ||
      kedalaman <= 0
    ) {
      alert("Masukkan tinggi dan kedalaman air yang valid.");
      return;
    }

    let kedalamanMeter = 0;

    if (satuanKedalaman === "%") {
      if (kedalaman > 100) {
        alert("Kedalaman air dalam persen tidak boleh lebih dari 100%.");
        return;
      }
      kedalamanMeter = t * (kedalaman / 100);
    } else {
      kedalamanMeter = kedalaman / 100;
      if (kedalamanMeter > t) {
        alert(`Kedalaman air tidak boleh lebih dari ${t * 100} cm.`);
        return;
      }
    }

    const rasioKedalaman = kedalamanMeter / t;

    if (rasioKedalaman <= 0 || rasioKedalaman > 1) {
      alert("Periksa kembali tinggi dan kedalaman air.");
      return;
    }

    let volumeKolam = 0;
    let volumeAir = 0;

    if (bentuk === "persegi") {
      const p = parseLocalizedNumber(panjang);
      const l = parseLocalizedNumber(lebar);

      if (
        !panjang ||
        !lebar ||
        !Number.isFinite(p) ||
        !Number.isFinite(l) ||
        p <= 0 ||
        l <= 0
      ) {
        alert("Masukkan panjang dan lebar yang valid.");
        return;
      }

      volumeKolam = p * l * t;
      volumeAir = volumeKolam * rasioKedalaman;
      const bentukFinal = p === l ? "persegi" : "persegi-panjang";
      onComplete(bentukFinal, volumeKolam, volumeAir, {
        shape: bentukFinal,
        length: p,
        width: l,
        height: t,
        waterDepth: kedalamanMeter,
      });
      return;
    } else {
      const d = parseLocalizedNumber(diameter);

      if (!diameter || !Number.isFinite(d) || d <= 0) {
        alert("Masukkan diameter yang valid.");
        return;
      }

      volumeKolam = Math.PI * Math.pow(d / 2, 2) * t;
      volumeAir = volumeKolam * rasioKedalaman;
      onComplete("lingkaran", volumeKolam, volumeAir, {
        shape: "lingkaran",
        diameter: d,
        height: t,
        waterDepth: kedalamanMeter,
      });
    }
  };

  return (
    <section className="flex text-white justify-center gap-35">
      <div className="w-full max-w-[420px]">
        <h3 className="text-3xl mb-2 font-bold">
          Silakan Pilih dan Hitung Volume Kolam Anda
        </h3>
        <p className="">
          {" "}
          Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam,
          quod.
        </p>
        {previewShape ? (
          <div className="mt-6 rounded-xl border border-white/20 bg-slate-950/20 p-4">
            <Tank3DPreview
              shape={previewShape}
              waterDepth={kedalamanAirPreview}
              length={parseLocalizedNumber(panjang) || 1}
              width={parseLocalizedNumber(lebar) || 1}
              diameter={parseLocalizedNumber(diameter) || 1}
              upperHeight={
                bentuk === "kerucut"
                  ? parseLocalizedNumber(tinggiAtas) || 1
                  : parseLocalizedNumber(tinggi) || 1
              }
              coneHeight={parseLocalizedNumber(tinggiBawah) || 1}
            />
            <div className="mt-2 flex justify-between text-sm text-slate-200">
              <span className="capitalize">
                {previewShape === "persegi"
                  ? `Panjang: ${panjang || "-"} m x Lebar: ${lebar || "-"} m`
                  : previewShape === "lingkaran"
                    ? `Diameter: ${diameter || "-"} m x Tinggi: ${tinggi || "-"} m`
                    : `Diameter: ${diameter || "-"} m x Tinggi total: ${tinggiVisualisasi || "-"} m`}
              </span>
              <span>Kedalaman: {Math.round(rasioAir * 100)}%</span>
            </div>
          </div>
        ) : (
          <p className="mt-6 rounded-xl border border-white/20 bg-slate-950/20 p-4 text-sm text-slate-200">
            Visualisasi 3D tersedia untuk bak persegi, tabung, dan kerucut.
          </p>
        )}
      </div>
      <div className="flex flex-col gap-4">
        <div className="flex gap-4">
          <button
            onClick={() => setBentuk("persegi")}
            className={`flex h-28 w-28 shrink-0 cursor-pointer items-center justify-center rounded-lg p-4 transition-opacity ${
              bentuk === "persegi"
                ? "bg-blue-500 opacity-100 hover:bg-blue-700"
                : "bg-blue-500 opacity-40 hover:opacity-70"
            }`}
          >
            {" "}
            <Image
              src="/images/kolam_kotak.png"
              alt="Kolam persegi"
              width={1254}
              height={1254}
              className="h-20 w-20 object-contain"
            />
          </button>
          <button
            onClick={() => setBentuk("lingkaran")}
            className={`flex h-28 w-28 shrink-0 cursor-pointer items-center justify-center rounded-lg p-4 transition-opacity ${
              bentuk === "lingkaran"
                ? "bg-blue-500 opacity-100 hover:bg-blue-700"
                : "bg-blue-500 opacity-40 hover:opacity-70"
            }`}
          >
            {" "}
            <Image
              src="/images/kolam_tabung.png"
              alt="Kolam lingkaran"
              width={1254}
              height={1254}
              className="h-20 w-20 object-contain"
            />
          </button>
          <button
            onClick={() => setBentuk("kerucut")}
            className={`flex h-28 w-28 shrink-0 cursor-pointer items-center justify-center rounded-lg p-4 transition-opacity ${
              bentuk === "kerucut"
                ? "bg-blue-500 opacity-100 hover:bg-blue-700"
                : "bg-blue-500 opacity-40 hover:opacity-70"
            }`}
          >
            {" "}
            <Image
              src="/images/kolam_kerucut.png"
              alt="Kolam berbentuk kerucut"
              width={1024}
              height={1536}
              className="h-20 w-20 object-contain"
            />
          </button>
          <button
            type="button"
            onClick={() => {
              setBentuk("custom");
              setSatuanKedalaman("%");
              setKedalamanAir("");
            }}
            className={`cursor-pointer rounded-lg px-5 font-bold transition-opacity ${
              bentuk === "custom"
                ? "bg-blue-500 opacity-100 hover:bg-blue-700"
                : "bg-blue-500 opacity-40 hover:opacity-70"
            }`}
          >
            Custom
          </button>
        </div>

        <div className="grid grid-cols-[150px_1fr] gap-x-4 gap-y-3">
          {bentuk === "custom" && (
            <>
              <label className="self-center">Volume Kolam</label>
              <InputSatuan
                id="volumeKolam"
                min={0.1}
                step={0.1}
                value={volumeKolamCustom}
                onChange={setVolumeKolamCustom}
                placeholder={"Masukkan meter kubik"}
                satuan={"m³"}
              />
              <label className="self-center">Kedalaman Air</label>
              <InputSatuan
                id="kedalamanAir"
                value={kedalamanAir}
                onChange={setKedalamanAir}
                placeholder={"Masukkan persentase (0.1-100%)"}
                satuan={"%"}
                min={0.1}
                max={100}
                step={0.1}
              />
            </>
          )}
          {bentuk === "persegi" && (
            <>
              <label className="self-center">Panjang</label>

              <InputSatuan
                id="panjang"
                value={panjang}
                onChange={setPanjang}
                placeholder={"Masukkan meter"}
                satuan={"m"}
                min={0.1}
                step={0.1}
              />
              <label className="self-center">Lebar</label>
              <InputSatuan
                id="lebar"
                value={lebar}
                onChange={setLebar}
                placeholder={"Masukkan meter"}
                satuan={"m"}
                min={0.1}
                step={0.1}
              />
              <label className="self-center">Tinggi</label>
              <InputSatuan
                id="tinggi"
                value={tinggi}
                onChange={setTinggi}
                placeholder={"Masukkan meter"}
                satuan={"m"}
                min={0.1}
                step={0.1}
              />
              <label className="self-center"> Kedalaman Air</label>

              <InputSatuanToggle
                id="kedalamanAir"
                value={kedalamanAir}
                onChange={setKedalamanAir}
                satuan={satuanKedalaman}
                onSatuanChange={setSatuanKedalaman}
                placeholder={`Masukkan ${satuanKedalaman === "%" ? "persentase (0.1-100%)" : "centimeter"}`}
                min={0.1}
                max={100}
                step={0.1}
                pilihanSatuan={["%", "cm"]}
              />
            </>
          )}{" "}
          {bentuk === "lingkaran" && (
            <>
              <label className="self-center">Diameter</label>
              <InputSatuan
                id="diameter"
                value={diameter}
                onChange={setDiameter}
                placeholder={"Masukkan meter"}
                satuan={"m"}
                min={0.1}
                step={0.1}
              />
              <label className="self-center">Tinggi</label>
              <InputSatuan
                id="tinggi"
                value={tinggi}
                onChange={setTinggi}
                placeholder={"Masukkan meter"}
                satuan={"m"}
                min={0.1}
                step={0.1}
              />
              <label className="self-center"> Kedalaman Air</label>
              <InputSatuanToggle
                id="kedalamanAir"
                value={kedalamanAir}
                onChange={setKedalamanAir}
                satuan={satuanKedalaman}
                onSatuanChange={setSatuanKedalaman}
                placeholder={`Masukkan ${satuanKedalaman === "%" ? "persentase (0.1-100%)" : "centimeter"}`}
                min={0.1}
                max={100}
                step={0.1}
                pilihanSatuan={["%", "cm"]}
              />
            </>
          )}
          {bentuk === "kerucut" && (
            <>
              <label className="self-center">Diameter</label>
              <InputSatuan
                id="diameter"
                value={diameter}
                onChange={setDiameter}
                placeholder={"Masukkan meter"}
                satuan={"m"}
                min={0.1}
                step={0.1}
              />
              <label className="self-center">Tinggi Tabung Atas</label>
              <InputSatuan
                id="tinggiAtas"
                value={tinggiAtas}
                onChange={setTinggiAtas}
                placeholder={"Masukkan meter"}
                satuan={"m"}
                min={0.1}
                step={0.1}
              />
              <label className="self-center">Tinggi Kerucut Bawah</label>
              <InputSatuan
                id="tinggiBawah"
                value={tinggiBawah}
                onChange={setTinggiBawah}
                placeholder={"Masukkan meter"}
                satuan={"m"}
                min={0.1}
                step={0.1}
              />
              <label className="self-center">Kedalaman Air</label>
              <InputSatuan
                id="kedalamanAir"
                value={kedalamanAir}
                onChange={setKedalamanAir}
                satuan={"cm"}
                placeholder={"Masukkan centimeter"}
                min={0.1}
                step={0.1}
              />
            </>
          )}
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onBack}
            className="cursor-pointer rounded bg-[#efc07b] px-4 py-2 font-bold text-[#1a1a2e] hover:bg-[#f5cf9a]"
          >
            Kembali
          </button>
          <button
            type="button"
            onClick={hitungVolume}
            className="cursor-pointer rounded bg-green-500 px-4 py-2 font-bold text-white hover:bg-green-700"
          >
            Hitung
          </button>
        </div>
      </div>
    </section>
  );
}
