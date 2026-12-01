import React, { useState } from 'react';
import { View, Alert, TouchableOpacity, ScrollView } from 'react-native';
import { Text, TextInput, Button } from 'react-native-paper';
import { GateApi } from '@/services';
import { useRouter } from 'expo-router';
import { Key, ScanQrCode, Truck, ArrowLeft } from 'lucide-react-native';
import UnifiedCameraScanner from '@/components/UnifiedCameraScanner';
import { useCameraPermissions } from 'expo-camera';

const CWMS_CODE_REGEX = /CWMS-[A-Z0-9]{8}/;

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

const ThirdPartyGateScreen = () => {
    const [code, setCode] = useState('');
    const [licensePlate, setLicensePlate] = useState('');
    const [showPlateScanner, setShowPlateScanner] = useState(false);
    const [loading, setLoading] = useState(false);
    const [showScanner, setShowScanner] = useState(false);
    const [scanned, setScanned] = useState(false);
    const [permission, requestPermission] = useCameraPermissions();
    const router = useRouter();

    const handleVerify = async (overrideCode?: string) => {
        const finalCode = (overrideCode ?? code).trim().toUpperCase();
        if (!finalCode) {
            Alert.alert("Lỗi", "Vui lòng nhập hoặc quét mã xác thực.");
            return;
        }

        const inputtedPlate = licensePlate.replace(/[^A-Z0-9]/g, '').toUpperCase();
        if (!inputtedPlate) {
            Alert.alert("Lỗi", "Vui lòng nhập hoặc quét biển số xe.");
            return;
        }

        try {
            setLoading(true);
            const res = await GateApi.verifyCode(finalCode, inputtedPlate);
            if (res.status === 200) {
                Alert.alert("Thành công", "Xác thực vào cổng thành công.");
                router.replace('/(gate)');
            }
        } catch (err: any) {
            const msg = err.response?.data?.message || err.message || "Mã xác thực hoặc biển số không hợp lệ.";
            Alert.alert("Lỗi", msg);
        } finally {
            setLoading(false);
        }
    };

    const openScanner = async () => {
        if (!permission?.granted) {
            const result = await requestPermission();
            if (!result.granted) return;
        }
        setScanned(false);
        setShowScanner(true);
    };

    if (showScanner) {
        return (
            <UnifiedCameraScanner
                mode="QR_JOB_ORDER"
                onSuccess={(scannedCode) => {
                    setScanned(true);
                    setShowScanner(false);
                    setCode(scannedCode);
                }}
                onClose={() => setShowScanner(false)}
                instructionText="Đưa mã QR trên giấy tờ xe hoặc email vào khung để quét tự động"
            />
        );
    }

    if (showPlateScanner) {
        return (
            <UnifiedCameraScanner
                mode="OCR_PLATE"
                onSuccess={(scannedPlate) => {
                    setLicensePlate(scannedPlate);
                    setShowPlateScanner(false);
                }}
                onClose={() => setShowPlateScanner(false)}
                instructionText="Căn chỉnh biển số xe của đầu kéo vào khung để tự động nhận dạng"
            />
        );
    }

    return (
        <View className="flex-1 bg-slate-50">
            {/* Header thanh lịch gọn gàng */}
            <View className="flex-row items-center p-6 bg-blue-600 rounded-b-[32px] shadow-md pt-12">
                <TouchableOpacity onPress={() => router.back()} className="mr-4 p-1.5 bg-blue-500/50 rounded-xl">
                    <ArrowLeft size={22} color="white" />
                </TouchableOpacity>
                <Text className="text-white font-bold text-xl flex-1">Quét mã vào cổng</Text>
            </View>

            <ScrollView className="flex-1 px-5 pt-8" contentContainerStyle={{ paddingBottom: 40 }}>
                {/* Khu vực mô tả */}
                <View className="items-center mb-8">
                    <View className="bg-blue-50 p-5 rounded-full mb-3">
                        <Key size={38} color="#2563eb" />
                    </View>
                    <Text className="text-slate-500 text-center text-sm px-6 leading-6">
                        Xác thực nhanh bằng cách quét mã QR hoặc nhập thông tin và nhận diện biển số xe
                    </Text>
                </View>

                {/* Form điền thông tin tối giản */}
                <View className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm gap-4 mb-6">
                    {/* Hàng mã xác nhận */}
                    <View className="flex-row items-center gap-3">
                        <View className="flex-1">
                            <TextInput
                                label="Mã xác nhận"
                                value={code}
                                onChangeText={setCode}
                                mode="outlined"
                                outlineColor="#cbd5e1"
                                activeOutlineColor="#2563eb"
                                autoCapitalize="characters"
                                placeholder="Ví dụ: CWMS-A1B2C3D4"
                                className="bg-white"
                                style={{ height: 52 }}
                            />
                        </View>
                        <TouchableOpacity
                            onPress={openScanner}
                            className="p-3.5 bg-blue-50 border border-blue-100 rounded-xl items-center justify-center h-[52px] w-[52px]"
                            activeOpacity={0.7}
                        >
                            <ScanQrCode size={22} color="#2563eb" />
                        </TouchableOpacity>
                    </View>

                    {/* Hàng biển số xe */}
                    <View className="flex-row items-center gap-3">
                        <View className="flex-1">
                            <TextInput
                                label="Biển số xe"
                                value={formatLicensePlate(licensePlate)}
                                onChangeText={(val) => setLicensePlate(val.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                                mode="outlined"
                                outlineColor="#cbd5e1"
                                activeOutlineColor="#2563eb"
                                autoCapitalize="characters"
                                left={<TextInput.Icon icon={() => <Truck size={18} color="#64748b" />} />}
                                className="bg-white"
                                placeholder="Ví dụ: 51C-12345"
                                style={{ height: 52 }}
                            />
                        </View>
                        <TouchableOpacity
                            onPress={() => setShowPlateScanner(true)}
                            className="p-3.5 bg-blue-50 border border-blue-100 rounded-xl items-center justify-center h-[52px] w-[52px]"
                            activeOpacity={0.7}
                        >
                            <ScanQrCode size={22} color="#2563eb" />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Nút xác nhận */}
                <Button
                    mode="contained"
                    onPress={() => handleVerify()}
                    loading={loading}
                    disabled={loading || !code.trim() || !licensePlate.trim()}
                    className="rounded-2xl bg-blue-600 mb-2"
                    contentStyle={{ height: 54 }}
                    labelStyle={{ fontSize: 16, fontWeight: 'bold', color: 'white' }}
                >
                    XÁC NHẬN
                </Button>

                <Button
                    mode="text"
                    onPress={() => router.back()}
                    disabled={loading}
                    className="rounded-2xl"
                    labelStyle={{ fontSize: 15, fontWeight: 'bold', color: '#64748b' }}
                >
                    Hủy
                </Button>
            </ScrollView>
        </View>
    );
};

export default ThirdPartyGateScreen;
