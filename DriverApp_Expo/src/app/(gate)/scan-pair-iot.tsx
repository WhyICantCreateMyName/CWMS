import React, { useState } from 'react';
import { View, StyleSheet, Alert, Text } from 'react-native';
import { Button, Card, Title } from 'react-native-paper';
import { CheckCircle2, Thermometer, Container as ContainerIcon } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { pairIotDevice } from '@/services/gateApi';
import UnifiedCameraScanner from '@/components/UnifiedCameraScanner';

const PairIotPage = () => {
    const router = useRouter();

    // Workflow Steps: 'SCAN_CONTAINER' -> 'SCAN_IOT' -> 'CONFIRM'
    const [step, setStep] = useState<'SCAN_CONTAINER' | 'SCAN_IOT' | 'CONFIRM'>('SCAN_CONTAINER');
    const [containerId, setContainerId] = useState<string | null>(null);
    const [macAddress, setMacAddress] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);

    const handlePair = async () => {
        if (!containerId || !macAddress) return;
        setIsProcessing(true);

        try {
            await pairIotDevice(macAddress, containerId);
            Alert.alert('Thành công', `Đã gắn cảm biến ${macAddress} vào container ${containerId}`, [
                { text: 'OK', onPress: () => router.replace('/(gate)') }
            ]);
        } catch (error: any) {
            console.error('Pairing Error:', error);
            Alert.alert('Lỗi ghép nối', error.response?.data?.message || 'Không thể ghép nối thiết bị. Vui lòng kiểm tra lại.');
        } finally {
            setIsProcessing(false);
        }
    };

    if (step === 'SCAN_CONTAINER') {
        return (
            <UnifiedCameraScanner
                mode="OCR_CONTAINER"
                onSuccess={(isoCode) => {
                    setContainerId(isoCode);
                    setStep('SCAN_IOT');
                }}
                onClose={() => router.back()}
                instructionText="BƯỚC 1: Căn chỉnh mã hiệu Container (ví dụ: MSKU1289379) vào khung xanh và chụp"
            />
        );
    }

    if (step === 'SCAN_IOT') {
        return (
            <UnifiedCameraScanner
                mode="BARCODE_IOT"
                onSuccess={(scannedMac) => {
                    setMacAddress(scannedMac);
                    setStep('CONFIRM');
                }}
                onClose={() => setStep('SCAN_CONTAINER')}
                instructionText="BƯỚC 2: Đưa mã vạch/mã QR của cảm biến IoT vào khung tím để quét tự động"
            />
        );
    }

    // Step 3: CONFIRMATION VIEW
    return (
        <View className="flex-1 bg-gray-50 p-6 justify-center">
            <View className="items-center mb-8">
                <CheckCircle2 size={80} color="#10b981" />
                <Title className="text-2xl font-bold mt-4 text-gray-900">Xác nhận ghép nối</Title>
            </View>

            <Card className="mb-6 bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm">
                <Card.Content className="p-6">
                    <View className="flex-row items-center mb-4">
                        <View className="bg-blue-100 p-3 rounded-2xl mr-4">
                            <ContainerIcon size={24} color="#2563eb" />
                        </View>
                        <View>
                            <Text className="text-gray-400 text-xs font-bold uppercase tracking-wider">Container</Text>
                            <Text className="text-xl font-black text-gray-900">{containerId}</Text>
                        </View>
                    </View>

                    <View className="h-px bg-gray-100 my-2" />

                    <View className="flex-row items-center mt-4">
                        <View className="bg-purple-100 p-3 rounded-2xl mr-4">
                            <Thermometer size={24} color="#9333ea" />
                        </View>
                        <View>
                            <Text className="text-gray-400 text-xs font-bold uppercase tracking-wider">Cảm biến IoT (MAC)</Text>
                            <Text className="text-xl font-black text-gray-900">{macAddress}</Text>
                        </View>
                    </View>
                </Card.Content>
            </Card>

            <View className="gap-4">
                <Button
                    mode="contained"
                    onPress={handlePair}
                    loading={isProcessing}
                    disabled={isProcessing}
                    className="py-2.5 rounded-2xl bg-blue-600"
                    labelStyle={{ fontSize: 18, fontWeight: 'black', color: 'white' }}
                >
                    XÁC NHẬN GHÉP NỐI
                </Button>
                <Button
                    mode="outlined"
                    onPress={() => setStep('SCAN_CONTAINER')}
                    disabled={isProcessing}
                    className="rounded-2xl border-gray-300 py-1"
                    labelStyle={{ color: '#475569', fontWeight: 'bold' }}
                >
                    QUÉT LẠI
                </Button>
            </View>
        </View>
    );
};

export default PairIotPage;
