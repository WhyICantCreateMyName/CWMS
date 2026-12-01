"use client";

import React, { createContext, useCallback, useContext, useState } from "react";

interface LoadingContextType {
  isLoading: boolean;
  showLoading: () => void;
  hideLoading: () => void;
}

const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

export function LoadingSpinner({
  message = "Đang tải...",
  className = "min-h-[60vh]"
}: {
  message?: string;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center justify-center gap-4 text-gray-500 ${className}`}>
      {/* Outer ring */}
      <div className="relative w-16 h-16">
        {/* Spinning gradient ring */}
        <div className="absolute inset-0 rounded-full animate-spin"
          style={{
            background: "conic-gradient(from 0deg, transparent 0%, #465FFF 100%)",
            WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 4px), white calc(100% - 4px))",
            mask: "radial-gradient(farthest-side, transparent calc(100% - 4px), white calc(100% - 4px))",
          }}
        />
        {/* Center dot */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-4 h-4 rounded-full bg-brand-500 animate-pulse" />
        </div>
      </div>
      <span className="text-sm font-medium text-gray-500 dark:text-gray-400 tracking-wide animate-pulse">
        {message}
      </span>
    </div>
  );
}

function LoadingOverlay() {
  return (
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center bg-white/70 dark:bg-gray-900/70 backdrop-blur-sm"
      aria-label="Đang tải..."
      role="status"
    >
      <LoadingSpinner className="" />
    </div>
  );
}

export const LoadingProvider = ({ children }: { children: React.ReactNode }) => {
  const [isLoading, setIsLoading] = useState(false);

  const showLoading = useCallback(() => setIsLoading(true), []);
  const hideLoading = useCallback(() => setIsLoading(false), []);

  return (
    <LoadingContext.Provider value={{ isLoading, showLoading, hideLoading }}>
      {children}
      {isLoading && <LoadingOverlay />}
    </LoadingContext.Provider>
  );
};

export const useLoading = (): LoadingContextType => {
  const ctx = useContext(LoadingContext);
  if (!ctx) throw new Error("useLoading must be used within a LoadingProvider");
  return ctx;
};
