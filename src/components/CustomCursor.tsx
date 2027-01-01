import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState('');
  const [hovered, setHovered] = useState(false);

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);
  const x = useSpring(rawX, { stiffness: 520, damping: 38, mass: 0.45 });
  const y = useSpring(rawY, { stiffness: 520, damping: 38, mass: 0.45 });

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!mq.matches) return;
    setEnabled(true);
    document.body.classList.add('has-custom-cursor');

    const onMove = (e: MouseEvent) => {
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      setVisible(true);

      const target = e.target as HTMLElement | null;
      const cursorEl = target?.closest('[data-cursor]') as HTMLElement | null;
      if (cursorEl) {
        setLabel(cursorEl.getAttribute('data-cursor') || '');
        setHovered(true);
        return;
      }
      const interactive = target?.closest('a, button, input, textarea, select');
      setLabel('');
      setHovered(Boolean(interactive));
    };

    const onLeave = () => setVisible(false);

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      document.body.classList.remove('has-custom-cursor');
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [rawX, rawY]);

  if (!enabled) return null;

  const isLensTarget = label === 'VIEW' || label === 'REEL';

  return (
    <motion.div
      aria-hidden="true"
      style={{ x, y, translateX: '-50%', translateY: '-50%' }}
      animate={{
        opacity: !visible ? 0 : isLensTarget ? 0.9 : 1,
        width: isLensTarget ? 10 : label ? 76 : hovered ? 40 : 14,
        height: isLensTarget ? 10 : label ? 76 : hovered ? 40 : 14,
        backgroundColor: isLensTarget
          ? '#F7F2EA'
          : label
            ? '#C22F4A'
            : hovered
              ? 'rgba(194, 47, 74, 0.22)'
              : '#C22F4A',
        borderColor: isLensTarget ? '#C22F4A' : hovered && !label ? '#C22F4A' : 'transparent',
      }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-none fixed left-0 top-0 z-[110] flex items-center justify-center rounded-full border-2 text-[10px] font-mono font-semibold tracking-[0.16em] text-[#F7F2EA] shadow-rose-glow"
    >
      {label && !isLensTarget ? <span>{label}</span> : null}
    </motion.div>
  );
}
