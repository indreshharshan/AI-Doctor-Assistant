import React from 'react';
import { motion } from 'motion/react';
import { IconWrapper, useAnimateIconContext } from './icon.jsx';

const animations = {
  group: {
    initial: { x: 0 },
    animate: {
      x: [0, 4, -1, 0],
      transition: {
        duration: 0.5,
        ease: 'easeInOut',
      },
    },
  },
  door: {
    initial: { opacity: 1 },
    animate: {
      opacity: [1, 0.7, 1],
      transition: { duration: 0.5 },
    },
  },
};

function LogInSvg({ size = 20, className = '', ...props }) {
  const { controls } = useAnimateIconContext();

  return (
    <motion.svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <motion.g variants={animations.group} initial="initial" animate={controls}>
        <motion.path d="m10 17 5-5-5-5" />
        <motion.path d="M15 12H3" />
      </motion.g>
      <motion.path
        d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"
        variants={animations.door}
        initial="initial"
        animate={controls}
      />
    </motion.svg>
  );
}

export function LogIn({ size = 20, animateOnHover = true, className = '', ...props }) {
  return (
    <IconWrapper
      icon={LogInSvg}
      size={size}
      animateOnHover={animateOnHover}
      className={className}
      {...props}
    />
  );
}

export { LogIn as LogInIcon };
export default LogIn;
