import React from 'react';
import { View, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { Text, IconButton } from 'react-native-paper';
import { useAuthContext } from '@/context/AuthContext';
import {
    Scan,
    ClipboardCheck,
    Cpu,
    QrCode,
    LogOut,
    ChevronRight
} from 'lucide-react-native';
import { useRouter } from 'expo-router';

const GateDashboard = () => {
    const { user, Logout } = useAuthContext();
    const router = useRouter();

    const handleShellCondition = () => {
        Alert.alert(
            'Thông báo',
            'Chức năng "Ghi nhận tình trạng vỏ" đang được phát triển.'
        );
    };

    const actions = [
        {
            title: 'Ghi nhận tình trạng vỏ',
            description: 'Kiểm tra và ghi nhận tình trạng thực tế của vỏ container.',
            icon: ClipboardCheck,
            bgColor: 'bg-teal-50',
            iconColor: '#0d9488',
            onPress: handleShellCondition,
        },
        {
            title: 'Ghép đôi thiết bị IoT',
            description: 'Liên kết cảm biến nhiệt độ & độ ẩm IoT với container.',
            icon: Cpu,
            bgColor: 'bg-indigo-50',
            iconColor: '#4f46e5',
            onPress: () => router.push('/scan-pair-iot'),
        },
        {
            title: 'Ghi nhận Gate-in/Gate-out',
            description: 'Quét và xác nhận xe/container qua cổng cảng hoặc kho.',
            icon: Scan,
            bgColor: 'bg-blue-50',
            iconColor: '#2563eb',
            onPress: () => router.push('/scan-container'),
        },
        {
            title: 'Quét mã vào cổng',
            description: 'Quét mã QR code xác thực cho xe ra vào cổng nhanh chóng.',
            icon: QrCode,
            bgColor: 'bg-sky-50',
            iconColor: '#0284c7',
            onPress: () => router.push('/scan-thirdparty-gate'),
        },
    ];

    return (
        <View className="flex-1 bg-slate-50">
            {/* Header section identical in style to Driver App */}
            <View className="flex-row justify-between items-center p-6 bg-blue-600 rounded-b-[40px] shadow-lg pt-12">
                <View>
                    <Text className="text-blue-100 mb-1 text-sm font-medium">Nhân viên trực cổng</Text>
                    <Text className="text-white font-bold text-2xl">{user?.fullName}</Text>
                </View>
                <IconButton
                    icon={() => <LogOut size={24} color="white" />}
                    onPress={Logout}
                    className="bg-blue-500/50"
                />
            </View>

            <ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: 32 }}>
                <Text className="text-slate-400 font-bold uppercase text-[11px] tracking-[2px] mb-4">
                    Danh sách chức năng
                </Text>

                <View className="gap-4 mb-8">
                    {actions.map((action, index) => {
                        const IconComponent = action.icon;
                        return (
                            <TouchableOpacity
                                key={index}
                                activeOpacity={0.7}
                                onPress={action.onPress}
                                className="flex-row items-center bg-white p-5 rounded-[24px] border border-slate-100 shadow-sm"
                            >
                                <View className={`w-14 h-14 ${action.bgColor} rounded-2xl items-center justify-center mr-4`}>
                                    <IconComponent size={28} color={action.iconColor} />
                                </View>
                                <View className="flex-1 pr-2">
                                    <Text className="text-slate-800 font-bold text-base mb-1">
                                        {action.title}
                                    </Text>
                                    <Text className="text-slate-400 text-xs leading-5">
                                        {action.description}
                                    </Text>
                                </View>
                                <ChevronRight size={20} color="#cbd5e1" />
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </ScrollView>
        </View>
    );
};

export default GateDashboard;
