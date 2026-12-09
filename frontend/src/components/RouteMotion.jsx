import { motion, useReducedMotion } from 'framer-motion';

export default function RouteMotion({ children }) {
  const reducedMotion = useReducedMotion();
  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.18 }}
    >
      {children}
    </motion.div>
  );
}
