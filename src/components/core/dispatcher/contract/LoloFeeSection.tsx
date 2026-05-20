import React from "react";
import ComponentCard from "@/components/common/ComponentCard";
import Label from "@/components/form/Label";

interface LoloFeeSectionProps {
  formData: any;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const LoloFeeSection: React.FC<LoloFeeSectionProps> = ({
  formData,
  handleInputChange,
}) => {
  return (
    <ComponentCard title="Biểu phí nâng hạ (LOLO)">
      <div className="space-y-4">
        <div>
          <Label htmlFor="lolo20ftFee">Phí Container 20ft (VNĐ)</Label>
          <input
            id="lolo20ftFee"
            name="lolo20ftFee"
            type="number"
            value={formData.lolo20ftFee.toString()}
            onChange={handleInputChange}
            className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs outline-none focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
          />
        </div>
        <div>
          <Label htmlFor="lolo40ftFee">Phí Container 40ft (VNĐ)</Label>
          <input
            id="lolo40ftFee"
            name="lolo40ftFee"
            type="number"
            value={formData.lolo40ftFee.toString()}
            onChange={handleInputChange}
            className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs outline-none focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
          />
        </div>
        <div>
          <Label htmlFor="lolo45ftFee">Phí Container 45ft (VNĐ)</Label>
          <input
            id="lolo45ftFee"
            name="lolo45ftFee"
            type="number"
            value={formData.lolo45ftFee.toString()}
            onChange={handleInputChange}
            className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs outline-none focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
          />
        </div>
        <div>
          <Label htmlFor="reeferPowerFee">Cắm điện Reefers (VNĐ/Giờ)</Label>
          <input
            id="reeferPowerFee"
            name="reeferPowerFee"
            type="number"
            value={formData.reeferPowerFee.toString()}
            onChange={handleInputChange}
            className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs outline-none focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
          />
        </div>
        <div>
          <Label htmlFor="internalTransportFee">Phí vận chuyển nội bộ (VNĐ/chuyến)</Label>
          <p className="text-xs text-gray-400 mb-1">Áp dụng khi lệnh vận chuyển dùng xe đầu kéo nội bộ của bãi</p>
          <input
            id="internalTransportFee"
            name="internalTransportFee"
            type="number"
            min={0}
            value={formData.internalTransportFee.toString()}
            onChange={handleInputChange}
            className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs outline-none focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
          />
        </div>
      </div>
    </ComponentCard>
  );
};

export default LoloFeeSection;
