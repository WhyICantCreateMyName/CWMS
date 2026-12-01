"use client";

import React, { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useYards } from "@/hooks/useYard";
import { useBlocks } from "@/hooks/useBlock";
import Select from "@/components/form/Select";
import BlockView from "./Block";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { Block } from "@/types/block";
import { Loader2, Map as MapIcon } from "lucide-react";

export default function DispatcherYardManager() {
  const searchParams = useSearchParams();
  const [selectedYardId, setSelectedYardId] = useState<number | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<number | null>(null);

  useEffect(() => {
    const yId = searchParams.get("yardId");
    const bId = searchParams.get("blockId");
    if (yId) setSelectedYardId(parseInt(yId));
    if (bId) setSelectedBlockId(parseInt(bId));
  }, [searchParams]);

  const { data: yardsData, isLoading: isLoadingYards } = useYards({});
  const yards = yardsData?.data || [];

  const { data: blocks = [], isLoading: isLoadingBlocks } = useBlocks(selectedYardId || 0);

  const handleYardChange = (value: string) => {
    setSelectedYardId(parseInt(value));
    setSelectedBlockId(null);
  };

  const handleBlockChange = (value: string) => {
    setSelectedBlockId(parseInt(value));
  };

  const selectedBlock = blocks.find((b) => b.blockId === selectedBlockId);

  return (
    <>
      <PageBreadcrumb
        pageTitle="Sơ đồ hiện trạng Bãi Container"
        pageDescription="Theo dõi vị trí và tình trạng lấp đầy của các Block trong bãi theo thời gian thực."
      />

      <div className="grid grid-cols-12 gap-4 md:gap-6">
        <div className="col-span-12">
          <div className="space-y-6">
            {/* Selection Area */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-5 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider ml-1">
                  Chọn Yard
                </label>
                <Select
                  placeholder="Chọn Yard..."
                  options={yards.map((y) => ({ value: y.yardId.toString(), label: y.yardName }))}
                  onChange={handleYardChange}
                  defaultValue={selectedYardId?.toString()}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider ml-1">
                  Chọn Block
                </label>
                <Select
                  placeholder={selectedYardId ? "Chọn Block..." : "Vui lòng chọn Yard trước"}
                  options={blocks.map((b) => ({ value: b.blockId.toString(), label: b.blockName }))}
                  onChange={handleBlockChange}
                  defaultValue={selectedBlockId?.toString()}
                  className={!selectedYardId ? "opacity-50 pointer-events-none" : ""}
                />
              </div>

              <div className="hidden lg:flex items-center justify-end col-start-4">
                <div className="flex items-center gap-3 px-4 py-2 bg-brand-50 dark:bg-brand-500/10 rounded-xl border border-brand-100 dark:border-brand-500/20">
                  <MapIcon className="text-brand-500" size={20} />
                  <div>
                    <p className="text-[10px] text-brand-400 font-bold uppercase">Dispatcher Mode</p>
                    <p className="text-sm font-bold text-brand-600 dark:text-brand-400">Yard Management</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Map Area */}
            <div className="min-h-[400px]">
              {isLoadingBlocks ? (
                <div className="flex flex-col items-center justify-center h-[400px] gap-3">
                  <Loader2 className="animate-spin text-brand-500" size={40} />
                  <p className="text-gray-500 animate-pulse">Đang tải sơ đồ bãi...</p>
                </div>
              ) : selectedBlock ? (
                <BlockView block={selectedBlock as Block} />
              ) : (
                <div className="flex flex-col items-center justify-center h-[400px] border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-3xl bg-gray-50/50 dark:bg-gray-900/30">
                  <div className="w-20 h-20 bg-white dark:bg-gray-800 rounded-full shadow-sm flex items-center justify-center mb-4">
                    <MapIcon className="text-gray-300 dark:text-gray-600" size={32} />
                  </div>
                  <p className="text-gray-500 font-medium">Vui lòng chọn Yard và Block để xem sơ đồ</p>
                  <p className="text-xs text-gray-400 mt-1">Sơ đồ 2D sẽ hiển thị chi tiết các vị trí container</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};