import React from 'react';
import { View, Text } from 'react-native';
import { Check, MapPin, Truck } from 'lucide-react-native';

export interface JobProgress {
    progressId: string;
    jobId: string;
    status: string;
    completedAt?: string;
}

export interface JobOrder {
    jobId: string;
    jobType: string;
    status: string;
    isoCode: string;
    occupiedPos?: string;
    storageDeadline?: string;
    jobProgresses?: JobProgress[];
    driver?: {
        fullName: string;
    } | null;
    vehicle?: {
        licensePlate: string;
    } | null;
    block?: {
        blockName: string;
    } | null;
    container?: {
        isoCode: string;
        sizeType: string;
    } | null;
}

interface JobProgressTimelineProps {
    job: JobOrder;
}

export default function JobProgressTimeline({ job }: JobProgressTimelineProps) {
    const getSteps = () => {
        switch (job.jobType) {
            case "GATEIN":
                return [
                    { status: "PENDING", doneLabel: "Đã khởi tạo lệnh", activeLabel: "Đang chờ tài xế nhận lệnh", todoLabel: "Chờ nhận lệnh" },
                    { status: "IN_PROGRESS", doneLabel: "Tài xế đã nhận lệnh", activeLabel: "Tài xế đang di chuyển tới kho", todoLabel: "Tài xế di chuyển tới kho" },
                    { status: "PICKED_UP", doneLabel: "Đã lấy container lên xe", activeLabel: "Đang lấy container lên xe", todoLabel: "Lấy container lên xe" },
                    { status: "GATE_CHECKED", doneLabel: "Đã check-in cổng nhập bãi", activeLabel: "Đang vận chuyển về cổng kho", todoLabel: "Vận chuyển về cổng kho" },
                    { status: "COMPLETED", doneLabel: "Đã hạ container vào vị trí bãi", activeLabel: "Đang cẩu container hạ bãi", todoLabel: "Hạ container vào vị trí bãi" },
                ];
            case "GATEOUT":
                return [
                    { status: "PENDING", doneLabel: "Đã khởi tạo lệnh", activeLabel: "Đang chờ tài xế nhận lệnh", todoLabel: "Chờ nhận lệnh" },
                    { status: "IN_PROGRESS", doneLabel: "Tài xế đã vào bãi", activeLabel: "Tài xế đang di chuyển vào bãi", todoLabel: "Tài xế di chuyển vào bãi" },
                    { status: "PICKED_UP", doneLabel: "Đã gắp container lên xe", activeLabel: "Đang gắp container lên xe", todoLabel: "Gắp container lên xe" },
                    { status: "GATE_CHECKED", doneLabel: "Đã thông quan qua cổng xuất bãi", activeLabel: "Đang vận chuyển ra cổng xuất bãi", todoLabel: "Kiểm tra tại cổng xuất bãi" },
                    { status: "COMPLETED", doneLabel: "Đã giao hàng hoàn tất", activeLabel: "Đang di chuyển tới đích và bàn giao", todoLabel: "Vận chuyển tới đích và bàn giao" },
                ];
            case "REPOSITION":
                return [
                    { status: "PENDING", doneLabel: "Đã khởi tạo lệnh", activeLabel: "Đang chờ tài xế nhận lệnh", todoLabel: "Chờ nhận lệnh" },
                    { status: "IN_PROGRESS", doneLabel: "Tài xế đã nhận lệnh di chuyển", activeLabel: "Tài xế đang di chuyển container", todoLabel: "Tài xế di chuyển container" },
                    { status: "COMPLETED", doneLabel: "Đã hạ container xuống vị trí mới", activeLabel: "Đang hạ container xuống vị trí mới", todoLabel: "Hạ container xuống vị trí mới" },
                ];
            default:
                return [
                    { status: "PENDING", doneLabel: "Đã khởi tạo lệnh", activeLabel: "Đang chờ xử lý", todoLabel: "Chờ xử lý" },
                    { status: "IN_PROGRESS", doneLabel: "Đã thực hiện", activeLabel: "Đang thực hiện", todoLabel: "Thực hiện" },
                    { status: "COMPLETED", doneLabel: "Đã hoàn thành", activeLabel: "Đang hoàn thành", todoLabel: "Hoàn thành" },
                ];
        }
    };

    const steps = getSteps();
    const progressMap = new Map(
        job.jobProgresses?.map((p) => [p.status, p]) || []
    );

    const isJobTerminal = job.status === "COMPLETED" || job.status === "CANCELLED";
    const activeStepIndex = isJobTerminal
        ? -1
        : steps.findIndex((s) => !progressMap.has(s.status));

    const formatDateTime = (dateStr: string) => {
        const d = new Date(dateStr);
        const hours = String(d.getHours()).padStart(2, '0');
        const minutes = String(d.getMinutes()).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        return `${hours}:${minutes} ${day}/${month}`;
    };

    let positionText = "";
    if (job.occupiedPos) {
        try {
            const pos = JSON.parse(job.occupiedPos);
            positionText = `Bay ${pos.bay} • Row ${pos.row} • Tier ${pos.tier}`;
        } catch {
            positionText = job.occupiedPos;
        }
    }

    return (
        <View className="py-4">
            <View className="relative pl-8">
                {steps.map((step, idx) => {
                    const progress = progressMap.get(step.status);
                    const isCompleted = !!progress;
                    const isActive = idx === activeStepIndex;
                    const isLast = idx === steps.length - 1;

                    const nextStep = !isLast ? steps[idx + 1] : null;
                    const isLineCompleted = isCompleted && nextStep && progressMap.has(nextStep.status);

                    return (
                        <View key={step.status} className="relative pb-8">
                            {!isLast && (
                                <View
                                    className={`absolute -left-[20px] top-[24px] bottom-0 w-[2px] ${isLineCompleted
                                        ? "bg-blue-500"
                                        : "border-l-2 border-dashed border-gray-200"
                                        }`}
                                />
                            )}

                            <View className="absolute -left-[32px] top-[2px] flex items-center justify-center">
                                {isCompleted ? (
                                    <View className="flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-500 shadow-sm ring-4 ring-emerald-500/10">
                                        <Check size={14} color="white" strokeWidth={3.5} />
                                    </View>
                                ) : isActive ? (
                                    <View className="flex items-center justify-center w-6 h-6 rounded-lg bg-blue-600 shadow-md ring-4 ring-blue-500/20">
                                        <View className="w-1.5 h-1.5 rounded-full bg-white" />
                                    </View>
                                ) : (
                                    <View className="w-6 h-6 rounded-lg border-2 border-gray-200 bg-white flex items-center justify-center">
                                        <View className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                                    </View>
                                )}
                            </View>

                            <View className="space-y-1">
                                <View className="flex-row items-center justify-between gap-4">
                                    <Text
                                        className={`text-sm font-semibold ${isCompleted
                                            ? "text-gray-800"
                                            : isActive
                                                ? "text-blue-600"
                                                : "text-gray-400"
                                            }`}
                                    >
                                        {isCompleted ? step.doneLabel : isActive ? step.activeLabel : step.todoLabel}
                                    </Text>

                                    {isCompleted && progress?.completedAt && (
                                        <Text className="text-[10px] text-gray-400 font-medium font-mono shrink-0">
                                            {formatDateTime(progress.completedAt)}
                                        </Text>
                                    )}
                                </View>

                                {isActive && (
                                    <View className="flex-row items-center gap-1 mt-0.5">
                                        <View className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                                        <Text className="text-[10px] font-semibold text-blue-500 uppercase tracking-wider">
                                            Đang thực hiện
                                        </Text>
                                    </View>
                                )}

                                {isCompleted && step.status === "PENDING" && job.driver && (
                                    <View className="mt-2 flex-row items-center bg-blue-50 border border-blue-100 px-3 py-1.5 rounded-full self-start shadow-sm gap-1.5">
                                        <Truck size={12} color="#2563eb" />
                                        <Text className="text-[11px] font-semibold text-blue-600">
                                            Lái xe: {job.driver.fullName} • {job.vehicle?.licensePlate ?? "Chưa gán xe"}
                                        </Text>
                                    </View>
                                )}

                                {isCompleted && step.status === "GATE_CHECKED" && job.jobType === "GATEIN" && positionText && (
                                    <View className="mt-2 flex-row items-center bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-full self-start shadow-sm gap-1.5">
                                        <MapPin size={12} color="#10b981" />
                                        <Text className="text-[11px] font-semibold text-emerald-600">
                                            Vị trí bãi: {job.block?.blockName ?? "Chưa chỉ định Block"} • {positionText}
                                        </Text>
                                    </View>
                                )}
                            </View>
                        </View>
                    );
                })}

                {progressMap.has("CANCELLED") && (
                    <View className="relative flex-row items-start pt-2">
                        <View className="absolute -left-[32px] top-[10px] flex items-center justify-center">
                            <View className="flex items-center justify-center w-6 h-6 rounded-lg bg-red-500 shadow-sm ring-4 ring-red-500/10">
                                <Text className="text-white text-xs font-bold">X</Text>
                            </View>
                        </View>

                        <View className="flex-1 flex-row items-center justify-between gap-4">
                            <Text className="text-sm font-semibold text-red-600">
                                Lệnh đã bị huỷ (CANCELLED)
                            </Text>
                            {progressMap.get("CANCELLED")?.completedAt && (
                                <Text className="text-[10px] font-mono text-gray-400 shrink-0">
                                    {formatDateTime(progressMap.get("CANCELLED")!.completedAt!)}
                                </Text>
                            )}
                        </View>
                    </View>
                )}
            </View>
        </View>
    );
}
