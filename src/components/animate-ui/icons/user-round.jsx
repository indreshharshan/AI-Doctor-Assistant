import React from 'react';
import { motion } from 'motion/react';
import { IconWrapper, useAnimateIconContext } from './icon.jsx';

const animations = {
  path: {
    initial: { y: 0 },
    animate: {
      y: [0, 3, -2, 0],
      transition: {
        duration: 0.6,
        ease: 'easeInOut',
      },
    },
  },
  circle: {
    initial: { y: 0 },
    animate: {
      y: [0, 1, -2, 0],
      transition: {
        duration: 0.6,
        ease: 'easeInOut',
      },
    },
  },
};

function UserRoundSvg({ size = 20, className = '', ...props }) {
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
      <motion.path
        d="M20 21a8 8 0 0 0-16 0"
        variants={animations.path}
        initial="initial"
        animate={controls}
      />
      <motion.circle
        cx={12}
        cy={8}
        r={5}
        variants={animations.circle}
        initial="initial"
        animate={controls}
      />
    </motion.svg>
  );
}

export function UserRound({ size = 20, animateOnHover = true, className = '', ...props }) {
  return (
    <IconWrapper
      icon={UserRoundSvg}
      size={size}
      animateOnHover={animateOnHover}
      className={className}
      {...props}
    />
  );
}

export { UserRound as UserRoundIcon };
export default UserRound;
