'use client';

import {useLocale} from 'next-intl';

/** Placeholder shown while the code editor chunk downloads. */
export default function EditorLoading() {
  const zh = useLocale() === 'zh';
  return (
    <div
      role="status"
      className="flex h-56 items-center justify-center bg-[#1e2530] p-4 font-mono text-sm text-white/60"
    >
      {zh ? '正在加载编辑器…' : 'Loading editor…'}
    </div>
  );
}
