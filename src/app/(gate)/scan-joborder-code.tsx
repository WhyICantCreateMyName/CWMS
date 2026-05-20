import React, { useState, useRef } from 'react';
import { View, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { Text, TextInput, Button, Card } from 'react-native-paper';
import { GateApi } from '@/services';
import { useRouter } from 'expo-router';
import { Key, ScanQrCode, X, Camera as CameraIcon } from 'lucide-react-native';
import UnifiedCameraScanner from '@/components/UnifiedCameraScanner';
import { useCameraPermissions } from 'expo-camera';

const CWMS_CODE_REGEX = /CWMS-[A-Z0-9]{8}/;

const VerifyCodeScreen = () => {
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [showScanner, setShowScanner] = useState(false);
    const [scanned, setScanned] = useState(false);
    const [permission, requestPermission] = useCameraPermissions();
    const router = useRouter();

    const handleVerify = async (overrideCode?: string) => {
        const finalCode = (overrideCode ?? code).trim().toUpperCase();
        if (!finalCode) {
            Alert.alert("Lỗi", "Vui lòng nhập hoặc quét mã xác nhận.");
            return;
        }

        try {
            setLoading(true);
            const res = await GateApi.verifyCode(finalCode);
            if (res.status === 200) {
                router.push({
                    pathname: '/verify',
                    params: { isoCode: res.data.isoCode }
                });
            }
        } catch (err: any) {
            const msg = err.response?.data?.message || "Mã xác nhận không hợp lệ hoặc lệnh đã hết hạn.";
            Alert.alert("Lỗi", msg);
        } finally {
            setLoading(false);
        }
    };

    const handleBarcodeScanned = ({ data }: { data: string }) => {
        if (scanned) return;
        const match = data.toUpperCase().match(CWMS_CODE_REGEX);
        if (match) {
            setScanned(true);
            setShowScanner(false);
            setCode(match[0]);
            handleVerify(match[0]);
        } else {
            Alert.alert("Không nhận ra", "QR này không chứa mã CWMS hợp lệ. Vui lòng thử lại.", [
                { text: "OK", onPress: () => setScanned(false) }
            ]);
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
                    handleVerify(scannedCode);
                }}
                onClose={() => setShowScanner(false)}
                instructionText="Hướng camera vào mã QR trong Email để quét tự động"
            />
        );
    }

    return (
        <View className="flex-1 bg-gray-50 p-6 justify-center">
            <View className="items-center mb-10">
                <View className="bg-orange-100 p-6 rounded-full mb-4">
                    <Key size={48} color="#f97316" />
                </View>
                <Text variant="headlineSmall" className="font-bold text-gray-900">Xác thực Xe ngoài</Text>
                <Text className="text-gray-500 text-center mt-2 px-6">
                    Quét mã QR từ Email hoặc nhập mã thủ công (CWMS-XXXXXXXX).
                </Text>
            </View>

            {/* QR Scan button */}
            <TouchableOpacity
                onPress={openScanner}
                className="bg-orange-500 rounded-2xl flex-row items-center justify-center mb-4 py-5 gap-3"
                activeOpacity={0.85}
            >
                <ScanQrCode size={28} color="white" />
                <Text className="text-white font-bold text-lg">QUÉT MÃ QR</Text>
            </TouchableOpacity>

            <View className="flex-row items-center my-4 gap-3">
                <View className="flex-1 h-px bg-gray-200" />
                <Text className="text-gray-400 text-xs font-medium">HOẶC NHẬP TAY</Text>
                <View className="flex-1 h-px bg-gray-200" />
            </View>

            <Card className="bg-white rounded-3xl p-4 shadow-sm border border-gray-100">
                <Card.Content>
                    <TextInput
                        label="Mã xác nhận"
                        value={code}
                        onChangeText={setCode}
                        mode="outlined"
                        autoCapitalize="characters"
                        placeholder="VD: CWMS-A1B2C3D4"
                        className="bg-white mb-4 h-16 text-xl"
                        outlineColor="#e2e8f0"
                        activeOutlineColor="#f97316"
                    />

                    <Button
                        mode="outlined"
                        onPress={() => handleVerify()}
                        loading={loading}
                        disabled={loading || !code.trim()}
                        className="rounded-2xl border-orange-400 py-2"
                        contentStyle={{ height: 56 }}
                        labelStyle={{ fontSize: 16, fontWeight: 'bold', color: '#f97316' }}
                    >
                        KIỂM TRA MÃ
                    </Button>
                </Card.Content>
            </Card>

            <Button
                mode="text"
                onPress={() => router.back()}
                className="mt-6"
                labelStyle={{ color: '#64748b' }}
            >
                Quay lại
            </Button>
        </View>
    );
};

const styles = StyleSheet.create({
    scanContainer: { flex: 1, backgroundColor: 'black' },
    overlay: { flex: 1, justifyContent: 'space-between', padding: 20 },
    topBar: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 40 },
    scanArea: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    focusFrame: {
        width: 260,
        height: 260,
        borderWidth: 3,
        borderColor: '#f97316',
        borderRadius: 16,
        backgroundColor: 'transparent',
    },
    bottomBar: { alignItems: 'center', marginBottom: 40 },
});

export default VerifyCodeScreen;
