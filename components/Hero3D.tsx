'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * The hero's 3D element: every launch in the directory as a point on a slowly
 * turning sphere, sized and coloured by its traction score, with the strongest
 * ones in brand lime. three.js is imported only when the scene will actually be
 * built (wide screen, motion allowed, WebGL present), so phones and
 * reduced-motion readers download none of it.
 */
export default function Hero3D({ scores, className = '' }: { scores: number[]; className?: string }) {
  const host = useRef<HTMLDivElement | null>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const wide = window.matchMedia('(min-width: 768px)').matches;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!wide || still) return;
    try {
      const probe = document.createElement('canvas');
      if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return;
    } catch {
      return;
    }
    setOn(true);
  }, []);

  useEffect(() => {
    if (!on) return;
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let raf = 0;
    // Everything three touches lives in this closure so unmount can tear it down.
    let cleanup = () => {};

    (async () => {
      const THREE = await import('three');
      if (disposed || !el) return;

      const width = el.clientWidth || 560;
      const height = el.clientHeight || 460;

      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.setAttribute('aria-hidden', 'true');
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.set(0, 0, 7.2);

      const group = new THREE.Group();
      scene.add(group);

      // Fibonacci sphere keeps the points evenly spread instead of clumping at the poles.
      const N = scores.length;
      const radius = 2.35;
      const positions = new Float32Array(N * 3);
      const colors = new Float32Array(N * 3);
      const sizes = new Float32Array(N);
      const ink = new THREE.Color('#2B2E22');
      const accent = new THREE.Color('#FF4F2E');
      const gold = new THREE.Color('#6E8B24');

      for (let i = 0; i < N; i++) {
        const t = (i + 0.5) / N;
        const phi = Math.acos(1 - 2 * t);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const r = radius * (0.94 + ((i * 37) % 11) / 90);
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.cos(phi) * 0.86;
        positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
        const s = Math.max(0, Math.min(100, scores[i] || 0));
        const c = s >= 97 ? accent : s >= 80 ? gold : ink;
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
        sizes[i] = s >= 97 ? 0.11 : s >= 80 ? 0.075 : 0.045;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

      // Point size varies per vertex, so the material is patched rather than stock.
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        uniforms: { uPixel: { value: Math.min(window.devicePixelRatio || 1, 1.5) * 120 } },
        vertexShader: `
          attribute float aSize;
          varying vec3 vColor;
          uniform float uPixel;
          void main() {
            vColor = color;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = aSize * uPixel / -mv.z;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying vec3 vColor;
          void main() {
            vec2 d = gl_PointCoord - vec2(0.5);
            float r = length(d);
            if (r > 0.5) discard;
            float edge = smoothstep(0.5, 0.18, r);
            gl_FragColor = vec4(vColor, edge * 0.95);
          }
        `,
      });

      const points = new THREE.Points(geo, mat);
      group.add(points);
      group.rotation.x = -0.22;

      const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      const onMove = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 0.5;
        pointer.ty = ((e.clientY - r.top) / r.height - 0.5) * 0.35;
      };
      el.addEventListener('pointermove', onMove);

      let visible = true;
      const io = new IntersectionObserver((entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      });
      io.observe(el);

      let last = performance.now();
      let slow = 0;
      const tick = (now: number) => {
        raf = requestAnimationFrame(tick);
        const dt = Math.min(48, now - last);
        last = now;
        if (!visible || document.hidden) return;
        // Half-rate updates on a struggling device keep it above 30fps instead of dropping frames.
        slow = slow * 0.95 + (dt > 26 ? 1 : 0) * 0.05;
        if (slow > 0.6 && Math.random() > 0.5) return;

        pointer.x += (pointer.tx - pointer.x) * 0.06;
        pointer.y += (pointer.ty - pointer.y) * 0.06;
        group.rotation.y += 0.0016;
        group.rotation.x = -0.22 + pointer.y * 0.5;
        group.rotation.z = pointer.x * 0.12;
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(tick);

      const onResize = () => {
        const w = el.clientWidth || width;
        const h = el.clientHeight || height;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      window.addEventListener('resize', onResize);

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        window.removeEventListener('resize', onResize);
        el.removeEventListener('pointermove', onMove);
        geo.dispose();
        mat.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [on, scores]);

  return <div ref={host} className={className} aria-hidden="true" />;
}
