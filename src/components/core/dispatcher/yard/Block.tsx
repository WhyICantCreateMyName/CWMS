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


  const { maxBays, maxRows, maxTiers, blockName, blockExceptions = [], blockId } = block;

  const { data: occupancyData } = useBlockOccupancy(blockId);

  const [ledgerData, setLedgerData] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const { data: chunkRes } = useInventoryLedgers({ blockId, status: "IN_YARD", page: currentPage, limit: 100 });

  useEffect(() => {
    setLedgerData([]);
    setCurrentPage(1);
  }, [blockId]);

  useEffect(() => {
    if (chunkRes && chunkRes.data.length > 0) {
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
  }, [chunkRes]);

  useEffect(() => {
    if (chunkRes && ledgerData.length > 0 && ledgerData.length < chunkRes.total) {
      if (currentPage < Math.ceil(chunkRes.total / 100)) {
        setCurrentPage(prev => prev + 1);
      }
    }
  }, [ledgerData.length, chunkRes?.total]);

  const { data: jobRes } = useJobOrders({ blockId, status: "Pending,InProgress", limit: 1000 });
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
    const map = new Map<string, { status: "Occupied" | "PENDING" | "IN_PROGRESS", isoCode: string, isPlaceholder?: boolean }>();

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
            map.set(`${bay}-${row}-${tier}`, { status: job.status as "PENDING" | "IN_PROGRESS", isoCode: job?.container?.isoCode || "" });
          }
        } catch (e) { }
      }
    });

    return map;
  }, [occupancyData, ledgerData, pendingJobs, maxBays, maxRows, maxTiers]);

  const tiers = Array.from({ length: maxTiers }, (_, i) => i + 1);
  const bays = Array.from({ length: maxBays }, (_, i) => i + 1);
  const rows = Array.from({ length: maxRows }, (_, i) => i + 1);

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
          <p className="text-xs text-gray-400 mt-1 uppercase tracking-widest font-semibold">Cấu trúc: {maxBays} Bays x {maxRows} Rows x {maxTiers} Tiers</p>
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
  <div className="flex gap-6">
    <div className="flex items-center gap-2">
      <div className="w-6 h-3.5 rounded-[4px] bg-gray-50/50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700"></div>
      <span className="text-[11px] font-bold text-gray-500 uppercase">Trống</span>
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
