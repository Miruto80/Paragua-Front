// components/FadeWrapper.jsx
import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { faUmbrellaBeach } from '@fortawesome/free-solid-svg-icons';
import './FadeWrapper.css';

export default function FadeWrapper({ children }) {
  const shouldReduceMotion = useReducedMotion();
  const maskId = `fade-wrapper-beach-mask-${useId().replace(/:/g, '')}`;
  const [iconWidth, iconHeight, , , iconPath] = faUmbrellaBeach.icon;
  const variants = {
    initial: shouldReduceMotion
      ? { opacity: 0 }
      : { opacity: 0, x: 4, y: 12, scale: 0.995 },
    animate: {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      transition: {
        duration: shouldReduceMotion ? 0.1 : 0.26,
        delay: shouldReduceMotion ? 0 : 0.18,
        ease: [0.22, 1, 0.36, 1],
      },
    },
    exit: {
      ...(shouldReduceMotion
        ? { opacity: 0 }
        : { opacity: 0, x: -3, y: -8, scale: 0.995 }),
      transition: {
        duration: shouldReduceMotion ? 0.1 : 0.22,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  return (
    <>
      <motion.div
        variants={variants}
        initial="initial"
        animate="animate"
        exit="exit"
      >
        {children}
      </motion.div>
      {!shouldReduceMotion && (
        <svg
          className="fade-wrapper-beach"
          viewBox="0 0 100 100"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <mask
              id={maskId}
              x="0"
              y="0"
              width="100"
              height="100"
              maskUnits="userSpaceOnUse"
            >
              <rect width="100" height="100" fill="white" />
              <g
                transform={`translate(50 50) scale(${100 / iconWidth}) translate(${-iconWidth / 2} ${-iconHeight / 2})`}
              >
                <path
                  d={iconPath}
                  fill="black"
                  className="fade-wrapper-beach__cutout"
                />
              </g>
            </mask>
          </defs>
          <rect
            width="100"
            height="100"
            fill="black"
            fillOpacity="0.03"
            mask={`url(#${maskId})`}
          />
        </svg>
      )}
    </>
  );
}