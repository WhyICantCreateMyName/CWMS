"use client";

import React, { useState } from "react";
import { useContract } from "@/hooks/useContract";
import { useCustomers } from "@/hooks/useCustomer";
import { useRouter } from "next/navigation";
import { Toast } from "@/context/ToastContext";
import Button from "@/components/ui/button/Button";

// Sections
import GeneralInfoSection from "./GeneralInfoSection";
import LoloFeeSection from "./LoloFeeSection";
import StorageFeeSection from "./StorageFeeSection";

export default function ContractCreateForm() {
  const router = useRouter();
  const { createContract, isCreatingContract } = useContract();
  const { data: customerData, isLoading: isLoadingCustomers } = useCustomers({
    page: 1,
  });

  const [formData, setFormData] = useState({
    customerId: "",
    contractNumber: "",
    startDate: "",
    endDate: "",
    lolo20ftFee: 0,
    lolo40ftFee: 0,
    lolo45ftFee: 0,
    freeDays: 7,
    tier1MaxDay: 14,
    tier1Fee: 0,
    tier2MaxDay: 30,
    tier2Fee: 0,
    tier3Fee: 0,
    reeferPowerFee: 0,
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "number" ? parseFloat(value) || 0 : value,
    }));
  };

  const handleSelectChange = (value: string) => {
    setFormData((prev) => ({ ...prev, customerId: value }));
  };

  const handleDateChange = (date: any, name: string) => {
    setFormData((prev) => ({
      ...prev,
      [name]: date[0] ? date[0].toISOString().split("T")[0] : "",
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formData.customerId ||
      !formData.contractNumber ||
      !formData.startDate ||
      !formData.endDate
    ) {
      Toast.show({
        title: "Thông báo",
        message: "Vui lòng điền đầy đủ các thông tin bắt buộc (*).",
        variant: "warning",
      });
      return;
    }

    try {
      const result = await createContract(formData);
      if (result === 200 || result === 201) {
        Toast.show({
          title: "Thành công",
          message: "Hợp đồng được tạo thành công!",
          variant: "success",
        });
        router.push("/dispatcher/job-order");
      } else {
        Toast.show({
          title: "Lỗi",
          message: "Có lỗi xảy ra khi tạo hợp đồng. Vui lòng thử lại sau.",
          variant: "error",
        });
      }
    } catch (error) {
      console.error(error);
      Toast.show({
        title: "Lỗi hệ thống",
        message: "Không thể kết nối đến máy chủ.",
        variant: "error",
      });
    }
  };

  const customerOptions =
    customerData?.data.map((c) => ({
      value: c.customerId,
      label: c.companyName,
    })) || [];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <GeneralInfoSection
          formData={formData}
          customerOptions={customerOptions}
          isLoadingCustomers={isLoadingCustomers}
          handleInputChange={handleInputChange}
          handleSelectChange={handleSelectChange}
          handleDateChange={handleDateChange}
        />

        <LoloFeeSection
          formData={formData}
          handleInputChange={handleInputChange}
        />
      </div>

      <StorageFeeSection
        formData={formData}
        handleInputChange={handleInputChange}
      />

      <div className="flex items-center justify-end gap-4">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Hủy
        </Button>
        <Button type="submit" disabled={isCreatingContract}>
          {isCreatingContract ? "Đang xử lý..." : "Tạo hợp đồng"}
        </Button>
      </div>
    </form>
  );
}
