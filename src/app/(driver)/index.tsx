import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, ScrollView, TouchableOpacity, DeviceEventEmitter, ActivityIndicator, Linking } from 'react-native';
import { Text, Card, useTheme, IconButton } from 'react-native-paper';
import { Radar, Container, MapPin, CheckCircle2, LogOut, Navigation, ExternalLink, ShieldCheck, Truck, Clock } from 'lucide-react-native';
import { useAuthContext } from '@/context/AuthContext';
import { useRouter } from 'expo-router';
import * as jobService from '@/services/jobService';
import { startBackgroundService, stopBackgroundService } from '@/services/BackgroundService';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import JobProgressTimeline from '@/components/JobProgressTimeline';
import { useActiveJob } from '@/hooks/useActiveJob';
import SignaturePad from '@/components/SignaturePad';

type AppState = 'IDLE' | 'PENDING' | 'ACTIVE';

const STATUS_LABELS: Record<string, { label: string; desc: string; color: string; bgColor: string }> = {
    IN_PROGRESS: {
        label: 'ĐANG VẬN CHUYỂN',
        desc: 'Di chuyển đến điểm đích. Nhân viên cổng/bãi sẽ xác nhận khi bạn tới nơi.',
        color: '#2563eb',
        bgColor: 'bg-blue-50',
    },
    PICKED_UP: {
        label: 'ĐÃ LẤY CONTAINER',
        desc: 'Đã lấy container thành công. Hãy di chuyển tới cổng kho để xác nhận vào bãi.',
        color: '#10b981',
        bgColor: 'bg-emerald-50',
    },
    GATE_CHECKED: {
        label: 'ĐÃ QUA CỔNG',
        desc: 'Cổng đã xác nhận. Đang chờ xác nhận xếp dỡ tại bãi.',
        color: '#16a34a',
        bgColor: 'bg-green-50',
    },
    YARD_CHECKED: {
        label: 'ĐÃ XÁC NHẬN TẠI BÃI',
        desc: 'Container đã được gắp lên xe. Hãy di chuyển ra cổng để hoàn tất.',
        color: '#f97316',
        bgColor: 'bg-orange-50',
    },
    COMPLETED: {
        label: 'ĐÃ HOÀN THÀNH',
        desc: 'Lệnh đã được xếp dỡ hoàn tất tại bãi. Vui lòng ký điện tử để hoàn thành.',
        color: '#10b981',
        bgColor: 'bg-emerald-50',
    },
};

