import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { motion, useAnimation } from 'motion/react';

const AnimateIconContext = createContext(null);

export function useAnimateIconContext() {
  const context = useContext(AnimateIconContext);
  if (!context) {
    return {
      controls: undefined,
      active: false,
    };
  }
  return context;
}

export function IconWrapper({
  icon: IconComponent,
  size = 20,
  animateOnHover = false,
  animateOnTap = false,
  className = '',
  ...props
}) {
  const controls = useAnimation();
  const [isHovered, setIsHovered] = useState(false);
  const isAnimatingRef = useRef(false);

  const startAnim = useCallback(async () => {
    if (isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    try {
      await controls.start('animate');
    } catch {
      // ignore
    } finally {
      try {
        await controls.start('initial');
      } catch {
        // ignore
      }
      isAnimatingRef.current = false;
    }
  }, [controls]);

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (animateOnHover) {
      startAnim();
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  const handlePointerDown = () => {
    if (animateOnTap) {
      startAnim();
    }
  };

  return (
    <AnimateIconContext.Provider value={{ controls, active: isHovered }}>
      <span
        className={`inline-flex items-center justify-center ${className}`}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onPointerDown={handlePointerDown}
      >
        <IconComponent size={size} {...props} />
      </span>
    </AnimateIconContext.Provider>
  );
}
