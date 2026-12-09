import { motion, useReducedMotion } from 'framer-motion';
import { Suspense } from 'react';
import Skeleton from './Skeleton.jsx';

export default function RouteMotion({ children }) {
  const reducedMotion = useReducedMotion();
  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.18 }}
    >
      <Suspense fallback={<Skeleton label="Loading page" />}>
        {children}
      </Suspense>
    </motion.div>
  );
}
