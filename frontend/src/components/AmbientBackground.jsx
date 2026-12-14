import React, { useEffect, useRef } from 'react';
import { useBackgroundStyle } from '../context/BackgroundContext';

function SilkWavesLayer() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const ribbons = [
      { yBase: 0.62, amp1: 58, amp2: 26, freq1: 0.0024, freq2: 0.0052, speed: 0.38, thickness: 115, colors: ['rgba(245,158,11,0.16)', 'rgba(251,146,60,0.34)', 'rgba(251,113,133,0.26)', 'rgba(244,114,182,0.14)'], sheen: 'rgba(255,255,255,0.72)', phase: 0 },
      { yBase: 0.70, amp1: 68, amp2: 32, freq1: 0.0020, freq2: 0.0044, speed: -0.31, thickness: 130, colors: ['rgba(253,164,175,0.20)', 'rgba(253,186,116,0.36)', 'rgba(245,158,11,0.28)', 'rgba(253,230,138,0.14)'], sheen: 'rgba(255,250,240,0.68)', phase: 1.9 },
      { yBase: 0.54, amp1: 48, amp2: 22, freq1: 0.0028, freq2: 0.0058, speed: 0.26, thickness: 95, colors: ['rgba(251,191,36,0.10)', 'rgba(251,113,133,0.22)', 'rgba(251,146,60,0.24)', 'rgba(254,215,170,0.12)'], sheen: 'rgba(255,255,255,0.58)', phase: 3.7 },
      { yBase: 0.78, amp1: 52, amp2: 24, freq1: 0.0022, freq2: 0.0048, speed: 0.34, thickness: 110, colors: ['rgba(254,215,170,0.18)', 'rgba(245,158,11,0.26)', 'rgba(251,146,60,0.28)', 'rgba(253,164,175,0.16)'], sheen: 'rgba(255,255,255,0.62)', phase: 5.1 },
    ];

    const draw = (now) => {
      const t = now * 0.001;
      ctx.clearRect(0, 0, width, height);

      const step = Math.max(18, Math.floor(width / 64));

      for (const r of ribbons) {
        const topPts = [];
        const botPts = [];

        for (let x = -step; x <= width + step * 2; x += step) {
          const wave1 = Math.sin(x * r.freq1 + t * r.speed + r.phase) * r.amp1;
          const wave2 = Math.cos(x * r.freq2 - t * r.speed * 0.75 + r.phase) * r.amp2;
          const tilt = ((width - x) / Math.max(width, 1) - 0.5) * height * 0.14;
          const yTop = height * r.yBase + wave1 + wave2 + tilt;
          const localThick = r.thickness + Math.sin(x * 0.003 + t * 0.4 + r.phase) * 28;
          topPts.push([x, yTop]);
          botPts.push([x, yTop + localThick]);
        }

        const grad = ctx.createLinearGradient(0, 0, width, 0);
        grad.addColorStop(0, r.colors[0]);
        grad.addColorStop(0.35, r.colors[1]);
        grad.addColorStop(0.7, r.colors[2]);
        grad.addColorStop(1, r.colors[3]);

        ctx.beginPath();
        ctx.moveTo(topPts[0][0], topPts[0][1]);
        for (let i = 1; i < topPts.length; i++) {
          ctx.lineTo(topPts[i][0], topPts[i][1]);
        }
        for (let i = botPts.length - 1; i >= 0; i--) {
          ctx.lineTo(botPts[i][0], botPts[i][1]);
        }
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Crisp luminous satin highlight edge
        ctx.beginPath();
        ctx.moveTo(topPts[0][0], topPts[0][1]);
        for (let i = 1; i < topPts.length; i++) {
          ctx.lineTo(topPts[i][0], topPts[i][1]);
        }
        ctx.strokeStyle = r.sheen;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    };

    if (reducedMotion) {
      draw(0);
      return () => window.removeEventListener('resize', resize);
    }

    const loop = (now) => {
      if (!document.hidden) draw(now);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}

function SunbeamsLayer() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const motes = Array.from({ length: 26 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      r: 1.5 + (i % 4) * 1.1,
      vx: -0.008 - (i % 5) * 0.003,
      vy: 0.006 + (i % 4) * 0.0025,
      phase: i * 1.17,
    }));

    let last = performance.now();
    const draw = (now) => {
      const dt = Math.min((now - last) * 0.001, 0.05);
      last = now;
      const t = now * 0.001;
      ctx.clearRect(0, 0, width, height);

      for (const m of motes) {
        if (!reducedMotion) {
          m.x += m.vx * dt + Math.sin(t * 0.7 + m.phase) * 0.003 * dt;
          m.y += m.vy * dt + Math.cos(t * 0.5 + m.phase) * 0.003 * dt;
          if (m.x < -0.05) m.x = 1.05;
          if (m.y > 1.05) m.y = -0.05;
        }
        const px = m.x * width;
        const py = m.y * height;
        const alpha = 0.28 + 0.52 * (0.5 + 0.5 * Math.sin(t * 1.4 + m.phase));

        const g = ctx.createRadialGradient(px, py, 0, px, py, m.r * 4.5);
        g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        g.addColorStop(0.45, `rgba(251, 191, 36, ${alpha * 0.65})`);
        g.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, m.r * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (reducedMotion) {
      draw(last);
      return () => window.removeEventListener('resize', resize);
    }

    const loop = (now) => {
      if (!document.hidden) draw(now);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute -top-24 -right-24 h-[360px] w-[360px] rounded-full bg-amber-300/45 blur-[85px]" />
      <svg
        className="h-full w-full"
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="sunRayWarm" x1="100%" y1="0%" x2="15%" y2="85%">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.42" />
            <stop offset="35%" stopColor="#fbbf24" stopOpacity="0.25" />
            <stop offset="72%" stopColor="#fde68a" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#fef3c7" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="sunRayWhite" x1="100%" y1="0%" x2="18%" y2="82%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="35%" stopColor="#fffbeb" stopOpacity="0.45" />
            <stop offset="75%" stopColor="#fde68a" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <filter id="sunRaySoft" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>

        <g className="animate-ambient-beam-1" filter="url(#sunRaySoft)">
          <polygon points="1465,-40 1495,-15 500,250 420,160" fill="url(#sunRayWarm)" />
          <polygon points="1470,-30 1495,0 240,640 140,520" fill="url(#sunRayWarm)" />
          <polygon points="1480,-20 1505,15 700,940 560,940" fill="url(#sunRayWarm)" />
        </g>
        <g className="animate-ambient-beam-2" filter="url(#sunRaySoft)">
          <polygon points="1465,-35 1482,-20 390,445 340,395" fill="url(#sunRayWhite)" />
          <polygon points="1474,-25 1498,4 460,940 330,940" fill="url(#sunRayWhite)" />
          <polygon points="1486,-12 1508,20 1030,940 930,940" fill="url(#sunRayWhite)" />
        </g>
      </svg>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}

function FrostedGeometryLayer() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Seamless luminous morning sun with smooth continuous halo */}
      <div className="absolute top-[74px] right-[28px] h-16 w-16">
        {/* Continuous smooth radial halo (zero hard rings) */}
        <div
          className="animate-ambient-sun-halo absolute -inset-24 rounded-full"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(255, 252, 235, 0.92) 0%, rgba(254, 240, 138, 0.58) 22%, rgba(251, 191, 36, 0.26) 44%, rgba(245, 158, 11, 0.08) 68%, rgba(245, 158, 11, 0) 100%)',
          }}
        />
        {/* Soft feathered self-luminous sun core */}
        <div
          className="absolute inset-0 rounded-full blur-[1.5px]"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, #ffffff 0%, #fffbeb 42%, #fde68a 75%, rgba(251, 191, 36, 0.2) 100%)',
            boxShadow: '0 0 32px 10px rgba(253, 224, 71, 0.45)',
          }}
        />
      </div>

      {/* Upper-right rotating celestial gold orbits with orbiting beads */}
      <div className="animate-ambient-orbit-slow absolute -top-28 -right-28 h-[520px] w-[520px] rounded-full border-[1.5px] border-amber-800/20">
        <span
          className="absolute top-1/2 -left-[6px] h-3 w-3 rounded-full"
          style={{
            background: 'radial-gradient(circle at 35% 35%, #fffbeb, #f59e0b 60%, #b45309)',
            boxShadow: '0 2px 10px rgba(217, 119, 6, 0.45)',
          }}
        />
      </div>
      <div className="animate-ambient-orbit-reverse absolute -top-44 -right-44 h-[690px] w-[690px] rounded-full border border-amber-700/15">
        <span
          className="absolute bottom-[18%] left-[12%] h-2.5 w-2.5 rounded-full"
          style={{
            background: 'radial-gradient(circle at 35% 35%, #ffffff, #fb7185 65%, #e11d48)',
            boxShadow: '0 2px 8px rgba(225, 29, 72, 0.3)',
          }}
        />
      </div>

      {/* Lower-left rotating orbital system */}
      <div className="animate-ambient-orbit-reverse absolute -bottom-44 -left-36 h-[540px] w-[540px] rounded-full border-[1.5px] border-amber-800/20">
        <span
          className="absolute top-[16%] right-[16%] h-3 w-3 rounded-full"
          style={{
            background: 'radial-gradient(circle at 35% 35%, #fffbeb, #fbbf24 55%, #d97706)',
            boxShadow: '0 2px 10px rgba(217, 119, 6, 0.4)',
          }}
        />
      </div>
      <div className="animate-ambient-orbit-slow absolute -bottom-64 -left-56 h-[720px] w-[720px] rounded-full border border-amber-700/12">
        <span
          className="absolute top-[30%] right-[4%] h-2 w-2 rounded-full"
          style={{
            background: 'radial-gradient(circle at 35% 35%, #ffffff, #f59e0b)',
            boxShadow: '0 2px 8px rgba(245, 158, 11, 0.35)',
          }}
        />
      </div>
    </div>
  );
}

