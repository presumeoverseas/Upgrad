import React, { useEffect, useRef } from 'react';

interface ParticlePoint {
  lat: number;
  lon: number;
  size: number;
  color: string;
}

interface CorridorNode {
  label: string;
  lat: number;
  lon: number;
  accent: string;
}

const CORRIDOR_NODES: CorridorNode[] = [
  { label: 'India Hub', lat: 0.35, lon: 1.34, accent: '#3b5978' },
  { label: 'Italy · Bologna / Padova', lat: 0.78, lon: 0.2, accent: '#c24136' },
  { label: 'Germany · Berlin', lat: 0.91, lon: 0.23, accent: '#b47b38' },
  { label: 'UK · Liverpool', lat: 0.93, lon: -0.05, accent: '#2e6f5e' },
];

/**
 * Light milk-dusky 3D wireframe + particle globe canvas with orbital corridor arcs.
 */
export const Hero3DScene: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = rect.width || 560;
      height = rect.height || 560;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const onMouseMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      pointerRef.current = { x: nx, y: ny };
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    const points: ParticlePoint[] = [];
    const totalPoints = 190;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < totalPoints; i++) {
      const y = 1 - (i / (totalPoints - 1)) * 2;
      const lat = Math.asin(y);
      const lon = goldenAngle * i;
      points.push({
        lat,
        lon,
        size: i % 9 === 0 ? 2.4 : 1.4,
        color: i % 13 === 0 ? '#c24136' : i % 5 === 0 ? '#6d5d4e' : '#3b5978',
      });
    }

    let angle = 0.4;

    const project = (lat: number, lon: number, radius: number, tiltX: number, rotY: number) => {
      const x0 = radius * Math.cos(lat) * Math.cos(lon + rotY);
      const z0 = radius * Math.cos(lat) * Math.sin(lon + rotY);
      const y0 = radius * Math.sin(lat);

      const y1 = y0 * Math.cos(tiltX) - z0 * Math.sin(tiltX);
      const z1 = y0 * Math.sin(tiltX) + z0 * Math.cos(tiltX);

      const fov = 760;
      const scale = fov / (fov + z1 + radius * 0.4);
      return {
        x: width / 2 + x0 * scale,
        y: height / 2 - y1 * scale,
        z: z1,
        scale,
      };
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const radius = Math.min(width, height) * 0.34;
      const tiltX = 0.32 + pointerRef.current.y * 0.12;
      const rotY = angle + pointerRef.current.x * 0.22;

      // Soft warm dusky halo
      const glow = ctx.createRadialGradient(
        width / 2,
        height / 2,
        radius * 0.2,
        width / 2,
        height / 2,
        radius * 1.4
      );
      glow.addColorStop(0, 'rgba(214, 198, 178, 0.38)');
      glow.addColorStop(0.55, 'rgba(59, 89, 120, 0.08)');
      glow.addColorStop(1, 'rgba(250, 247, 242, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, radius * 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Latitude rings
      ctx.lineWidth = 1;
      [-0.65, -0.32, 0, 0.32, 0.65].forEach((lat) => {
        ctx.beginPath();
        ctx.strokeStyle =
          lat === 0 ? 'rgba(59, 89, 120, 0.26)' : 'rgba(120, 104, 86, 0.14)';
        for (let step = 0; step <= 64; step++) {
          const lon = (step / 64) * Math.PI * 2;
          const p = project(lat, lon, radius, tiltX, rotY);
          if (step === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      });

      // Longitude meridians
      for (let m = 0; m < 6; m++) {
        const lon = (m / 6) * Math.PI;
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(120, 104, 86, 0.12)';
        for (let step = 0; step <= 64; step++) {
          const lat = (step / 64) * Math.PI * 2;
          const p = project(lat, lon, radius, tiltX, rotY);
          if (step === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }

      // Sphere particles sorted by depth
      const projected = points
        .map((pt) => ({
          ...pt,
          ...project(pt.lat, pt.lon, radius, tiltX, rotY),
        }))
        .sort((a, b) => b.z - a.z);

      projected.forEach((p) => {
        const depthAlpha = Math.max(0.18, Math.min(0.85, 0.55 - p.z / (radius * 2.2)));
        ctx.globalAlpha = depthAlpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.scale, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Study corridor arcs
      const hub = CORRIDOR_NODES[0];
      const hubProj = project(hub.lat, hub.lon, radius, tiltX, rotY);

      CORRIDOR_NODES.slice(1).forEach((dest, idx) => {
        const destProj = project(dest.lat, dest.lon, radius, tiltX, rotY);
        const midLat = (hub.lat + dest.lat) / 2 + 0.16;
        const midLon = (hub.lon + dest.lon) / 2;
        const midProj = project(midLat, midLon, radius * 1.26, tiltX, rotY);

        ctx.beginPath();
        ctx.moveTo(hubProj.x, hubProj.y);
        ctx.quadraticCurveTo(midProj.x, midProj.y, destProj.x, destProj.y);
        ctx.strokeStyle =
          idx === 0
            ? 'rgba(194, 65, 54, 0.5)'
            : idx === 1
            ? 'rgba(180, 123, 56, 0.5)'
            : 'rgba(46, 111, 94, 0.5)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        const t = ((angle * 0.45 + idx * 0.33) % 1 + 1) % 1;
        const px =
          (1 - t) * (1 - t) * hubProj.x +
          2 * (1 - t) * t * midProj.x +
          t * t * destProj.x;
        const py =
          (1 - t) * (1 - t) * hubProj.y +
          2 * (1 - t) * t * midProj.y +
          t * t * destProj.y;

        ctx.fillStyle = dest.accent;
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });

      CORRIDOR_NODES.forEach((node) => {
        const np = project(node.lat, node.lon, radius, tiltX, rotY);
        if (np.z < radius * 0.55) {
          ctx.fillStyle = node.accent;
          ctx.beginPath();
          ctx.arc(np.x, np.y, 4, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = node.accent;
          ctx.globalAlpha = 0.35;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(np.x, np.y, 8, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      });

      if (!reducedMotion) {
        angle += 0.0036;
        animId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none relative h-full w-full select-none overflow-visible"
    >
      {/* 3D CSS Tilted Orbital Rings in dusky bronze/slate */}
      <div className="preserve-3d absolute inset-0 flex items-center justify-center">
        <div className="prelogin-orbit-spin absolute h-[84%] w-[84%] rounded-full border border-[#8e7b66]/25 shadow-[0_0_30px_rgba(142,123,102,0.12)]" />
        <div className="prelogin-orbit-spin-reverse absolute h-[102%] w-[102%] rounded-full border border-dashed border-[#3b5978]/25" />
      </div>
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
};
