export function SpiralBinding({ rings = 14 }: { rings?: number }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none flex h-6 w-full select-none items-start justify-between px-4 pt-0.5"
    >
      {Array.from({ length: rings }).map((_, idx) => (
        <div key={idx} className="relative flex flex-col items-center">
          {/* Metallic Twin-Ring Wire Loop */}
          <div className="z-10 flex gap-[2px]">
            <span className="h-4 w-[2.5px] rounded-full bg-gradient-to-b from-[#F3F4F6] via-[#9CA3AF] to-[#4B5563] shadow-[0_1px_1px_rgba(0,0,0,0.45)]" />
            <span className="h-4 w-[2.5px] rounded-full bg-gradient-to-b from-[#E5E7EB] via-[#9CA3AF] to-[#374151] shadow-[0_1px_1px_rgba(0,0,0,0.45)]" />
          </div>
          {/* Punched Notebook Hole */}
          <span className="-mt-1.5 h-2 w-2.5 rounded-full border border-[#141413]/25 bg-[#121211]/85 dark:border-white/15 dark:bg-[#09090B]" />
        </div>
      ))}
    </div>
  )
}