function LeafShadowsLayer() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const palette = [
      'rgba(251, 146, 60, 0.34)', // warm peach
      'rgba(251, 113, 133, 0.28)', // soft blush rose
      'rgba(245, 158, 11, 0.30)', // golden amber
      'rgba(132, 169, 140, 0.30)', // soft sage leaf
    ];

    const petals = Array.from({ length: 18 }, (_, i) => ({
      x: ((i * 61) % 100) / 100,
      y: ((i * 37) % 100) / 100,
      size: 10 + (i % 5) * 3.5,
      vx: -0.014 - (i % 4) * 0.005,
      vy: 0.012 + (i % 5) * 0.004,
      rot: (i * 0.9) % (Math.PI * 2),
      vRot: (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 4) * 0.12),
      flipPhase: i * 1.3,
      flipSpeed: 0.7 + (i % 3) * 0.3,
      color: palette[i % palette.length],
    }));

    let last = performance.now();
    const draw = (now) => {
      const dt = Math.min((now - last) * 0.001, 0.05);
      last = now;
      const t = now * 0.001;
      ctx.clearRect(0, 0, width, height);

      for (const p of petals) {
        if (!reducedMotion) {
          p.x += (p.vx + Math.sin(t * 0.6 + p.flipPhase) * 0.008) * dt;
          p.y += p.vy * dt;
          p.rot += p.vRot * dt;
          if (p.x < -0.08) p.x = 1.08;
          if (p.y > 1.08) p.y = -0.08;
        }

        const px = p.x * width;
        const py = p.y * height;
        const flip = 0.35 + 0.65 * Math.abs(Math.cos(t * p.flipSpeed + p.flipPhase));

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.rot);
        ctx.scale(1, flip);

        ctx.beginPath();
        ctx.moveTo(-p.size, 0);
        ctx.bezierCurveTo(-p.size * 0.35, -p.size * 0.65, p.size * 0.45, -p.size * 0.55, p.size, 0);
        ctx.bezierCurveTo(p.size * 0.45, p.size * 0.55, -p.size * 0.35, p.size * 0.65, -p.size, 0);
        ctx.closePath();
        ctx.fillStyle = p.color;
        ctx.fill();

        // Delicate center vein highlight
        ctx.beginPath();
        ctx.moveTo(-p.size * 0.7, 0);
        ctx.lineTo(p.size * 0.7, 0);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 0.9;
        ctx.stroke();

        ctx.restore();
      }
    };

    if (reducedMotion) {
      draw(last);
      return () => window.removeEventListener('resize', resize);
    }

    const loop = (now) => {
      if (!document.hidden) draw(now);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute -top-24 -right-24 h-[340px] w-[340px] rounded-full bg-amber-200/35 blur-[95px]" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}

const STARS = [
  { x: 6, y: 12, s: 2, dur: '4.2s', delay: '0.2s', warm: true },
  { x: 14, y: 28, s: 1.5, dur: '5.6s', delay: '1.1s', warm: false },
  { x: 22, y: 8, s: 2.2, dur: '3.8s', delay: '0.6s', warm: false },
  { x: 31, y: 19, s: 1.5, dur: '6.1s', delay: '2.3s', warm: true },
  { x: 42, y: 11, s: 2, dur: '4.9s', delay: '1.7s', warm: false },
  { x: 54, y: 16, s: 1.5, dur: '5.2s', delay: '0.4s', warm: true },
  { x: 66, y: 9, s: 2.4, dur: '4.4s', delay: '2.8s', warm: true },
  { x: 76, y: 21, s: 1.5, dur: '6.4s', delay: '1.2s', warm: false },
  { x: 85, y: 13, s: 2.2, dur: '4.7s', delay: '0.9s', warm: true },
  { x: 93, y: 26, s: 1.8, dur: '5.5s', delay: '2.1s', warm: false },
  { x: 9, y: 52, s: 1.8, dur: '5.1s', delay: '1.9s', warm: false },
  { x: 18, y: 68, s: 2.2, dur: '4.3s', delay: '0.7s', warm: true },
  { x: 27, y: 82, s: 1.6, dur: '6.0s', delay: '2.6s', warm: false },
  { x: 36, y: 61, s: 2, dur: '4.8s', delay: '1.4s', warm: true },
  { x: 48, y: 76, s: 1.5, dur: '5.8s', delay: '0.3s', warm: false },
  { x: 59, y: 64, s: 2.2, dur: '4.5s', delay: '2.2s', warm: true },
  { x: 71, y: 78, s: 1.8, dur: '5.3s', delay: '1.0s', warm: false },
  { x: 82, y: 58, s: 2.4, dur: '4.1s', delay: '2.9s', warm: true },
  { x: 91, y: 72, s: 1.6, dur: '6.2s', delay: '0.5s', warm: false },
  { x: 12, y: 88, s: 2, dur: '4.6s', delay: '1.6s', warm: true },
  { x: 64, y: 89, s: 1.8, dur: '5.4s', delay: '2.4s', warm: false },
  { x: 88, y: 86, s: 2.2, dur: '4.0s', delay: '0.8s', warm: true },
];

function StarryNightLayer() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Subtle deep indigo night-sky glow */}
      <div className="absolute -top-32 left-1/4 h-[420px] w-[520px] rounded-full bg-indigo-500/[0.08] blur-[120px]" />
      <div className="absolute -bottom-32 right-1/4 h-[380px] w-[460px] rounded-full bg-amber-400/[0.06] blur-[120px]" />

      {/* Twinkling stars */}
      {STARS.map((star, idx) => (
        <span
          key={idx}
          className="animate-ambient-twinkle absolute rounded-full"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: `${star.s}px`,
            height: `${star.s}px`,
            backgroundColor: star.warm ? '#fde68a' : '#e2e8f0',
            boxShadow: star.warm
              ? '0 0 8px rgba(251, 191, 36, 0.7)'
              : '0 0 6px rgba(226, 232, 240, 0.6)',
            '--twinkle-dur': star.dur,
            '--twinkle-delay': star.delay,
          }}
        />
      ))}

      {/* Occasional slow shooting stars */}
      <div
        className="animate-ambient-shoot-1 absolute top-[14%] right-[12%] h-[2px] w-[140px] rounded-full"
        style={{
          background:
            'linear-gradient(90deg, rgba(254,243,199,0.95) 0%, rgba(245,158,11,0.45) 40%, transparent 100%)',
          boxShadow: '0 0 10px rgba(251,191,36,0.65)',
        }}
      />
      <div
        className="animate-ambient-shoot-2 absolute top-[32%] right-[24%] h-[1.5px] w-[110px] rounded-full"
        style={{
          background:
            'linear-gradient(90deg, rgba(226,232,240,0.9) 0%, rgba(251,191,36,0.35) 45%, transparent 100%)',
          boxShadow: '0 0 8px rgba(226,232,240,0.55)',
        }}
      />
    </div>
  );
}

