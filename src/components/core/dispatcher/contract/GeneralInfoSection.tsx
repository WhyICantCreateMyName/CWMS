import React from "react";
import ComponentCard from "@/components/common/ComponentCard";
import Label from "@/components/form/Label";
import Select from "@/components/form/Select";
import DatePicker from "@/components/form/date-picker";

interface GeneralInfoSectionProps {
  formData: any;
  customerOptions: { value: string; label: string }[];
  isLoadingCustomers: boolean;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleSelectChange: (value: string) => void;
  handleDateChange: (date: any, name: string) => void;
}

const GeneralInfoSection: React.FC<GeneralInfoSectionProps> = ({
  formData,
  customerOptions,
  isLoadingCustomers,
  handleInputChange,
  handleSelectChange,
  handleDateChange,
}) => {
  return (
    <ComponentCard title="Thông tin chung">
      <div className="space-y-4">
        <div>
          <Label>Khách hàng <span className="text-error-500">*</span></Label>
          <Select
            options={customerOptions}
            placeholder={isLoadingCustomers ? "Đang tải khách hàng..." : "Chọn khách hàng"}
            onChange={handleSelectChange}
            defaultValue={formData.customerId}
          />
        </div>

        <div>
          <Label htmlFor="contractNumber">Số hiệu hợp đồng *</Label>
          <input
            id="contractNumber"
            name="contractNumber"
            type="text"
            placeholder="VD: CT-2024-001"
            value={formData.contractNumber}
            onChange={handleInputChange}
            className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs outline-none focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <DatePicker
            id="startDate"
            label="Ngày bắt đầu *"
            placeholder="Chọn ngày"
            defaultDate={formData.startDate}
            onChange={(d) => handleDateChange(d, "startDate")}
          />
          <DatePicker
            id="endDate"
            label="Ngày kết thúc *"
            placeholder="Chọn ngày"
            defaultDate={formData.endDate}
            onChange={(d) => handleDateChange(d, "endDate")}
          />
        </div>
      </div>
    </ComponentCard>
  );
};

export default GeneralInfoSection;
