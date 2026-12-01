import React, { useEffect, useState } from 'react';
import { View, ScrollView, ActivityIndicator, Alert, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Text, TextInput, Button, useTheme } from 'react-native-paper';
import { CheckCircle2, Truck, Hash, Weight, ScanQrCode, ArrowLeft, Camera, Image as ImageIcon, Trash2, ShieldAlert } from 'lucide-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import UnifiedCameraScanner from '@/components/UnifiedCameraScanner';
import { useGateVerify } from '@/hooks/useGateVerify';
import * as ImagePicker from 'expo-image-picker';

const DAMAGE_TYPES = [
    { value: 'DENT', label: 'Móp méo' },
    { value: 'SCRATCH', label: 'Trầy xước' },
    { value: 'HOLE', label: 'Thủng vỏ' },
    { value: 'RUST', label: 'Rỉ sét' },
    { value: 'BROKEN_LOCK', label: 'Hỏng khóa/cửa' },
    { value: 'OTHER', label: 'Khác' },
];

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

    const { jobDetails, loading, error, checkIn, checkOut } = useGateVerify(isoCode);
    const [sealNo, setSealNo] = useState('');
    const [licensePlate, setLicensePlate] = useState('');
    const [showSealScanner, setShowSealScanner] = useState(false);
    const [showPlateScanner, setShowPlateScanner] = useState(false);

    // EIR State Array
    const [eirs, setEirs] = useState<any[]>([]);

    // Current EIR Item being edited
    const [currentDamageType, setCurrentDamageType] = useState('');
    const [currentDescription, setCurrentDescription] = useState('');
    const [currentImageUri, setCurrentImageUri] = useState('');

    const handleTakePhoto = async () => {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert("Quyền truy cập", "Vui lòng cấp quyền camera để chụp ảnh tình trạng vỏ container.");
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            quality: 0.7,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            setCurrentImageUri(result.assets[0].uri);
        }
    };

    const handleChoosePhoto = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert("Quyền truy cập", "Vui lòng cấp quyền bộ nhớ để chọn ảnh.");
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            quality: 0.7,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            setCurrentImageUri(result.assets[0].uri);
        }
    };

    const handleAddEir = () => {
        if (!currentDamageType) return;
        setEirs([
            ...eirs,
            {
                damageType: currentDamageType,
                description: currentDescription.trim(),
                imageUri: currentImageUri || undefined
            }
        ]);
        // Reset current item editing form
        setCurrentDamageType('');
        setCurrentDescription('');
        setCurrentImageUri('');
    };

    const handleRemoveEir = (index: number) => {
        setEirs(eirs.filter((_, idx) => idx !== index));
    };

    useEffect(() => {
        if (jobDetails) {
            setSealNo(jobDetails.sealNo || '');
            const plate = jobDetails.Vehicle?.LicensePlate || jobDetails.vehicle?.licensePlate || '';
            setLicensePlate(plate.toUpperCase().replace(/[^A-Z0-9]/g, ''));
        }
    }, [jobDetails]);

    useEffect(() => {
        if (error) {
            Alert.alert("Lỗi", "Không tìm thấy lệnh vận chuyển cho mã Container này.");
            router.back();
        }
    }, [error]);

    const handleConfirm = async () => {
        if (!jobDetails) return;

        try {
            const isGateIn = jobDetails.jobType === 'GATEIN';
            const isGateOutEntry = jobDetails.jobType === 'GATEOUT' && jobDetails.status === 'PENDING';
            const isGateOutExit = jobDetails.jobType === 'GATEOUT' && jobDetails.status === 'PICKED_UP';

            if (isGateIn || isGateOutEntry) {
                const payload = {
                    jobId: jobDetails.jobId,
                    sealNo: (sealNo || '').trim(),
                    licensePlate: (licensePlate || '').trim(),
                    eirs: eirs.length > 0 ? eirs : undefined,
                };
                console.log('[Gate] Calling check-in with payload:', payload);
                const res = await checkIn(payload);
                if (res.status >= 400) {
                    throw new Error(res.data?.message || "Không thể xác nhận vào cổng.");
                }
            } else if (isGateOutExit) {
                console.log('[Gate] Calling check-out for job:', jobDetails.jobId);
                const res = await checkOut({
                    jobId: jobDetails.jobId,
                    eirs: eirs.length > 0 ? eirs : undefined,
                });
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
            const msg = err.response?.data?.message || err.message || "Không thể cập nhật trạng thái cổng. Vui lòng thử lại.";
            Alert.alert("Lỗi", msg);
        }
    };

    if (loading && !jobDetails) {
        return (
            <View className="flex-1 justify-center items-center bg-slate-50">
                <ActivityIndicator size="large" color="#2563eb" />
                <Text className="mt-4 text-slate-500 font-medium">Đang tìm thông tin xe...</Text>
            </View>
        );
    }

    const isCheckInAction = jobDetails?.jobType === 'GATEIN' || jobDetails?.status === 'PENDING';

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
                        instructionText="Đưa mã QR trên Kẹp chì vào khung để tự động quét"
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
                        instructionText="Căn chỉnh biển số xe của đầu kéo vào khung để tự động quét"
                    />
                </View>
            ) : null}

            <View className="flex-1 bg-slate-50">
                {/* Header thanh lịch gọn gàng */}
                <View className="flex-row items-center p-6 bg-blue-600 rounded-b-[32px] shadow-md pt-12">
                    <TouchableOpacity onPress={() => router.back()} className="mr-4 p-1.5 bg-blue-500/50 rounded-xl">
                        <ArrowLeft size={22} color="white" />
                    </TouchableOpacity>
                    <Text className="text-white font-bold text-xl flex-1">Xác nhận thông tin</Text>
                </View>

                <ScrollView className="flex-1 px-5 pt-6" contentContainerStyle={{ paddingBottom: 40 }}>
                    {/* Thẻ thông tin rút gọn tối giản */}
                    <View className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm mb-6">
                        <View className="flex-row justify-between items-center mb-4">
                            <View>
                                <Text className="text-slate-400 text-xs font-semibold uppercase tracking-wide">Mã Container</Text>
                                <Text className="text-2xl font-black text-blue-600 mt-1">{isoCode}</Text>
                            </View>
                            <View className={`px-4 py-2 rounded-2xl ${jobDetails?.jobType === 'GATEIN' ? 'bg-emerald-50' : 'bg-orange-50'}`}>
                                <Text className={`font-bold text-xs uppercase ${jobDetails?.jobType === 'GATEIN' ? 'text-emerald-600' : 'text-orange-600'}`}>
                                    {jobDetails?.jobType === 'GATEIN' ? 'Nhập cổng' : 'Xuất cổng'}
                                </Text>
                            </View>
                        </View>

                        <View className="gap-3 pt-2 border-t border-slate-100">
                            <View className="flex-row justify-between items-center py-1">
                                <View className="flex-row items-center">
                                    <Truck size={18} color="#64748b" className="mr-2.5" />
                                    <Text className="text-slate-500 font-medium">Biển số xe</Text>
                                </View>
                                <Text className="text-slate-800 font-bold text-base">
                                    {formatLicensePlate(jobDetails?.truckPlate) || "Chưa xác định"}
                                </Text>
                            </View>

                            <View className="flex-row justify-between items-center py-1">
                                <View className="flex-row items-center">
                                    <Weight size={18} color="#64748b" className="mr-2.5" />
                                    <Text className="text-slate-500 font-medium">Khối lượng hàng hóa</Text>
                                </View>
                                <Text className="text-slate-800 font-bold text-base">
                                    {jobDetails?.cargoWeight ? `${jobDetails.cargoWeight} Tấn` : "Chưa có"}
                                </Text>
                            </View>
                        </View>
                    </View>

                    {/* Vùng nhập thông tin tối giản */}
                    <View className="gap-4">
                        {/* Nhập mã kẹp chì */}
                        <View className="flex-row items-center gap-3">
                            <View className="flex-1">
                                <TextInput
                                    label="Số kẹp chì"
                                    value={sealNo}
                                    onChangeText={setSealNo}
                                    mode="outlined"
                                    outlineColor="#cbd5e1"
                                    activeOutlineColor="#2563eb"
                                    disabled={jobDetails?.jobType === 'GATEOUT' && jobDetails?.status === 'PENDING'}
                                    left={<TextInput.Icon icon={() => <Hash size={18} color="#64748b" />} />}
                                    className="bg-white"
                                    style={{ height: 52 }}
                                />
                            </View>
                            {!(jobDetails?.jobType === 'GATEOUT' && jobDetails?.status === 'PENDING') && (
                                <TouchableOpacity
                                    onPress={() => setShowSealScanner(true)}
                                    className="p-3.5 bg-blue-50 border border-blue-100 rounded-xl items-center justify-center h-[52px] w-[52px]"
                                    activeOpacity={0.7}
                                >
                                    <ScanQrCode size={22} color="#2563eb" />
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* Nhập biển số xe nếu chưa có */}
                        {!jobDetails?.truckPlate && (
                            <View className="flex-row items-center gap-3">
                                <View className="flex-1">
                                    <TextInput
                                        label="Biển số xe (Nhập mới)"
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
                        )}

                        {/* Ghi nhận tình trạng vỏ (EIR) */}
                        <View className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm mt-2">
                            <Text className="text-slate-800 font-bold text-base mb-3">Tình trạng vỏ container</Text>

                            {/* Danh sách lỗi đã thêm */}
                            {eirs.length > 0 && (
                                <View className="mb-4 space-y-2.5">
                                    <Text className="text-slate-400 text-xs font-semibold uppercase tracking-wide">DANH SÁCH LỖI ĐÃ THÊM ({eirs.length})</Text>
                                    {eirs.map((item, index) => {
                                        const typeLabel = DAMAGE_TYPES.find(t => t.value === item.damageType)?.label || item.damageType;
                                        return (
                                            <View key={index} className="p-4 bg-slate-50 border border-slate-200/60 rounded-2xl mb-2.5">
                                                <View className="flex-row items-start justify-between">
                                                    <View className="flex-1 mr-3">
                                                        <Text className="text-slate-800 font-black text-sm">{typeLabel}</Text>
                                                        {item.description ? (
                                                            <Text className="text-slate-500 text-xs mt-1 leading-5">{item.description}</Text>
                                                        ) : null}
                                                    </View>
                                                    <TouchableOpacity
                                                        onPress={() => handleRemoveEir(index)}
                                                        className="bg-red-50 p-2 rounded-full"
                                                    >
                                                        <Trash2 size={16} color="#ef4444" />
                                                    </TouchableOpacity>
                                                </View>
                                                {item.imageUri ? (
                                                    <View className="mt-3.5 rounded-xl overflow-hidden h-36 border border-slate-200">
                                                        <Image
                                                            source={{ uri: item.imageUri }}
                                                            style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
                                                        />
                                                    </View>
                                                ) : null}
                                            </View>
                                        );
                                    })}
                                </View>
                            )}

                            <Text className="text-slate-400 text-xs font-semibold mb-2">CHỌN LOẠI HỎNG HÓC ĐỂ THÊM</Text>
                            <View className="flex-row flex-wrap gap-2 mb-4">
                                {DAMAGE_TYPES.map((type) => {
                                    const isSelected = currentDamageType === type.value;
                                    return (
                                        <TouchableOpacity
                                            key={type.value}
                                            onPress={() => {
                                                setCurrentDamageType(isSelected ? '' : type.value);
                                                if (isSelected) {
                                                    setCurrentDescription('');
                                                    setCurrentImageUri('');
                                                }
                                            }}
                                            className={`px-3.5 py-2 rounded-2xl border ${isSelected
                                                ? 'bg-blue-600 border-blue-600'
                                                : 'bg-slate-50 border-slate-200'
                                                }`}
                                        >
                                            <Text className={`font-bold text-xs ${isSelected ? 'text-white' : 'text-slate-600'}`}>
                                                {type.label}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>

                            {currentDamageType ? (
                                <View className="space-y-4 pt-1 border-t border-slate-100 gap-2">
                                    <TextInput
                                        label="Mô tả chi tiết"
                                        value={currentDescription}
                                        onChangeText={setCurrentDescription}
                                        mode="outlined"
                                        outlineColor="#cbd5e1"
                                        activeOutlineColor="#2563eb"
                                        className="bg-white"
                                        multiline
                                        numberOfLines={2}
                                    />

                                    <View className="flex-row items-center gap-3">
                                        <TouchableOpacity
                                            onPress={handleTakePhoto}
                                            className="flex-1 py-3 bg-blue-50 border border-blue-200 rounded-xl items-center justify-center flex-row"
                                        >
                                            <Camera size={18} color="#2563eb" />
                                            <Text className="text-blue-600 font-bold text-xs ml-2">Chụp ảnh vỏ</Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            onPress={handleChoosePhoto}
                                            className="flex-1 py-3 bg-slate-50 border border-slate-200 rounded-xl items-center justify-center flex-row"
                                        >
                                            <ImageIcon size={18} color="#64748b" />
                                            <Text className="text-slate-600 font-bold text-xs ml-2">Chọn từ máy</Text>
                                        </TouchableOpacity>
                                    </View>

                                    {currentImageUri ? (
                                        <View className="relative bg-slate-100 rounded-2xl overflow-hidden h-44 border border-slate-200 mt-2">
                                            <Image
                                                source={{ uri: currentImageUri }}
                                                style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
                                            />
                                            <View className="absolute top-2 right-2 z-10">
                                                <TouchableOpacity
                                                    onPress={() => setCurrentImageUri('')}
                                                    className="bg-red-500 p-2 rounded-full shadow-md"
                                                >
                                                    <Trash2 size={16} color="white" />
                                                </TouchableOpacity>
                                            </View>
                                            <View className="absolute bottom-0 left-0 right-0 bg-black/40 py-1.5">
                                                <Text className="text-white text-xs font-bold text-center">Xem trước ảnh vỏ container</Text>
                                            </View>
                                        </View>
                                    ) : null}

                                    <Button
                                        mode="outlined"
                                        onPress={handleAddEir}
                                        className="rounded-xl border-blue-600 py-0.5"
                                        labelStyle={{ color: '#2563eb', fontWeight: 'bold', fontSize: 13 }}
                                    >
                                        + THÊM TÌNH TRẠNG NÀY VÀO DANH SÁCH
                                    </Button>
                                </View>
                            ) : null}
                        </View>

                        {/* Các nút hành động chính */}
                        <Button
                            mode="contained"
                            onPress={handleConfirm}
                            loading={loading}
                            disabled={loading}
                            contentStyle={{ height: 54 }}
                            className="rounded-2xl mt-4 bg-blue-600"
                            labelStyle={{ fontSize: 16, fontWeight: 'bold' }}
                        >
                            {isCheckInAction ? 'XÁC NHẬN VÀO CỔNG' : 'XÁC NHẬN RA CỔNG'}
                        </Button>

                        <Button
                            mode="text"
                            onPress={() => router.back()}
                            disabled={loading}
                            className="rounded-2xl mt-1"
                            labelStyle={{ fontSize: 15, fontWeight: 'bold', color: '#64748b' }}
                        >
                            Hủy
                        </Button>
                    </View>
                </ScrollView>
            </View>
        </>
    );
};

export default GateVerifyScreen;
