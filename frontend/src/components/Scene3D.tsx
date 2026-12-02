"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface Scene3DProps {
  scrollProgress: number;
  activeAgent: number;
}

// Restrained studio camera waypoints across scroll depth
const CAMERA_WAYPOINTS = [
  { pos: new THREE.Vector3(-1.4, 1.3, 9.2), look: new THREE.Vector3(1.6, 0.0, 0) }, // Hero: sculpture framed cleanly on right
  { pos: new THREE.Vector3(2.8, 2.2, 10.6), look: new THREE.Vector3(0.4, -0.3, 0) }, // Intake simulator
  { pos: new THREE.Vector3(-3.2, -0.8, 10.2), look: new THREE.Vector3(0.0, 0.2, 0) }, // CPT workbench
  { pos: new THREE.Vector3(1.8, 3.6, 9.8), look: new THREE.Vector3(0.0, 0.0, 0) }, // CAC table
  { pos: new THREE.Vector3(-1.2, 1.0, 10.8), look: new THREE.Vector3(0.5, 0.0, 0) }, // Compliance footer
];

export default function Scene3D({ scrollProgress, activeAgent }: Scene3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef(scrollProgress);
  const agentRef = useRef(activeAgent);

  useEffect(() => {
    scrollRef.current = scrollProgress;
  }, [scrollProgress]);

  useEffect(() => {
    agentRef.current = activeAgent;
  }, [activeAgent]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100
    );
    camera.position.copy(CAMERA_WAYPOINTS[0].pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    // Warm studio 3-point lighting (no neon)
    const hemi = new THREE.HemisphereLight(0xfffdf8, 0xd4cfc4, 1.35);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff9ee, 1.9);
    keyLight.position.set(6, 9, 7);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd9ece8, 0.9);
    rimLight.position.set(-7, -3, 4);
    scene.add(rimLight);

    // Sculptural Kinetic Closed-Loop Assembly
    const rig = new THREE.Group();
    rig.position.set(2.3, 0.1, 0);
    scene.add(rig);

    // Matte brushed-steel circular precision rail
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xcbc6ba,
      metalness: 0.45,
      roughness: 0.38,
    });
    const mainTrack = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.045, 24, 120), railMat);
    mainTrack.rotation.x = Math.PI * 0.18;
    rig.add(mainTrack);

    const secondaryTrack = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.024, 16, 96),
      new THREE.MeshStandardMaterial({
        color: 0xd8d3c8,
        metalness: 0.2,
        roughness: 0.6,
      })
    );
    secondaryTrack.rotation.x = -Math.PI * 0.24;
    rig.add(secondaryTrack);

    // Central matte ceramic dial
    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.72, 0.18, 48),
      new THREE.MeshStandardMaterial({
        color: 0xfbfaf7,
        metalness: 0.05,
        roughness: 0.45,
      })
    );
    dial.rotation.x = Math.PI * 0.5;
    rig.add(dial);

    const dialCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.22, 36),
      new THREE.MeshStandardMaterial({
        color: 0x0f5c54,
        metalness: 0.2,
        roughness: 0.35,
      })
    );
    dialCap.rotation.x = Math.PI * 0.5;
    rig.add(dialCap);

    // 4 Tactile Architectural Monolith Blocks along the loop
    const blockPalette = [0x0f5c54, 0x264653, 0x2a6f5b, 0xb84a27];
    const blocks: THREE.Mesh[] = [];
    const tilt = Math.PI * 0.18;

    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2;
      const geo = new THREE.BoxGeometry(0.62, 0.86, 0.28);
      const mat = new THREE.MeshStandardMaterial({
        color: blockPalette[i],
        metalness: 0.12,
        roughness: 0.38,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        Math.cos(angle) * 2.75,
        Math.sin(angle) * 2.75 * Math.cos(tilt),
        Math.sin(angle) * 2.75 * Math.sin(tilt)
      );
      mesh.rotation.z = angle + Math.PI * 0.5;
      rig.add(mesh);
      blocks.push(mesh);
    }

    // Subtle brass precision beads gliding along the loop
    const beadGeo = new THREE.SphereGeometry(0.085, 20, 20);
    const beadMat = new THREE.MeshStandardMaterial({
      color: 0xb8762c,
      metalness: 0.65,
      roughness: 0.25,
    });
    const beads: { mesh: THREE.Mesh; offset: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Mesh(beadGeo, beadMat);
      rig.add(b);
      beads.push({ mesh: b, offset: (i / 6) * Math.PI * 2 });
    }

    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(container.clientHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    const currentLook = CAMERA_WAYPOINTS[0].look.clone();
    let animId = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const progress = Math.min(Math.max(scrollRef.current, 0), 1);

      const scaled = progress * (CAMERA_WAYPOINTS.length - 1);
      const idx = Math.min(Math.floor(scaled), CAMERA_WAYPOINTS.length - 2);
      const frac = scaled - idx;

      const targetPos = new THREE.Vector3().lerpVectors(
        CAMERA_WAYPOINTS[idx].pos,
        CAMERA_WAYPOINTS[idx + 1].pos,
        frac
      );
      targetPos.x += pointer.x * 0.35;
      targetPos.y -= pointer.y * 0.25;

      const targetLook = new THREE.Vector3().lerpVectors(
        CAMERA_WAYPOINTS[idx].look,
        CAMERA_WAYPOINTS[idx + 1].look,
        frac
      );

      camera.position.lerp(targetPos, 0.05);
      currentLook.lerp(targetLook, 0.05);
      camera.lookAt(currentLook);

      // Gentle mechanical scroll rotation
      rig.rotation.y = t * 0.08 + progress * Math.PI * 1.15;
      rig.rotation.x = Math.sin(t * 0.25) * 0.05 + progress * 0.18;
      secondaryTrack.rotation.z = -t * 0.14;

      beads.forEach((b) => {
        const a = b.offset + t * 0.35;
        b.mesh.position.set(
          Math.cos(a) * 2.75,
          Math.sin(a) * 2.75 * Math.cos(tilt),
          Math.sin(a) * 2.75 * Math.sin(tilt)
        );
      });

      const activeIdx = agentRef.current - 1;
      blocks.forEach((blk, bIdx) => {
        const targetS = bIdx === activeIdx ? 1.24 : 1.0;
        blk.scale.lerp(new THREE.Vector3(targetS, targetS, targetS), 0.1);
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none opacity-65 sm:opacity-80"
    />
  );
}
