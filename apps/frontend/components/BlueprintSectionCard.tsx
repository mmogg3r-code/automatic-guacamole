'use client';

import { motion } from 'framer-motion';

type Props = {
  index: number;
  title: string;
  content: string;
};

export function BlueprintSectionCard({ index, title, content }: Props) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03, duration: 0.35 }}
      className="glass rounded-2xl p-5 shadow-neon"
    >
      <h3 className="text-lg font-semibold text-neon">{index + 1}. {title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-200">{content}</p>
    </motion.article>
  );
}