const HomeScreen = () => {
    const theme = useTheme();
    const router = useRouter();
    const { user, Logout } = useAuthContext();
    const [appState, setAppState] = useState<AppState>('IDLE');
    const { activeJob, loading, mutate: fetchActiveJob, acceptJob, pickUpJob } = useActiveJob(user?.driverInfo?.driverId);
    const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const [signatureVisible, setSignatureVisible] = useState(false);
    const [completing, setCompleting] = useState(false);

    const handleCompleteWithSignature = async (base64Png: string) => {
        if (!activeJob?.jobId) return;
        setSignatureVisible(false);
        setCompleting(true);
        try {
            await jobService.completeJob(activeJob.jobId, base64Png);
            fetchActiveJob();
        } catch (err) {
            console.error('Failed to complete job:', err);
        } finally {
            setCompleting(false);
        }
    };

    const isContainerPickedUp = activeJob ? (activeJob.status !== 'PENDING' && activeJob.status !== 'IN_PROGRESS') : false;

    // Sync appState dynamically based on activeJob status
    useEffect(() => {
        if (activeJob) {
            if (activeJob.status === 'PENDING') {
                setAppState('PENDING');
            } else if (['IN_PROGRESS', 'PICKED_UP', 'GATE_CHECKED', 'YARD_CHECKED', 'COMPLETED'].includes(activeJob.status)) {
                setAppState('ACTIVE');
            } else {
                setAppState('IDLE');
            }
        } else {
            setAppState('IDLE');
        }
    }, [activeJob]);

    const handlePickUpContainer = async () => {
        if (!activeJob?.jobId) return;
        try {
            await pickUpJob(activeJob.jobId);
        } catch (err) {
            console.error('Failed to pickup container:', err);
        }
    };

    console.log("activeJob", activeJob);

    useEffect(() => {
        Location.requestForegroundPermissionsAsync();
    }, []);

    useEffect(() => {
        if (appState === 'ACTIVE' && user?.userId && activeJob?.jobId) {
            startBackgroundService(user.userId, activeJob.jobId);
        } else {
            stopBackgroundService();
        }
    }, [appState, user?.userId, activeJob?.jobId]);

    useEffect(() => {
        const sub1 = DeviceEventEmitter.addListener('NEW_JOB_RECEIVED', () => {
            fetchActiveJob();
        });

        // Khi Gatekeeper/RTG/Dispatcher thay đổi status → SignalR push instant
        const sub2 = DeviceEventEmitter.addListener('JOB_STATUS_CHANGED', () => {
            fetchActiveJob();
        });

        return () => {
            sub1.remove();
            sub2.remove();
        };
    }, [fetchActiveJob]);

    // Polling fallback: 30s (SignalR đã xử lý real-time, polling chỉ là dự phòng)
    useEffect(() => {
        if (appState === 'ACTIVE') {
            pollingRef.current = setInterval(() => {
                fetchActiveJob();
            }, 30000);
        }

        return () => {
            if (pollingRef.current) {
                clearInterval(pollingRef.current);
                pollingRef.current = null;
            }
        };
    }, [appState, fetchActiveJob]);

    const handleAccept = async () => {
        if (!activeJob) return;
        try {
            await acceptJob(activeJob.jobId);
        } catch (err) {
            console.error('Accept job failed:', err);
        }
    };

    const renderHeader = () => (
        <View className="flex-row justify-between items-center p-6 bg-blue-600 rounded-b-[40px] shadow-lg">
            <View>
                <Text variant="bodyLarge" className="text-blue-100 mb-1">Chào tài xế,</Text>
                <Text variant="headlineSmall" className="text-white font-bold">{user?.fullName}</Text>
            </View>
            <IconButton
                icon={() => <LogOut size={24} color="white" />}
                onPress={Logout}
                className="bg-blue-500/50"
            />
        </View>
    );

    const renderIdleState = () => (
        <View className="flex-1 items-center justify-center p-6 bg-slate-50">
            <View className="w-56 h-56 bg-yellow-400 rounded-full items-center justify-center shadow-2xl shadow-yellow-500/50">
                <Radar size={80} color="#1e293b" />
                <Text className="text-slate-900 font-black mt-2 text-xl">ĐANG CHỜ</Text>
            </View>
            <Text variant="titleLarge" className="mt-10 text-slate-500 text-center font-medium px-10">
                Hệ thống đang quét tìm lệnh giao việc mới cho bạn...
            </Text>
            <TouchableOpacity
                className="mt-12 bg-white border-2 border-slate-300 px-10 py-5 rounded-3xl"
                onPress={() => fetchActiveJob()}
            >
                <Text className="text-slate-500 font-bold text-lg italic">LÀM MỚI</Text>
            </TouchableOpacity>
        </View>
    );

    const renderPendingState = () => (
        <View className="flex-1 p-6 bg-slate-100">
            <Text variant="headlineSmall" className="font-black text-slate-800 mb-6">🔔 LỆNH MỚI XUẤT HIỆN!</Text>
            <Card className="bg-white rounded-[32px] overflow-hidden border-4 border-yellow-400">
                <Card.Content className="p-6">
                    <View className="flex-row items-center mb-4">
                        <Container size={32} color="#2563eb" />
                        <Text variant="titleLarge" className="font-black text-blue-600 ml-3">{activeJob?.isoCode}</Text>
                    </View>
                    <View className="space-y-4">
                        <View>
                            <Text className="text-slate-400 uppercase text-xs font-bold font-mono tracking-widest mb-2">Hành trình vận chuyển</Text>
                            <View className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                <View className="flex-row items-center mb-2">
                                    <View className="w-2.5 h-2.5 rounded-full bg-emerald-500 mr-2" />
                                    <Text className="text-slate-700 font-bold text-sm">Từ: {activeJob?.startName || "—"}</Text>
                                </View>
                                <View className="w-0.5 h-4 bg-slate-200 ml-1 mb-2 border-l border-dashed" />
                                <View className="flex-row items-center">
                                    <View className="w-2.5 h-2.5 rounded-full bg-rose-500 mr-2" />
                                    <Text className="text-slate-700 font-bold text-sm">Đến: {activeJob?.endName || "—"}</Text>
                                </View>
                            </View>
                        </View>
                        <View className="flex-row justify-between pt-2">
                            <View>
                                <Text className="text-slate-400 uppercase text-xs font-bold font-mono tracking-widest">Loại lệnh</Text>
                                <Text variant="titleMedium" className="text-slate-800 font-bold">{activeJob?.jobType}</Text>
                            </View>
                            <View>
                                <Text className="text-slate-400 uppercase text-xs font-bold font-mono tracking-widest text-right">Trạng thái</Text>
                                <Text variant="titleMedium" className="text-blue-600 font-bold text-right">{activeJob?.status}</Text>
                            </View>
                        </View>
                    </View>
                </Card.Content>
                <TouchableOpacity
                    className="bg-green-600 p-8 items-center"
                    onPress={handleAccept}
                    disabled={loading}
                >
                    {loading ? <ActivityIndicator color="white" /> : <Text className="text-white font-black text-2xl tracking-widest uppercase">CHẤP NHẬN LỆNH</Text>}
                </TouchableOpacity>
            </Card>
        </View>
    );

    const renderActiveState = () => {
        let statusInfo = STATUS_LABELS[activeJob?.status ?? 'IN_PROGRESS'] ?? STATUS_LABELS.IN_PROGRESS;
        if (activeJob?.jobType === 'GATEOUT' && activeJob?.status === 'PICKED_UP') {
            statusInfo = {
                label: 'ĐÃ XÁC NHẬN TẠI BÃI',
                desc: 'Container đã được gắp lên xe. Hãy di chuyển ra cổng để hoàn tất.',
                color: '#f97316',
                bgColor: 'bg-orange-50',
            };
        } else if (activeJob?.jobType === 'GATEOUT' && activeJob?.status === 'GATE_CHECKED') {
            statusInfo = {
                label: 'ĐANG VẬN CHUYỂN TỚI ĐÍCH',
                desc: 'Đã checkout qua cổng bãi. Vui lòng di chuyển đến điểm đích và ký xác nhận giao hàng.',
                color: '#2563eb',
                bgColor: 'bg-blue-50',
            };
        }

        const isReadyToComplete = activeJob && (
            (activeJob.status === 'COMPLETED' && !activeJob.ePodUrl) ||
            (activeJob.status === 'GATE_CHECKED')
        );

        return (
            <View className="flex-1 p-4 bg-blue-900 pt-16">
                <View className="flex-1 bg-white rounded-[40px] p-6 shadow-2xl">
                    <View className="flex-row justify-between items-start mb-6">
                        <View>
                            <Text className="text-blue-600 font-black text-3xl mb-1">{activeJob?.isoCode}</Text>
                            <Text className="bg-blue-100 text-blue-600 self-start px-3 py-1 rounded-full font-bold uppercase text-xs">
                                {activeJob?.jobType}
                            </Text>
                        </View>
                        <View className="bg-yellow-400 p-4 rounded-3xl shadow-md">
                            <Navigation size={32} color="#1e293b" />
                        </View>
                    </View>

                    <ScrollView className="flex-1 space-y-6">
                        {/* Current Status Badge */}
                        <View className={`${statusInfo.bgColor} p-6 rounded-3xl border border-slate-100`}>
                            <View className="flex-row items-center mb-3">
                                <ShieldCheck size={24} color={statusInfo.color} />
                                <Text className="ml-3 font-black text-xl" style={{ color: statusInfo.color }}>
                                    {statusInfo.label}
                                </Text>
                            </View>
                            <Text className="text-slate-600 text-base leading-6">
                                {statusInfo.desc}
                            </Text>
                        </View>

                        {/* Hiển thị vị trí bãi được chỉ định (sau khi Gate-In) */}
                        {activeJob?.occupiedPos && (() => {
                            try {
                                const pos = JSON.parse(activeJob.occupiedPos);
                                const bay = pos.bay ?? pos.Bay;
                                const row = pos.row ?? pos.Row;
                                const tier = pos.tier ?? pos.Tier;
                                if (bay === undefined) return null;
                                return (
                                    <View className="bg-blue-50 border-2 border-blue-400 p-6 rounded-3xl space-y-2 shadow-lg shadow-blue-600/10">
                                        <Text className="text-blue-500 font-bold uppercase text-[10px] tracking-[2px]">VỊ TRÍ HẠ BÃI CHỈ ĐỊNH</Text>
                                        <View className="flex-row items-center space-x-3">
                                            <View className="bg-blue-600 p-3 rounded-2xl">
                                                <Container size={26} color="white" />
                                            </View>
                                            <View className="flex-1 ml-3">
                                                <Text className="text-slate-800 font-black text-2xl">
                                                    {activeJob.block?.blockName ? `${activeJob.block.blockName} - ` : ""}B{bay < 10 ? `0${bay}` : bay}-R{row}-T{tier}
                                                </Text>
                                                <Text className="text-slate-500 text-xs mt-0.5">
                                                    Vui lòng di chuyển tới vị trí trên để tiến hành hạ hàng.
                                                </Text>
                                            </View>
                                        </View>
                                    </View>
                                );
                            } catch (e) {
                                return null;
                            }
                        })()}

                        {activeJob?.jobType === 'GATEIN' && activeJob?.status === 'IN_PROGRESS' && (
                            <View className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
                                <Text className="text-slate-400 font-bold uppercase text-[10px] tracking-[2px] mb-3">BƯỚC 1: LẤY CONTAINER</Text>
                                {!isContainerPickedUp ? (
                                    <TouchableOpacity
                                        className="bg-emerald-600 rounded-2xl py-4 flex-row items-center justify-center space-x-2 shadow-lg shadow-emerald-600/35"
                                        onPress={handlePickUpContainer}
                                    >
                                        <Container size={22} color="white" />
                                        <Text className="text-white font-black text-base uppercase tracking-wider ml-2">Xác nhận đã lấy Container</Text>
                                    </TouchableOpacity>
                                ) : (
                                    <View className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl flex-row items-center">
                                        <CheckCircle2 size={24} color="#10b981" />
                                        <Text className="text-emerald-800 font-bold text-sm ml-3 flex-1">
                                            Đã xác nhận lấy container thành công! Hãy di chuyển tới cổng kho.
                                        </Text>
                                    </View>
                                )}
                            </View>
                        )}

                        {/* Route Journey Card */}
                        <View className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                            <Text className="text-slate-400 font-bold uppercase text-[10px] tracking-[2px] mb-4">HÀNH TRÌNH VẬN CHUYỂN</Text>
                            <View className="space-y-3">
                                <View className="flex-row items-start">
                                    <View className="w-3 h-3 rounded-full bg-emerald-500 mt-1.5 mr-3" />
                                    <View className="flex-1">
                                        <Text className="text-slate-400 text-xs uppercase font-semibold">Điểm bốc hàng</Text>
                                        <Text className="text-slate-800 font-black text-base mt-0.5">{activeJob?.startName || "—"}</Text>
                                        {activeJob?.startLat && activeJob?.startLng && (
                                            <Text className="text-slate-400 text-xs mt-0.5">GPS: {activeJob.startLat.toFixed(5)}, {activeJob.startLng.toFixed(5)}</Text>
                                        )}
                                    </View>
                                </View>
                                <View className="w-0.5 h-6 bg-slate-200 ml-1.5 border-l border-dashed my-1" />
                                <View className="flex-row items-start">
                                    <View className="w-3 h-3 rounded-full bg-rose-500 mt-1.5 mr-3" />
                                    <View className="flex-1">
                                        <Text className="text-slate-400 text-xs uppercase font-semibold">Điểm hạ hàng</Text>
                                        <Text className="text-slate-800 font-black text-base mt-0.5">{activeJob?.endName || "—"}</Text>
                                        {activeJob?.endLat && activeJob?.endLng && (
                                            <Text className="text-slate-400 text-xs mt-0.5">GPS: {activeJob.endLat.toFixed(5)}, {activeJob.endLng.toFixed(5)}</Text>
                                        )}
                                    </View>
                                </View>
                            </View>

                            {activeJob?.startLat && activeJob?.startLng && activeJob?.endLat && activeJob?.endLng && (
                                <TouchableOpacity
                                    className="bg-blue-600 rounded-2xl py-3.5 flex-row items-center justify-center space-x-2 mt-4 shadow-lg shadow-blue-600/35"
                                    onPress={() => {
                                        router.push({
                                            pathname: "/(driver)/map",
                                            params: {
                                                startLat: activeJob.startLat,
                                                startLng: activeJob.startLng,
                                                startName: activeJob.startName || "Điểm xuất phát",
                                                endLat: activeJob.endLat,
                                                endLng: activeJob.endLng,
                                                endName: activeJob.endName || "Điểm đến",
                                                isoCode: activeJob.isoCode || "CONTAINER",
                                                routeGeometry: activeJob.routeGeometry || ""
                                            }
                                        });
                                    }}
                                >
                                    <Text className="text-white font-bold text-sm uppercase tracking-wide">Dẫn đường</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* Progress Steps */}
                        <View className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
                            <Text className="text-slate-400 font-bold uppercase text-[10px] tracking-[2px] mb-4">TIẾN TRÌNH XÁC THỰC</Text>
                            {activeJob && (
                                <JobProgressTimeline job={activeJob} />
                            )}
                        </View>

                        {/* Sign and Complete Section */}
                        {isReadyToComplete && (
                            <View className="bg-emerald-50 p-6 rounded-3xl border-2 border-emerald-400 space-y-3 shadow-lg shadow-emerald-600/10">
                                <Text className="text-emerald-600 font-bold uppercase text-[10px] tracking-[2px]">HOÀN THÀNH VẬN CHUYỂN</Text>
                                <Text className="text-slate-700 text-sm mb-2">
                                    Vui lòng thực hiện ký chữ ký điện tử xác nhận đã hoàn thành công việc.
                                </Text>
                                <TouchableOpacity
                                    className="bg-emerald-600 rounded-2xl py-4 flex-row items-center justify-center space-x-2 shadow-lg shadow-emerald-600/35"
                                    onPress={() => setSignatureVisible(true)}
                                    disabled={completing}
                                >
                                    {completing ? (
                                        <ActivityIndicator color="white" />
                                    ) : (
                                        <>
                                            <CheckCircle2 size={22} color="white" />
                                            <Text className="text-white font-black text-base uppercase tracking-wider ml-2">Ký xác nhận hoàn thành</Text>
                                        </>
                                    )}
                                </TouchableOpacity>
                            </View>
                        )}

                        {activeJob?.jobType === 'GATEOUT' && activeJob.status === 'PICKED_UP' && (
                            <View className="bg-orange-50 p-6 rounded-3xl border border-orange-100 flex-row items-center justify-between">
                                <View className="flex-1">
                                    <Text className="text-orange-600 font-bold uppercase text-[10px] tracking-[1px] mb-1">DẪN ĐƯỜNG</Text>
                                    <Text className="text-slate-800 font-bold">Mở Google Maps để tìm đường đến cổng.</Text>
                                </View>
                                <TouchableOpacity
                                    className="bg-orange-500 p-4 rounded-2xl"
                                    onPress={() => Linking.openURL('https://www.google.com/maps/search/?api=1&query=gate')}
                                >
                                    <ExternalLink size={24} color="white" />
                                </TouchableOpacity>
                            </View>
                        )}

                        {/* Instruction for driver */}
                        <View className="bg-amber-50 p-5 rounded-3xl border border-amber-100 flex-row items-start">
                            <Clock size={20} color="#d97706" className="mt-0.5" />
                            <Text className="text-amber-800 font-medium leading-6 ml-3 flex-1">
                                Trạng thái lệnh sẽ tự động cập nhật khi nhân viên cổng hoặc bãi xác nhận.
                                Bạn không cần thao tác gì thêm.
                            </Text>
                        </View>
                    </ScrollView>
                    <IconButton
                        icon={() => <LogOut size={24} color="white" />}
                        onPress={Logout}
                        className="bg-blue-500/50"
                    />
                </View>
            </View>
        );
    };

    const renderProgressStep = (label: string, completed: boolean) => (
        <View className="flex-row items-center mb-3">
            <View className={`w-8 h-8 rounded-full items-center justify-center ${completed ? 'bg-green-500' : 'bg-slate-200'}`}>
                {completed ? <CheckCircle2 size={18} color="white" /> : <View className="w-3 h-3 rounded-full bg-slate-400" />}
            </View>
            <Text className={`ml-3 font-bold ${completed ? 'text-green-700' : 'text-slate-400'}`}>{label}</Text>
        </View>
    );

    return (
        <View className="flex-1 bg-slate-50">
            {appState !== 'ACTIVE' && renderHeader()}
            {appState === 'IDLE' && renderIdleState()}
            {appState === 'PENDING' && renderPendingState()}
            {appState === 'ACTIVE' && renderActiveState()}
            
            <SignaturePad
                visible={signatureVisible}
                onClose={() => setSignatureVisible(false)}
                onSave={handleCompleteWithSignature}
            />
        </View>
    );
};

export default HomeScreen;
