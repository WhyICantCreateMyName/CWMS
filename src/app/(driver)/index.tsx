import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, ScrollView, TouchableOpacity, DeviceEventEmitter, ActivityIndicator, Linking } from 'react-native';
import { Text, Card, useTheme, IconButton } from 'react-native-paper';
import { Radar, Container, MapPin, CheckCircle2, LogOut, Navigation, ExternalLink, ShieldCheck, Truck, Clock } from 'lucide-react-native';
import { useAuthContext } from '@/context/AuthContext';
import { useRouter } from 'expo-router';
import * as jobService from '@/services/jobService';
import { startBackgroundService, stopBackgroundService } from '@/services/BackgroundService';
import * as Location from 'expo-location';

type AppState = 'IDLE' | 'PENDING' | 'ACTIVE';

const STATUS_LABELS: Record<string, { label: string; desc: string; color: string; bgColor: string }> = {
    IN_PROGRESS: {
        label: 'ĐANG VẬN CHUYỂN',
        desc: 'Di chuyển đến điểm đích. Nhân viên cổng/bãi sẽ xác nhận khi bạn tới nơi.',
        color: '#2563eb',
        bgColor: 'bg-blue-50',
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
};

const HomeScreen = () => {
    const theme = useTheme();
    const router = useRouter();
    const { user, Logout } = useAuthContext();
    const [appState, setAppState] = useState<AppState>('IDLE');
    const [loading, setLoading] = useState(true);
    const [activeJob, setActiveJob] = useState<jobService.JobOrder | null>(null);
    const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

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

    const fetchActiveJob = useCallback(async () => {
        if (!user?.userId) return;

        try {
            setLoading(true);
            const jobs = await jobService.getMyActiveJobs(user.userId);

            if (jobs.length > 0) {
                const job = jobs[0];
                setActiveJob(job);
                if (job.status === 'PENDING') {
                    setAppState('PENDING');
                } else if (['IN_PROGRESS', 'GATE_CHECKED', 'YARD_CHECKED'].includes(job.status)) {
                    setAppState('ACTIVE');
                } else {
                    setActiveJob(null);
                    setAppState('IDLE');
                }
            } else {
                setActiveJob(null);
                setAppState('IDLE');
            }
        } catch (err) {
            console.error('Failed to fetch jobs:', err);
        } finally {
            setLoading(false);
        }
    }, [user?.userId]);

    useEffect(() => {
        fetchActiveJob();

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
            setLoading(true);
            await jobService.acceptJob(activeJob.jobId);
            await fetchActiveJob();
        } catch (err) {
            console.error('Accept job failed:', err);
        } finally {
            setLoading(false);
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
                onPress={fetchActiveJob}
            >
                <Text className="text-slate-500 font-bold text-lg italic">LÀM MỚI (REFRESH)</Text>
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
        const statusInfo = STATUS_LABELS[activeJob?.status ?? 'IN_PROGRESS'] ?? STATUS_LABELS.IN_PROGRESS;

        return (
            <View className="flex-1 p-4 bg-blue-900">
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

                        {/* Route Journey Card */}
                        <View className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                            <Text className="text-slate-400 font-bold uppercase text-[10px] tracking-[2px] mb-4">HÀNH TRÌNH VẬN CHUYỂN</Text>
                            <View className="space-y-3">
                                <View className="flex-row items-start">
                                    <View className="w-3 h-3 rounded-full bg-emerald-500 mt-1.5 mr-3" />
                                    <View className="flex-1">
                                        <Text className="text-slate-400 text-xs uppercase font-semibold">Điểm bốc hàng (Start)</Text>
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
                                        <Text className="text-slate-400 text-xs uppercase font-semibold">Điểm hạ hàng (Destination)</Text>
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
                                    <Text className="text-white font-bold text-sm uppercase tracking-wide">Dẫn đường (Bản đồ nội bộ)</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* Progress Steps */}
                        <View className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
                            <Text className="text-slate-400 font-bold uppercase text-[10px] tracking-[2px] mb-4">TIẾN TRÌNH XÁC THỰC</Text>
                            {renderProgressStep('Tài xế nhận lệnh', true)}
                            {renderProgressStep(
                                activeJob?.jobType === 'GATEOUT' ? 'Bãi xác nhận gắp' : 'Cổng xác nhận',
                                activeJob?.status === 'GATE_CHECKED' || activeJob?.status === 'YARD_CHECKED' || activeJob?.status === 'COMPLETED'
                            )}
                            {renderProgressStep(
                                activeJob?.jobType === 'GATEOUT' ? 'Cổng xác nhận ra' : 'Bãi xác nhận xếp',
                                activeJob?.status === 'COMPLETED'
                            )}
                        </View>

                        {activeJob?.jobType === 'GATEOUT' && activeJob.status === 'YARD_CHECKED' && (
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
        </View>
    );
};

export default HomeScreen;
