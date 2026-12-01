import React from "react";
import ComponentCard from "@/components/common/ComponentCard";
import Label from "@/components/form/Label";
import CurrencyInput from "@/components/form/input/CurrencyInput";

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
        <CurrencyInput
          id="lolo20ftFee"
          name="lolo20ftFee"
          value={formData.lolo20ftFee}
          label="Phí Container 20ft (VNĐ)"
          handleInputChange={handleInputChange}
        />
        <CurrencyInput
          id="lolo40ftFee"
          name="lolo40ftFee"
          value={formData.lolo40ftFee}
          label="Phí Container 40ft (VNĐ)"
          handleInputChange={handleInputChange}
        />
        <CurrencyInput
          id="lolo45ftFee"
          name="lolo45ftFee"
          value={formData.lolo45ftFee}
          label="Phí Container 45ft (VNĐ)"
          handleInputChange={handleInputChange}
        />
        <CurrencyInput
          id="reeferPowerFee"
          name="reeferPowerFee"
          value={formData.reeferPowerFee}
          label="Cắm điện Reefers (VNĐ/Giờ)"
          handleInputChange={handleInputChange}
        />
        <CurrencyInput
          id="internalTransportFee"
          name="internalTransportFee"
          value={formData.internalTransportFee}
          label="Phí vận chuyển nội bộ (VNĐ/Km)"
          description="Đơn giá tính theo số Kilômét di chuyển thực tế của rơ-moóc nội bộ"
          handleInputChange={handleInputChange}
        />
      </div>
    </ComponentCard>
  );
};

export default LoloFeeSection;