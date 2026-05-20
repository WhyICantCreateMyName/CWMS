import React, { useEffect, useState } from 'react';
import { View, ScrollView, ActivityIndicator, Alert, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Card, Button, TextInput, Divider, useTheme } from 'react-native-paper';
import { CheckCircle2, AlertCircle, Container, Truck, Hash, Weight, ScanQrCode } from 'lucide-react-native';
import { GateApi } from '@/services';
import { useRouter, useLocalSearchParams } from 'expo-router';
import UnifiedCameraScanner from '@/components/UnifiedCameraScanner';

const formatLicensePlate = (text: string) => {
    const clean = (text || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const match = clean.match(/^([0-9]{2})([A-Z1]{1,3})([0-9]{3,5})$/);
    if (match) {
        const prov = match[1];
        const series = match[2];
        const num = match[3];
        if (num.length === 5) {
            return `${prov}${series}-${num.substring(0, 3)}.${num.substring(3)}`;
        }
        return `${prov}${series}-${num}`;
    }
    return clean;
};

const GateVerifyScreen = () => {
    const router = useRouter();
    const { isoCode } = useLocalSearchParams<{ isoCode: string }>();
    const theme = useTheme();

    const [loading, setLoading] = useState(true);
    const [jobDetails, setJobDetails] = useState<any>(null);
    const [sealNo, setSealNo] = useState('');
    const [licensePlate, setLicensePlate] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showSealScanner, setShowSealScanner] = useState(false);
    const [showPlateScanner, setShowPlateScanner] = useState(false);

    useEffect(() => {
        const fetchDetails = async () => {
            try {
                setLoading(true);
                const res = await GateApi.verifyContainer(isoCode);
                if (res.status === 200) {
                    console.log('[Gate] Fetched job details:', res.data);
                    setJobDetails(res.data);
                    setSealNo(res.data.sealNo || '');
                    setLicensePlate((res.data.truckPlate || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
                }
            } catch (err) {
                Alert.alert("Lỗi", "Không tìm thấy lệnh vận chuyển cho mã Container này.");
                router.back();
            } finally {
                setLoading(false);
            }
        };

        fetchDetails();
    }, [isoCode]);

    const handleConfirm = async () => {
        if (!jobDetails) return;

        try {
            setIsSubmitting(true);

            // Logic mới cho GATEOUT: 2 giai đoạn
            const isGateOutEntry = jobDetails.jobType === 'GATEOUT' && jobDetails.status === 'PENDING';
            const isGateOutExit = jobDetails.jobType === 'GATEOUT' && jobDetails.status === 'YARD_CHECKED';
            const isGateIn = jobDetails.jobType === 'GATEIN';

            if (isGateIn || isGateOutEntry) {
                const payload = {
                    sealNo: (sealNo || '').trim(),
                    licensePlate: (licensePlate || '').trim(),
                };
                console.log('[Gate] Calling check-in with payload:', payload);
                const res = await GateApi.gateCheckIn(jobDetails.jobId, payload);
                if (res.status >= 400) {
                    throw new Error(res.data?.message || "Không thể xác nhận vào cổng.");
                }
            } else if (isGateOutExit) {
                console.log('[Gate] Calling check-out for job:', jobDetails.jobId);
                const res = await GateApi.gateCheckOut(jobDetails.jobId);
                if (res.status >= 400) {
                    throw new Error(res.data?.message || "Không thể xác nhận ra cổng.");
                }
            } else {
                throw new Error("Trạng thái lệnh không hợp lệ để thực hiện thao tác tại cổng.");
            }

            Alert.alert("Thành công", "Đã xác thực container thành công.");
            router.replace('/(gate)');
        } catch (err: any) {
            console.error('[Gate] Confirm error:', err.message);
            if (err.response) {
                console.log('[Gate] Detailed Error Status:', err.response.status);
                console.log('[Gate] Detailed Error Data:', JSON.stringify(err.response.data));
                console.log('[Gate] Detailed Error Headers:', JSON.stringify(err.response.headers));
            }
            const msg = err.response?.data?.message || "Không thể cập nhật trạng thái Gate. Vui lòng thử lại.";
            Alert.alert("Lỗi", msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) {
        return (
            <View className="flex-1 justify-center items-center bg-gray-50">
                <ActivityIndicator size="large" color={theme.colors.primary} />
                <Text className="mt-4 text-gray-500">Đang truy xuất dữ liệu bãi...</Text>
            </View>
        );
    }

    return (
        <>
            {showSealScanner ? (
                <View style={StyleSheet.absoluteFillObject} className="z-50 bg-black">
                    <UnifiedCameraScanner
                        mode="QR_SEAL"
                        onSuccess={(scannedSealCode) => {
                            setSealNo(scannedSealCode);
                            setShowSealScanner(false);
                        }}
                        onClose={() => setShowSealScanner(false)}
                        instructionText="Đưa mã QR trên thân Kẹp chì (ví dụ: HC1234567) vào khung vàng để quét tự động"
                    />
                </View>
            ) : null}

            {showPlateScanner ? (
                <View style={StyleSheet.absoluteFillObject} className="z-50 bg-black">
                    <UnifiedCameraScanner
                        mode="OCR_PLATE"
                        onSuccess={(scannedPlate) => {
                            setLicensePlate(scannedPlate);
                            setShowPlateScanner(false);
                        }}
                        onClose={() => setShowPlateScanner(false)}
                        instructionText="Căn chỉnh biển số xe của đầu kéo vào khung xanh lá để nhận diện"
                    />
                </View>
            ) : null}

            <ScrollView className="flex-1 bg-gray-50 p-4">
                <Text variant="headlineSmall" className="font-bold mb-6 text-gray-800">Xác nhận thông tin</Text>

                <Card className="mb-6 bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm">
                    <View className={`h-2 ${jobDetails?.jobType === 'GATEIN' ? 'bg-green-500' : 'bg-orange-500'}`} />
                    <Card.Content className="p-6">
                        <View className="flex-row items-center mb-6">
                            <Container size={32} color={theme.colors.primary} />
                            <View className="ml-4">
                                <Text className="text-gray-400 text-xs font-bold uppercase tracking-widest">Mã hiệu Container</Text>
                                <Text className="text-2xl font-black text-gray-900">{isoCode}</Text>
                            </View>
                        </View>

                        <Divider className="mb-6" />

                        <View className="space-y-6">
                            <View className="flex-row items-center">
                                <Truck size={20} color="#64748b" />
                                <View className="ml-4">
                                    <Text className="text-gray-400 text-xs font-bold uppercase">Biển số xe</Text>
                                    <Text className="text-lg font-bold text-gray-800">{formatLicensePlate(jobDetails?.truckPlate) || "N/A"}</Text>
                                </View>
                            </View>

                            <View className="flex-row items-center">
                                <Hash size={20} color="#64748b" />
                                <View className="ml-4">
                                    <Text className="text-gray-400 text-xs font-bold uppercase">Loại lệnh</Text>
                                    <Text className={`text-lg font-bold ${jobDetails?.jobType === 'GATEIN' ? 'text-green-600' : 'text-orange-600'}`}>
                                        {jobDetails?.jobType === 'GATEIN' ? 'NHẬP BÃI' : 'XUẤT BÃI'}
                                    </Text>
                                </View>
                            </View>

                            <View className="flex-row items-center">
                                <Weight size={20} color="#64748b" />
                                <View className="ml-4">
                                    <Text className="text-gray-400 text-xs font-bold uppercase">Trọng lượng (VGM)</Text>
                                    <Text className="text-lg font-bold text-gray-800">
                                        {jobDetails?.cargoWeight ? `${jobDetails.cargoWeight} Tấn` : "0 Tấn"}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </Card.Content>
                </Card>

                <View className="space-y-4 mb-10">
                    {/* Số Seal Row */}
                    <View className="flex-row items-center space-x-2">
                        <View className="flex-1">
                            <TextInput
                                label="Số Seal (Kẹp chì)"
                                value={sealNo}
                                onChangeText={setSealNo}
                                mode="outlined"
                                disabled={jobDetails?.jobType === 'GATEOUT' && jobDetails?.status === 'PENDING'}
                                left={<TextInput.Icon icon={() => <Hash size={20} color="#64748b" />} />}
                                className="bg-white"
                            />
                        </View>
                        {!(jobDetails?.jobType === 'GATEOUT' && jobDetails?.status === 'PENDING') && (
                            <TouchableOpacity
                                onPress={() => setShowSealScanner(true)}
                                className="p-4 bg-blue-50 border border-blue-100 rounded-2xl items-center justify-center h-[56px] w-[56px] mt-1.5"
                                activeOpacity={0.75}
                            >
                                <ScanQrCode size={24} color={theme.colors.primary} />
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* Biển số xe Row */}
                    {!jobDetails?.truckPlate && (
                        <View className="flex-row items-center space-x-2">
                            <View className="flex-1">
                                <TextInput
                                    label="Biển số xe (Nhập mới)"
                                    value={formatLicensePlate(licensePlate)}
                                    onChangeText={(val) => setLicensePlate(val.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                                    mode="outlined"
                                    autoCapitalize="characters"
                                    left={<TextInput.Icon icon={() => <Truck size={20} color="#64748b" />} />}
                                    className="bg-white"
                                    placeholder="VD: 51C-12345"
                                />
                            </View>
                            <TouchableOpacity
                                onPress={() => setShowPlateScanner(true)}
                                className="p-4 bg-blue-50 border border-blue-100 rounded-2xl items-center justify-center h-[56px] w-[56px] mt-1.5"
                                activeOpacity={0.75}
                            >
                                <ScanQrCode size={24} color={theme.colors.primary} />
                            </TouchableOpacity>
                        </View>
                    )}

                    <Button
                        mode="contained"
                        onPress={handleConfirm}
                        loading={isSubmitting}
                        disabled={isSubmitting}
                        contentStyle={{ height: 60 }}
                        className={`rounded-2xl mt-6 ${jobDetails?.jobType === 'GATEOUT' && jobDetails?.status === 'YARD_CHECKED' ? 'bg-orange-600' : 'bg-green-600'}`}
                        labelStyle={{ fontSize: 18, fontWeight: 'bold' }}
                    >
                        {jobDetails?.jobType === 'GATEIN' ? 'XÁC NHẬN VÀO CỔNG' : (jobDetails?.status === 'PENDING' ? 'XÁC NHẬN VÀO CỔNG' : 'XÁC NHẬN RA CỔNG')}
                    </Button>

                    <Button
                        mode="outlined"
                        onPress={() => router.back()}
                        disabled={isSubmitting}
                        className="rounded-2xl border-gray-300"
                    >
                        HỦY BỎ
                    </Button>
                </View>
            </ScrollView>
        </>
    );
};

export default GateVerifyScreen;
