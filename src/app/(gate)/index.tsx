import React from 'react';
import { View, Text } from 'react-native';
import { Button, Card, Title, Paragraph } from 'react-native-paper';
import { useAuthContext } from '@/context/AuthContext';
import { Scan } from 'lucide-react-native';
import { useRouter } from 'expo-router';

const GateDashboard = () => {
    const { user, Logout } = useAuthContext();
    const router = useRouter();

    return (
        <View className="flex-1 bg-gray-50 p-4">
            <Card className="mb-4 bg-white">
                <Card.Content>
                    <Title className="text-gray-900">Chào mừng, {user?.fullName}</Title>
                    <Paragraph className="text-gray-500">Nhân viên trực cổng</Paragraph>
                </Card.Content>
            </Card>

            <View className="flex-1 justify-center items-center gap-6">
                <Button
                    mode="contained"
                    icon={() => <Scan size={24} color="white" />}
                    className="w-full py-4 rounded-2xl bg-brand-600"
                    contentStyle={{ height: 80 }}
                    labelStyle={{ fontSize: 18, fontWeight: 'bold' }}
                    onPress={() => router.push('/scan-container')}
                >
                    Quét Container
                </Button>

                <Button
                    mode="contained"
                    icon="key"
                    className="w-full py-4 rounded-2xl bg-orange-500"
                    contentStyle={{ height: 80 }}
                    labelStyle={{ fontSize: 18, fontWeight: 'bold' }}
                    onPress={() => router.push('/scan-joborder-code')}
                >
                    Xác thực mã (Xe ngoài)
                </Button>

                <Button
                    mode="contained"
                    icon="thermometer"
                    className="w-full py-4 rounded-2xl bg-purple-600"
                    contentStyle={{ height: 80 }}
                    labelStyle={{ fontSize: 18, fontWeight: 'bold' }}
                    onPress={() => router.push('/scan-pair-iot')}
                >
                    Gắn cảm biến IoT
                </Button>

                <Button
                    mode="outlined"
                    onPress={() => Logout()}
                    className="w-full py-2 rounded-xl border-gray-300"
                >
                    Đăng xuất
                </Button>
            </View>
        </View>
    );
};

export default GateDashboard;
