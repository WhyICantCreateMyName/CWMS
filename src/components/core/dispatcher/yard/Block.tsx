import React, { useMemo, useState, useRef, useEffect } from "react";
import { Block } from "@/types/block";
import { Plug, Ban, AlertTriangle, Receipt, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useInventoryLedgers } from "@/hooks/useInventoryLedger";
import { useJobOrders } from "@/hooks/useJobOrders";
import { useIotDeviceStatus } from "@/hooks/useIotDevice";
import BillingPreviewModal from "./BillingPreviewModal";
import TierView from "./Tier";
import { useBlockOccupancy } from "@/hooks/useBlock";

interface BlockViewProps {
  block: Block;
}

const BlockView: React.FC<BlockViewProps> = ({ block }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [billingLedgerId, setBillingLedgerId] = useState<string | null>(null);


  const { maxBays, maxRows, maxTiers, blockName, blockExceptions = [], blockId, preferredSizeTeu } = block;

  // 1-TEU block: uses ISO 9711 odd/even bay system (odd=20ft, even 4k+2=40ft, 4k=boundary)
  const isMixedTeuBlock = preferredSizeTeu === 1;

  const { data: occupancyData } = useBlockOccupancy(blockId);

  const [ledgerData, setLedgerData] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const { data: chunkRes, isLoading } = useInventoryLedgers({ blockId, status: "IN_YARD", page: currentPage, limit: 50 });

  // Synchronous render-phase state adjustment when blockId changes
  const lastBlockIdRef = useRef<number>(blockId);
  if (lastBlockIdRef.current !== blockId) {
    lastBlockIdRef.current = blockId;
    setLedgerData([]);
    setCurrentPage(1);
  }

  useEffect(() => {
    if (chunkRes && chunkRes.data && chunkRes.data.length > 0) {
      // Discard chunk if it belongs to a different block (race condition protection)
      if (chunkRes.data[0].blockId !== blockId) return;

      setLedgerData(prev => {
        const newData = [...prev];
        chunkRes.data.forEach(item => {
          if (!newData.some(existing => existing.ledgerId === item.ledgerId)) {
            newData.push(item);
          }
        });
        return newData;
      });
    }
  }, [chunkRes, blockId]);

  useEffect(() => {
    if (!chunkRes || isLoading) return;
    if (chunkRes.data && chunkRes.data.length > 0 && chunkRes.data[0].blockId !== blockId) return;

    const totalLoaded = ledgerData.length;
    const total = chunkRes.total;
    const totalPages = Math.ceil(total / 50);

    if (totalLoaded > 0 && totalLoaded < total && currentPage < totalPages) {
      setCurrentPage(prev => prev + 1);
    }
  }, [ledgerData.length, chunkRes, isLoading, currentPage, blockId]);

  const { data: jobRes } = useJobOrders({ blockId, status: "GATE_CHECKED", limit: 1000 });
  const pendingJobs = jobRes?.data || [];

  const { data: iotStatus } = useIotDeviceStatus();

  const warningMap = useMemo(() => {
    const map = new Map<string, any>();
    iotStatus?.forEach(status => {
      if (status.isWarning) {
        map.set(status.containerIsoCode, status);
      }
    });
    return map;
  }, [iotStatus]);

  const slotMap = useMemo(() => {
    const map = new Map<string, { status: "Occupied" | "PENDING" | "IN_PROGRESS" | "GATE_CHECKED" | "PICKED_UP", isoCode: string, isPlaceholder?: boolean }>();

    if (occupancyData) {
      for (let b = 1; b <= maxBays; b++) {
        for (let r = 1; r <= maxRows; r++) {
          for (let t = 1; t <= maxTiers; t++) {
            const val = occupancyData[b]?.[r]?.[t];
            if (val === 1) {
              map.set(`${b}-${r}-${t}`, { status: "Occupied", isoCode: "", isPlaceholder: true });
            } else if (val === 2) {
              map.set(`${b}-${r}-${t}`, { status: "PENDING", isoCode: "", isPlaceholder: true });
            }
          }
        }
      }
    }

    ledgerData.forEach((inv) => {
      if (inv.occupiedPos) {
        try {
          const pos = JSON.parse(inv.occupiedPos);
          const bay = pos.bay ?? pos.Bay;
          const row = pos.row ?? pos.Row;
          const tier = pos.tier ?? pos.Tier;
          if (bay !== undefined) {
            map.set(`${bay}-${row}-${tier}`, { status: "Occupied", isoCode: inv.isoCode });
          }
        } catch (e) { }
      }
    });

    pendingJobs.forEach((job) => {
      if (job.occupiedPos) {
        try {
          const pos = JSON.parse(job.occupiedPos);
          const bay = pos.bay ?? pos.Bay;
          const row = pos.row ?? pos.Row;
          const tier = pos.tier ?? pos.Tier;
          if (bay !== undefined) {
            const jobStatus = (job.status || "PENDING").toUpperCase();
            map.set(`${bay}-${row}-${tier}`, {
              status: jobStatus as any,
              isoCode: job?.container?.isoCode || job?.isoCode || ""
            });
          }
        } catch (e) { }
      }
    });

    return map;
  }, [occupancyData, ledgerData, pendingJobs, maxBays, maxRows, maxTiers]);

  const tiers = Array.from({ length: maxTiers }, (_, i) => i + 1);
  const bays = Array.from({ length: maxBays }, (_, i) => i + 1);
  const rows = Array.from({ length: maxRows }, (_, i) => i + 1);

  // Physical bay count for display
  // 1-TEU block: maxBays=39 → 20 odd positions (20ft) + 9 even positions (40ft)
  // N-TEU block: all bays are uniform
  const physicalBayCount = isMixedTeuBlock ? Math.ceil(maxBays / 2) : maxBays;
  const fortyFtSlotCount = isMixedTeuBlock ? Math.floor(maxBays / 4) : 0;

  const getExceptionForSlot = (b: number, r: number, t: number) => {
    return blockExceptions.find(
      (e) =>
        b >= e.fromBay && b <= e.toBay &&
        r >= e.fromRow && r <= e.toRow &&
        t >= e.fromTier && t <= e.toTier
    );
  };

  return (
    <div
      ref={containerRef}
      className="relative flex flex-col gap-8 p-4 md:p-8 bg-white dark:bg-gray-900 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-gray-800 dark:text-white">
            Sơ đồ chi tiết Block: <span className="text-brand-500">{blockName}</span>
          </h3>
          <p className="text-xs text-gray-400 mt-1 uppercase tracking-widest font-semibold">
            {isMixedTeuBlock ? (
              <>
                Cấu trúc: {physicalBayCount} Bay vật lý × {maxRows} Row × {maxTiers} Tier
                <span className="ml-2 text-brand-400 normal-case font-normal">(20ft ×{physicalBayCount} · 40ft ×{fortyFtSlotCount})</span>
              </>
            ) : (
              <>Cấu trúc: {maxBays} Bay × {maxRows} Row × {maxTiers} Tier
                <span className="ml-2 text-brand-400 normal-case font-normal">(preferred: {preferredSizeTeu} TEU)</span>
              </>
            )}
          </p>
        </div>
        <YardLegend />
      </div>

      <div className="grid grid-cols-1 2xl:grid-cols-2 gap-x-16 gap-y-20">
        {tiers.map((tier) => (
          <TierView
            key={tier}
            tier={tier}
            rows={rows}
            bays={bays}
            slotMap={slotMap}
            warningMap={warningMap}
            inventories={ledgerData}
            setBillingLedgerId={setBillingLedgerId}
            getExceptionForSlot={getExceptionForSlot}
            isMixedTeuBlock={isMixedTeuBlock}
          />
        ))}
      </div>



      <BillingPreviewModal
        isOpen={!!billingLedgerId}
        onClose={() => setBillingLedgerId(null)}
        ledgerId={billingLedgerId || ""}
      />
    </div>
  );
}

