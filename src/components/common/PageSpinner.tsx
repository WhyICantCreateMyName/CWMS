export default function PageSpinner() {
  return (
    <div className="fixed inset-0 z-[99998] flex items-center justify-center bg-white dark:bg-gray-900">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-16 h-16">
          <div
            className="absolute inset-0 rounded-full animate-spin"
            style={{
              background: "conic-gradient(from 0deg, transparent 0%, #465FFF 100%)",
              WebkitMask:
                "radial-gradient(farthest-side, transparent calc(100% - 4px), white calc(100% - 4px))",
              mask: "radial-gradient(farthest-side, transparent calc(100% - 4px), white calc(100% - 4px))",
            }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-4 h-4 rounded-full bg-brand-500 animate-pulse" />
          </div>
        </div>
        <span className="text-sm font-medium text-gray-400 dark:text-gray-500 tracking-wide animate-pulse">
          Đang tải...
        </span>
      </div>
    </div>
  );
}
