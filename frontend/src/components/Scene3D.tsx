"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface Scene3DProps {
  scrollProgress: number; // 0.0 -> 1.0
  activeAgent: number; // 0 = overview, 1..4 = specific agent highlight
}

const CHAPTER_CAMERA_TARGETS = [
  { pos: new THREE.Vector3(0, 1.4, 10.5), look: new THREE.Vector3(0, 0, 0) }, // Hero Flywheel
  { pos: new THREE.Vector3(-4.2, 2.2, 7.2), look: new THREE.Vector3(-0.8, 0.2, 0) }, // Split Simulator (EDI + Routing)
  { pos: new THREE.Vector3(4.0, -1.0, 6.8), look: new THREE.Vector3(0.6, -0.3, 0) }, // CPT Pre-Bill Audit
  { pos: new THREE.Vector3(0.5, 4.4, 8.2), look: new THREE.Vector3(0, 0.2, 0) }, // CAC Optimizer
  { pos: new THREE.Vector3(-2.5, -2.2, 9.6), look: new THREE.Vector3(0, 0, 0) }, // Guardrails & BAA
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
    scene.fog = new THREE.FogExp2(0x050814, 0.045);

    const camera = new THREE.PerspectiveCamera(
      52,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100
    );
    camera.position.set(0, 1.4, 10.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    // Lighting
    const ambient = new THREE.AmbientLight(0x94a3b8, 0.8);
    scene.add(ambient);

    const tealLight = new THREE.PointLight(0x14b8a6, 4.5, 25);
    tealLight.position.set(4, 4, 5);
    scene.add(tealLight);

    const cobaltLight = new THREE.PointLight(0x3b82f6, 3.8, 25);
    cobaltLight.position.set(-5, -3, 4);
    scene.add(cobaltLight);

    // Master Flywheel Group
    const flywheel = new THREE.Group();
    scene.add(flywheel);

    // Outer & Inner Torus Rings representing closed-loop revenue preservation
    const outerRingGeo = new THREE.TorusGeometry(3.4, 0.035, 20, 120);
    const outerRingMat = new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      emissive: 0x0d9488,
      emissiveIntensity: 0.65,
      metalness: 0.7,
      roughness: 0.25,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = Math.PI * 0.14;
    flywheel.add(outerRing);

    const innerRingGeo = new THREE.TorusGeometry(2.35, 0.025, 16, 100);
    const innerRingMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.55,
      metalness: 0.75,
      roughness: 0.2,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = -Math.PI * 0.22;
    flywheel.add(innerRing);

    // Central Core Icosahedron (Orchestrator State Machine)
    const coreGeo = new THREE.IcosahedronGeometry(0.95, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.35,
      wireframe: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    flywheel.add(coreMesh);

    const coreSolid = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.52, 0),
      new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: 0x0f766e,
        emissiveIntensity: 0.9,
        metalness: 0.85,
        roughness: 0.15,
      })
    );
    flywheel.add(coreSolid);

    // 4 Agent Orbital Nodes around the closed-loop ring
    const nodeColors = [0x2dd4bf, 0x38bdf8, 0x10b981, 0xf59e0b];
    const nodeMeshes: THREE.Mesh[] = [];
    const nodeHalos: THREE.Mesh[] = [];
    const nodeAngles = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];

    nodeAngles.forEach((angle, idx) => {
      const nodeGeo = new THREE.SphereGeometry(0.28, 28, 28);
      const nodeMat = new THREE.MeshStandardMaterial({
        color: nodeColors[idx],
        emissive: nodeColors[idx],
        emissiveIntensity: 0.75,
        metalness: 0.4,
        roughness: 0.2,
      });
      const node = new THREE.Mesh(nodeGeo, nodeMat);
      node.position.set(Math.cos(angle) * 3.4, Math.sin(angle) * 3.4 * Math.cos(Math.PI * 0.14), Math.sin(angle) * 3.4 * Math.sin(Math.PI * 0.14));
      flywheel.add(node);
      nodeMeshes.push(node);

      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.38, 0.46, 32),
        new THREE.MeshBasicMaterial({
          color: nodeColors[idx],
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        })
      );
      halo.position.copy(node.position);
      flywheel.add(halo);
      nodeHalos.push(halo);
    });

    // Floating 3D Data-Packet Spheres orbiting the outer loop
    const packetCount = 18;
    const packets: { mesh: THREE.Mesh; offset: number; speed: number }[] = [];
    const packetGeo = new THREE.SphereGeometry(0.065, 12, 12);
    for (let i = 0; i < packetCount; i++) {
      const pMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x5eead4 : 0x60a5fa,
      });
      const pMesh = new THREE.Mesh(packetGeo, pMat);
      flywheel.add(pMesh);
      packets.push({
        mesh: pMesh,
        offset: (i / packetCount) * Math.PI * 2,
        speed: 0.48 + (i % 3) * 0.08,
      });
    }

    // Background Starfield / Telemetry Particles
    const starCount = 650;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 32;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 24;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 24 - 4;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x94a3b8,
      size: 0.055,
      transparent: true,
      opacity: 0.55,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Subtle pointer parallax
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
    const currentLook = new THREE.Vector3(0, 0, 0);
    let animId = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const progress = Math.min(Math.max(scrollRef.current, 0), 1);

      // Interpolate camera between 5 scroll chapters
      const scaled = progress * (CHAPTER_CAMERA_TARGETS.length - 1);
      const idx = Math.min(Math.floor(scaled), CHAPTER_CAMERA_TARGETS.length - 2);
      const frac = scaled - idx;
      const fromTarget = CHAPTER_CAMERA_TARGETS[idx];
      const toTarget = CHAPTER_CAMERA_TARGETS[idx + 1];

      const desiredPos = new THREE.Vector3().lerpVectors(fromTarget.pos, toTarget.pos, frac);
      desiredPos.x += pointer.x * 0.65;
      desiredPos.y -= pointer.y * 0.45;

      const desiredLook = new THREE.Vector3().lerpVectors(fromTarget.look, toTarget.look, frac);

      camera.position.lerp(desiredPos, 0.055);
      currentLook.lerp(desiredLook, 0.055);
      camera.lookAt(currentLook);

      // Scroll-driven flywheel rotation + ambient motion
      flywheel.rotation.y = t * 0.14 + progress * Math.PI * 1.4;
      flywheel.rotation.z = Math.sin(t * 0.3) * 0.08 + progress * 0.25;

      coreMesh.rotation.x = t * 0.45;
      coreMesh.rotation.y = -t * 0.35;
      coreSolid.rotation.y = t * 0.8;

      innerRing.rotation.z = -t * 0.25;
      stars.rotation.y = t * 0.015 + progress * 0.2;

      // Update orbiting packets along tilted outer ring
      const tilt = Math.PI * 0.14;
      packets.forEach((p) => {
        const a = p.offset + t * p.speed;
        p.mesh.position.set(
          Math.cos(a) * 3.4,
          Math.sin(a) * 3.4 * Math.cos(tilt),
          Math.sin(a) * 3.4 * Math.sin(tilt)
        );
      });

      // Pulse active agent node when orchestrator is running or inspected
      const activeIdx = agentRef.current - 1;
      nodeMeshes.forEach((nm, nIdx) => {
        const isActive = nIdx === activeIdx;
        const targetScale = isActive ? 1.45 + Math.sin(t * 6) * 0.15 : 1.0 + Math.sin(t * 2 + nIdx) * 0.06;
        nm.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12);
        nodeHalos[nIdx].lookAt(camera.position);
        const hScale = isActive ? 1.7 : 1.0;
        nodeHalos[nIdx].scale.lerp(new THREE.Vector3(hScale, hScale, hScale), 0.12);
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
      className="fixed inset-0 z-0 pointer-events-none opacity-85"
    />
  );
}
