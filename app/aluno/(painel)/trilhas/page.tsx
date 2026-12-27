"use client";

import Tracks from "@/components/escola/Tracks";
import { useStudent } from "@/components/escola/StudentShell";

export default function TrilhasPage() {
  const { tracks } = useStudent();
  return (
    <div className="max-w-[860px]">
      <h1 className="text-[24px]">Trilhas</h1>
      {tracks.length ? <Tracks tracks={tracks} /> : <p className="mt-3 text-[16px] text-[#5B6065]">Nenhuma trilha publicada ainda.</p>}
    </div>
  );
}
