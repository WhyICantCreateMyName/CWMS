"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { JobInfo, Step, AuthorizeFormData } from "@/types/authorize";
import { JobOrderApi } from "@/services";

export function useAuthorize() {
    const searchParams = useSearchParams();
    const code = searchParams.get("code") ?? "";

    const [step, setStep] = useState<Step>("loading");
    const [jobInfo, setJobInfo] = useState<JobInfo | null>(null);
    const [errorMsg, setErrorMsg] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const [form, setForm] = useState<AuthorizeFormData>({
        fullName: "",
        phone: "",
        idNumber: "",
        licensePlate: "",
        vehicleType: "Xe đầu kéo",
    });
    const [errors, setErrors] = useState<Partial<AuthorizeFormData>>({});

    // --- Fetch job info by code ---
    useEffect(() => {
        if (!code) {
            setErrorMsg("Link không hợp lệ. Vui lòng kiểm tra lại đường link được cung cấp.");
            setStep("error");
            return;
        }

        const loadJobInfo = async () => {
            try {
                const res = await JobOrderApi.getJobByCode(code);
                if (res.status === 200) {
                    setJobInfo(res.data);
                    if (res.data.driver) {
                        setForm({
                            fullName: res.data.driver.fullName ?? "",
                            phone: res.data.driver.phone ?? "",
                            idNumber: res.data.driver.idNumber ?? "",
                            licensePlate: res.data.driver.licensePlate ?? "",
                            vehicleType: res.data.driver.vehicleType ?? "Xe đầu kéo",
                        });
                        setStep("success");
                    } else {
                        setStep("form");
                    }
                } else {
                    setErrorMsg(res.data?.message || "Mã xác nhận không hợp lệ hoặc link đã hết hiệu lực.");
                    setStep("error");
                }
            } catch (err: any) {
                setErrorMsg("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
                setStep("error");
            }
        };

        loadJobInfo();
    }, [code]);

    // --- Form validation ---
    const validate = () => {
        const errs: Partial<AuthorizeFormData> = {};
        if (!form.fullName.trim()) errs.fullName = "Vui lòng nhập họ và tên";
        if (!form.phone.trim()) errs.phone = "Vui lòng nhập số điện thoại";
        else if (!/^0\d{8,10}$/.test(form.phone.trim())) errs.phone = "Số điện thoại không hợp lệ";
        if (!form.idNumber.trim()) errs.idNumber = "Vui lòng nhập CCCD / GPLX";
        if (!form.licensePlate.trim()) errs.licensePlate = "Vui lòng nhập biển số xe";
        if (!form.vehicleType.trim()) errs.vehicleType = "Vui lòng chọn loại xe";
        setErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const updateForm = (key: keyof AuthorizeFormData, value: string) => {
        setForm(prev => ({ ...prev, [key]: value }));
    };

    const goToForm = () => {
        setStep("form");
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate()) return;

        setSubmitting(true);
        try {
            const res = await JobOrderApi.submitAuthorize(code, form);
            if (res.status === 200) {
                setStep("success");
            } else {
                setErrorMsg(res.data?.message || "Đã xảy ra lỗi. Vui lòng thử lại.");
                setStep("error");
            }
        } catch (err: any) {
            setErrorMsg("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
            setStep("error");
        } finally {
            setSubmitting(false);
        }
    };

    return {
        code,
        step,
        jobInfo,
        errorMsg,
        submitting,
        form,
        errors,
        updateForm,
        handleSubmit,
        goToForm,
    };
}
