import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

interface CrystalRevealImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  /** Base editorial look when cursor is away */
  restFilterClass?: string;
  /** Diameter of the crystal-clear reveal aperture in pixels */
  lensRadius?: number;
  /** Use contain inside full-screen lightbox so aspect ratios match pixel-for-pixel */
  objectFit?: 'cover' | 'contain';
  /** Disable hover zoom when layers must align strictly edge-to-edge */
  zoomOnHover?: boolean;
}

/**
 * Lando Norris-inspired cursor-tracked reveal lens:
 * - At rest: displays a cohesive moody editorial grade (clean, zero cloudy noise).
 * - On hover: a spring-smoothed circular aperture tracks the cursor and reveals
 *   the 100% raw, untouched, full-color crystal-clear photograph right underneath.
 */
export function CrystalRevealImage({
  src,
  alt,
  className = '',
  loading = 'lazy',
  restFilterClass = 'saturate-[0.42] contrast-[0.96] brightness-[0.82]',
  lensRadius = 155,
  objectFit = 'cover',
  zoomOnHover = true,
}: CrystalRevealImageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);

  const rawX = useMotionValue(-999);
  const rawY = useMotionValue(-999);
  const rawR = useMotionValue(0);

  const x = useSpring(rawX, { stiffness: 460, damping: 38, mass: 0.45 });
  const y = useSpring(rawY, { stiffness: 460, damping: 38, mass: 0.45 });
  const r = useSpring(rawR, { stiffness: 320, damping: 30, mass: 0.5 });

  const updatePointer = (clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    rawX.set(clientX - rect.left);
    rawY.set(clientY - rect.top);
  };

  const handleEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    updatePointer(e.clientX, e.clientY);
    setHovered(true);
    rawR.set(lensRadius);
  };

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    updatePointer(e.clientX, e.clientY);
  };

  const handleLeave = () => {
    setHovered(false);
    rawR.set(0);
  };

  const fitClass = objectFit === 'contain' ? 'object-contain' : 'object-cover';
  const zoomClass = zoomOnHover && hovered ? 'scale-[1.03]' : 'scale-100';

  return (
    <div
      ref={containerRef}
      data-protect-media="true"
      onPointerEnter={handleEnter}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative h-full w-full overflow-hidden select-none ${className}`}
    >
      {/* Layer 1: Clean moody editorial rest state (zero grain/wavy noise) */}
      <img
        src={src}
        alt={alt}
        loading={loading}
        draggable={false}
        className={`h-full w-full ${fitClass} transition-all duration-700 ease-out ${
          hovered ? `${zoomClass} saturate-[0.65] brightness-[0.86]` : `${restFilterClass} scale-100`
        }`}
      />

      {/* Layer 2: 100% Untouched Full-Quality Original clipped to cursor spotlight */}
      <CrystalMaskLayer
        src={src}
        x={x}
        y={y}
        r={r}
        hovered={hovered}
        fitClass={fitClass}
        zoomClass={zoomClass}
      />
    </div>
  );
}

interface MaskProps {
  src: string;
  x: ReturnType<typeof useSpring>;
  y: ReturnType<typeof useSpring>;
  r: ReturnType<typeof useSpring>;
  hovered: boolean;
  fitClass: string;
  zoomClass: string;
}

function CrystalMaskLayer({ src, x, y, r, hovered, fitClass, zoomClass }: MaskProps) {
  const [coords, setCoords] = useState({ cx: -999, cy: -999, cr: 0 });

  // Sync spring values cleanly at 60fps for smooth circular mask & optical ring
  useSpringSync(x, y, r, setCoords);

  const maskStyle = `circle(${coords.cr}px at ${coords.cx}px ${coords.cy}px)`;

  return (
    <>
      <div
        aria-hidden="true"
        style={{
          clipPath: maskStyle,
          WebkitClipPath: maskStyle,
          willChange: 'clip-path',
        }}
        className="pointer-events-none absolute inset-0"
      >
        <img
          src={src}
          alt=""
          draggable={false}
          className={`h-full w-full ${fitClass} transition-transform duration-700 ease-out ${zoomClass}`}
        />
      </div>

      {/* Subtle razor-sharp optical aperture ring framing the crystal reveal */}
      <motion.div
        aria-hidden="true"
        animate={{ opacity: hovered ? 1 : 0 }}
        transition={{ duration: 0.18 }}
        style={{
          left: coords.cx,
          top: coords.cy,
          width: coords.cr * 2,
          height: coords.cr * 2,
          transform: 'translate(-50%, -50%)',
        }}
        className="pointer-events-none absolute rounded-full border border-[#F7F2EA]/75 shadow-[0_0_0_1px_rgba(194,47,74,0.65),0_12px_36px_rgba(0,0,0,0.28)]"
      />
    </>
  );
}

function useSpringSync(
  x: ReturnType<typeof useSpring>,
  y: ReturnType<typeof useSpring>,
  r: ReturnType<typeof useSpring>,
  onUpdate: (next: { cx: number; cy: number; cr: number }) => void
) {
  useEffect(() => {
    let raf = 0;
    const flush = () => {
      onUpdate({ cx: x.get(), cy: y.get(), cr: r.get() });
      raf = 0;
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(flush);
    };
    const u1 = x.on('change', schedule);
    const u2 = y.on('change', schedule);
    const u3 = r.on('change', schedule);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      u1();
      u2();
      u3();
    };
  }, [x, y, r, onUpdate]);
}
