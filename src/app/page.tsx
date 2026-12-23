'use client';

import dynamic from 'next/dynamic';

const Converter = dynamic(() => import('../App').then(({ App }) => App), { ssr: false });

export default function Home() {
  return <Converter />;
}