function MidnightAuroraLayer() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const curtains = [
      {
        yBase: 0.58,
        amp1: 0.09,
        amp2: 0.04,
        freq1: 0.0024,
        freq2: 0.0052,
        speed: 0.34,
        thick: 0.17,
        phase: 0.4,
        stops: [
          [0, 'rgba(67, 56, 202, 0.24)'],    // deep midnight indigo
          [0.42, 'rgba(99, 114, 178, 0.26)'], // twilight slate-blue
          [0.78, 'rgba(239, 230, 207, 0.28)'], // warm moonlight (#efe6cf)
          [1, 'rgba(203, 213, 225, 0.08)'],   // soft lunar mist
        ],
        sheen: 'rgba(239, 230, 207, 0.42)',
      },
      {
        yBase: 0.67,
        amp1: 0.085,
        amp2: 0.038,
        freq1: 0.0020,
        freq2: 0.0044,
        speed: -0.27,
        thick: 0.16,
        phase: 2.3,
        stops: [
          [0, 'rgba(49, 46, 129, 0.24)'],     // deep twilight indigo
          [0.45, 'rgba(116, 134, 196, 0.24)'], // muted periwinkle blue
          [0.80, 'rgba(226, 212, 183, 0.26)'], // warm champagne moonlight
          [1, 'rgba(148, 163, 184, 0.08)'],
        ],
        sheen: 'rgba(226, 232, 240, 0.36)',
      },
      {
        yBase: 0.48,
        amp1: 0.07,
        amp2: 0.032,
        freq1: 0.0028,
        freq2: 0.0058,
        speed: 0.22,
        thick: 0.11,
        phase: 4.5,
        stops: [
          [0, 'rgba(55, 48, 163, 0.14)'],
          [0.52, 'rgba(148, 163, 184, 0.20)'],
          [0.85, 'rgba(239, 230, 207, 0.22)'],
          [1, 'rgba(239, 230, 207, 0.04)'],
        ],
        sheen: 'rgba(241, 245, 249, 0.30)',
      },
    ];

    const draw = (now) => {
      const t = now * 0.001;
      ctx.clearRect(0, 0, width, height);

      const step = Math.max(18, Math.floor(width / 64));

      for (const c of curtains) {
        const topPts = [];
        const botPts = [];

        for (let x = -step; x <= width + step * 2; x += step) {
          const tilt = ((width - x) / Math.max(width, 1) - 0.5) * height * 0.20;
          const w1 = Math.sin(x * c.freq1 + t * c.speed + c.phase) * height * c.amp1;
          const w2 = Math.cos(x * c.freq2 - t * c.speed * 0.7 + c.phase) * height * c.amp2;
          const yTop = height * c.yBase + w1 + w2 + tilt;
          const localThick =
            height * c.thick + Math.sin(x * 0.0032 + t * 0.45 + c.phase) * height * 0.035;
          topPts.push([x, yTop]);
          botPts.push([x, yTop + localThick]);
        }

        const grad = ctx.createLinearGradient(0, 0, width, 0);
        for (const [offset, color] of c.stops) {
          grad.addColorStop(offset, color);
        }

        // Crisp translucent silk aurora ribbon
        ctx.beginPath();
        ctx.moveTo(topPts[0][0], topPts[0][1]);
        for (let i = 1; i < topPts.length; i++) {
          ctx.lineTo(topPts[i][0], topPts[i][1]);
        }
        for (let i = botPts.length - 1; i >= 0; i--) {
          ctx.lineTo(botPts[i][0], botPts[i][1]);
        }
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Crisp luminous crest highlight
        ctx.beginPath();
        ctx.moveTo(topPts[0][0], topPts[0][1]);
        for (let i = 1; i < topPts.length; i++) {
          ctx.lineTo(topPts[i][0], topPts[i][1]);
        }
        ctx.strokeStyle = c.sheen;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    };

    if (reducedMotion) {
      draw(0);
      return () => window.removeEventListener('resize', resize);
    }

    const loop = (now) => {
      if (!document.hidden) draw(now);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}

const FIREFLIES = [
  { x: 10, y: 74, s: 7, dur: '13s', delay: '0s' },
  { x: 18, y: 58, s: 5, dur: '16s', delay: '-4s' },
  { x: 26, y: 84, s: 8, dur: '14s', delay: '-2s' },
  { x: 35, y: 69, s: 5, dur: '18s', delay: '-7s' },
  { x: 46, y: 81, s: 6, dur: '15s', delay: '-3s' },
  { x: 57, y: 66, s: 7, dur: '12s', delay: '-5s' },
  { x: 67, y: 79, s: 5, dur: '17s', delay: '-1s' },
  { x: 78, y: 63, s: 8, dur: '14s', delay: '-6s' },
  { x: 87, y: 76, s: 6, dur: '16s', delay: '-2.5s' },
  { x: 92, y: 52, s: 5, dur: '19s', delay: '-8s' },
  { x: 14, y: 24, s: 4, dur: '15s', delay: '-3.5s' },
  { x: 84, y: 22, s: 5, dur: '13.5s', delay: '-1.5s' },
];

function WarmFirefliesLayer() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute bottom-0 left-[12%] h-[340px] w-[420px] rounded-full bg-amber-500/[0.08] blur-[110px]" />
      <div className="absolute bottom-10 right-[14%] h-[300px] w-[380px] rounded-full bg-orange-400/[0.07] blur-[110px]" />

      {FIREFLIES.map((ff, idx) => (
        <span
          key={idx}
          className="animate-ambient-firefly absolute rounded-full"
          style={{
            left: `${ff.x}%`,
            top: `${ff.y}%`,
            width: `${ff.s}px`,
            height: `${ff.s}px`,
            background:
              'radial-gradient(circle, rgba(254,243,199,0.95) 0%, rgba(245,158,11,0.7) 45%, rgba(245,158,11,0) 100%)',
            boxShadow: `0 0 ${ff.s * 3.5}px ${ff.s * 1.2}px rgba(245, 158, 11, 0.35)`,
            '--ff-dur': ff.dur,
            '--ff-delay': ff.delay,
          }}
        />
      ))}
    </div>
  );
}

