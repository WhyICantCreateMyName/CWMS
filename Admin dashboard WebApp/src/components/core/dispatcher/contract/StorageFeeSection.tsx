import React from "react";
import ComponentCard from "@/components/common/ComponentCard";
import Label from "@/components/form/Label";
import CurrencyInput from "@/components/form/input/CurrencyInput";

interface StorageFeeSectionProps {
  formData: any;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const StorageFeeSection: React.FC<StorageFeeSectionProps> = ({
  formData,
  handleInputChange,
}) => {
  return (
    <ComponentCard title="Phí lưu bãi theo bậc (Storage Fees)">
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="freeDays">Số ngày miễn phí</Label>
            <input
              id="freeDays"
              name="freeDays"
              type="number"
              value={formData.freeDays.toString()}
              onChange={handleInputChange}
              className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs outline-none focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {/* Tier 1 */}
          <div className="p-4 border border-gray-100 rounded-xl dark:border-gray-800 bg-gray-50/50 dark:bg-white/[0.03]">
            <h4 className="mb-3 text-sm font-bold text-gray-800 uppercase dark:text-white/90">Bậc 1</h4>
            <div className="space-y-3">
              <div>
                <CurrencyInput
                  id="tier1MaxDay"
                  name="tier1MaxDay"
                  value={formData.tier1MaxDay}
                  label="Số ngày tối đa"
                  handleInputChange={handleInputChange}
                />
              </div>
              <div>
                <CurrencyInput
                  id="tier1Fee"
                  name="tier1Fee"
                  value={formData.tier1Fee}
                  label="Phí/Ngày (VNĐ)"
                  handleInputChange={handleInputChange}
                />
              </div>
            </div>
          </div>

          {/* Tier 2 */}
          <div className="p-4 border border-gray-100 rounded-xl dark:border-gray-800 bg-gray-50/50 dark:bg-white/[0.03]">
            <h4 className="mb-3 text-sm font-bold text-gray-800 uppercase dark:text-white/90">Bậc 2</h4>
            <div className="space-y-3">
              <div>
                <CurrencyInput
                  id="tier2MaxDay"
                  name="tier2MaxDay"
                  value={formData.tier2MaxDay}
                  label="Số ngày tối đa"
                  handleInputChange={handleInputChange}
                />
              </div>
              <div>
                <CurrencyInput
                  id="tier2Fee"
                  name="tier2Fee"
                  value={formData.tier2Fee}
                  label="Phí/Ngày (VNĐ)"
                  handleInputChange={handleInputChange}
                />
              </div>
            </div>
          </div>

          {/* Tier 3 */}
          <div className="p-4 border border-gray-100 rounded-xl dark:border-gray-800 bg-gray-50/50 dark:bg-white/[0.03]">
            <h4 className="mb-3 text-sm font-bold text-gray-800 uppercase dark:text-white/90">Bậc 3</h4>
            <div className="space-y-3">
              <p className="mt-2 text-xs text-gray-500 italic">Áp dụng cho những ngày còn lại</p>
              <div>
                <CurrencyInput
                  id="tier3Fee"
                  name="tier3Fee"
                  value={formData.tier3Fee}
                  label="Phí/Ngày (VNĐ)"
                  handleInputChange={handleInputChange}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </ComponentCard>
  );
};

export default StorageFeeSection;
