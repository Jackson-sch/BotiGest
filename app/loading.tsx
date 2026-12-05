import * as React from 'react';

export default function Loading() {
  return (
    <div className="min-h-screen w-full bg-[#000000] flex items-center justify-center">
      <div className="h-8 w-8 rounded-full border-2 border-[#0071e3]/30 border-t-[#0071e3] animate-spin" />
    </div>
  );
}