const YardLegend = () => (
  <div className="flex flex-wrap gap-4">
    <div className="flex items-center gap-2">
      <div className="w-6 h-3.5 rounded-[4px] bg-gray-50/50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700"></div>
      <span className="text-[11px] font-bold text-gray-500 uppercase">Trống 20ft</span>
    </div>
    <div className="flex items-center gap-2">
      <div className="w-11 h-3.5 rounded-[4px] bg-gray-50/50 dark:bg-gray-800 border border-dashed border-gray-300 dark:border-gray-600 relative flex items-center justify-center">
        <div className="absolute inset-0 flex items-center"><div className="w-full h-[1px] bg-gray-300 dark:bg-gray-600 opacity-60" /></div>
      </div>
      <span className="text-[11px] font-bold text-gray-500 uppercase">Trống 40ft</span>
    </div>
    <div className="flex items-center gap-2">
      <div className="w-6 h-3.5 rounded-[4px] bg-success-500 shadow-sm"></div>
      <span className="text-[11px] font-bold text-gray-500 uppercase">Có hàng</span>
    </div>
    <div className="flex items-center gap-2">
      <div className="w-6 h-3.5 rounded-[4px] bg-warning-400 shadow-sm"></div>
      <span className="text-[11px] font-bold text-gray-500 uppercase">Chờ / Di chuyển</span>
    </div>
    <div className="flex items-center gap-2">
      <div className="w-6 h-3.5 rounded-[4px] border-[1.5px] border-blue-500 bg-blue-50/50 flex items-center justify-center">
        <Plug size={8} className="text-blue-500 opacity-60" />
      </div>
      <span className="text-[11px] font-bold text-gray-500 uppercase">Cont Lạnh</span>
    </div>
    <div className="flex items-center gap-2">
      <div className="w-6 h-3.5 rounded-[4px] border-[1.5px] border-dashed border-red-300 bg-red-50/30 flex items-center justify-center">
        <Ban size={8} className="text-red-400" />
      </div>
      <span className="text-[11px] font-bold text-gray-500 uppercase">Vô hiệu hóa</span>
    </div>
    <div className="flex items-center gap-2">
      <div className="w-6 h-3.5 rounded-[4px] bg-red-500 animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.8)]"></div>
      <span className="text-[11px] font-bold text-gray-500 uppercase">Cảnh báo nhiệt</span>
    </div>
  </div>
);

const styles = `
@keyframes heartbeat {
  0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.8); }
  70% { box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
  100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
}
.animate-heartbeat {
  animation: heartbeat 1.5s infinite cubic-bezier(0.66, 0, 0, 1);
  background-color: #ef4444 !important;
  border-color: #b91c1c !important;
  z-index: 10;
}
`;

if (typeof document !== 'undefined') {
  const styleSheet = document.createElement("style");
  styleSheet.innerText = styles;
  document.head.appendChild(styleSheet);
}

export default BlockView;