function LunarOrbitLayer() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Soft warm-silver moonlight mist in top-right */}
      <div className="absolute top-[6%] right-[4%] h-[240px] w-[240px] rounded-full bg-amber-200/[0.11] blur-[75px]" />

      {/* Crescent moon SVG */}
      <svg
        className="absolute top-[10%] right-[6%] h-24 w-24 opacity-80"
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <mask id="crescentMask">
            <rect width="100" height="100" fill="white" />
            <circle cx="62" cy="40" r="30" fill="black" />
          </mask>
          <radialGradient id="moonGlow" cx="35%" cy="50%" r="65%">
            <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.95" />
            <stop offset="65%" stopColor="#fde68a" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#cbd5e1" stopOpacity="0.3" />
          </radialGradient>
        </defs>
        <circle cx="48" cy="50" r="32" fill="url(#moonGlow)" mask="url(#crescentMask)" />
      </svg>

      {/* Upper-right rotating celestial rings */}
      <div className="animate-ambient-orbit-slow absolute -top-28 -right-28 h-[520px] w-[520px] rounded-full border border-slate-300/[0.12]">
        <span className="absolute top-1/2 -left-1 h-2 w-2 rounded-full bg-amber-200/80 shadow-[0_0_10px_rgba(253,230,138,0.85)]" />
      </div>
      <div className="animate-ambient-orbit-reverse absolute -top-44 -right-44 h-[680px] w-[680px] rounded-full border border-slate-300/[0.08]">
        <span className="absolute bottom-[18%] left-[12%] h-1.5 w-1.5 rounded-full bg-slate-200/75 shadow-[0_0_8px_rgba(226,232,240,0.75)]" />
      </div>

      {/* Lower-left delicate orbital arcs */}
      <div className="animate-ambient-orbit-reverse absolute -bottom-48 -left-40 h-[520px] w-[520px] rounded-full border border-slate-300/[0.11]">
        <span className="absolute top-[16%] right-[16%] h-1.5 w-1.5 rounded-full bg-amber-300/75 shadow-[0_0_8px_rgba(251,191,36,0.75)]" />
      </div>
      <div className="absolute -bottom-64 -left-56 h-[680px] w-[680px] rounded-full border border-slate-300/[0.06]" />
    </div>
  );
}

export default function AmbientBackground() {
  const { isDark, lightBgStyle, darkBgStyle } = useBackgroundStyle();

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* Subtle static micro-dot texture */}
      <div
        className="absolute inset-0 opacity-60 dark:opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(180, 140, 90, 0.16) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {!isDark && lightBgStyle === 'sunbeams' && <SunbeamsLayer />}
      {!isDark && lightBgStyle === 'silk' && <SilkWavesLayer />}
      {!isDark && lightBgStyle === 'geometry' && <FrostedGeometryLayer />}
      {!isDark && lightBgStyle === 'leaves' && <LeafShadowsLayer />}

      {isDark && darkBgStyle === 'stars' && <StarryNightLayer />}
      {isDark && darkBgStyle === 'aurora' && <MidnightAuroraLayer />}
      {isDark && darkBgStyle === 'fireflies' && <WarmFirefliesLayer />}
      {isDark && darkBgStyle === 'lunar' && <LunarOrbitLayer />}
    </div>
  );
}
