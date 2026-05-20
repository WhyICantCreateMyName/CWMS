import React, { useState } from 'react';
import { View, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { TextInput, Button, Text, Card, useTheme, Snackbar } from 'react-native-paper';
import { Truck, Lock, User, Eye, EyeOff, ShieldCheck } from 'lucide-react-native';
import { useAuth } from '@/hooks/useAuth';
import { getDeviceToken } from '@/services/NotificationHandler';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Checkbox } from 'react-native-paper';

const LoginScreen = () => {
  const theme = useTheme();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errorVisible, setErrorVisible] = useState(false);

  const { login, isLoggingIn, loginError } = useAuth();

  React.useEffect(() => {
    const loadSaved = async () => {
      try {
        const saved = await AsyncStorage.getItem('saved_credentials');
        if (saved) {
          const { u, p } = JSON.parse(saved);
          setUsername(u);
          setPassword(p);
        }
      } catch (e) { }
    };
    loadSaved();
  }, []);

  const handleLogin = async () => {
    if (!username || !password) {
      setErrorVisible(true);
      return;
    }

    let deviceToken: string | null = null;
    try {
      deviceToken = await getDeviceToken();
      if (rememberMe) {
        await AsyncStorage.setItem('saved_credentials', JSON.stringify({ u: username, p: password }));
      } else {
        await AsyncStorage.removeItem('saved_credentials');
      }
    } catch { }

    await login({
      username,
      password,
      deviceToken: deviceToken ?? undefined
    });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-slate-50 dark:bg-slate-900"
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1 justify-center p-6">
          <View className="items-center mb-10">
            <View className="w-20 h-20 bg-blue-600 rounded-3xl items-center justify-center shadow-xl shadow-blue-500/50 mb-4">
              <Truck size={40} color="white" />
            </View>
            <Text variant="headlineMedium" className="font-bold text-slate-800 dark:text-white">
              CWMS Driver
            </Text>
            <Text variant="bodyMedium" className="text-slate-500 dark:text-slate-400">
              Hệ thống điều phối xe vận tải
            </Text>
          </View>

          <Card className="bg-white dark:bg-slate-800 rounded-3xl p-2 shadow-sm">
            <Card.Content className="space-y-4">
              <Text variant="titleLarge" className="font-bold mb-4 dark:text-white">Đăng nhập</Text>

              <TextInput
                label="Tên đăng nhập"
                value={username}
                onChangeText={setUsername}
                mode="outlined"
                outlineColor="#e2e8f0"
                activeOutlineColor="#2563eb"
                left={<TextInput.Icon icon={() => <User size={20} color="#64748b" />} />}
                className="bg-white dark:bg-slate-800"
                textColor="white"
              />

              <TextInput
                label="Mật khẩu"
                value={password}
                onChangeText={setPassword}
                mode="outlined"
                outlineColor="#e2e8f0"
                activeOutlineColor="#2563eb"
                secureTextEntry={!showPassword}
                left={<TextInput.Icon icon={() => <Lock size={20} color="#64748b" />} />}
                right={
                  <TextInput.Icon
                    icon={() => (
                      <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff size={20} color="#64748b" /> : <Eye size={20} color="#64748b" />}
                      </TouchableOpacity>
                    )}
                  />
                }
                className="bg-white dark:bg-slate-800"
                textColor="white"
              />

              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center">
                  <Checkbox
                    status={rememberMe ? 'checked' : 'unchecked'}
                    onPress={() => setRememberMe(!rememberMe)}
                    color="#2563eb"
                  />
                  <Text className="text-slate-600">Ghi nhớ</Text>
                </View>
                <TouchableOpacity>
                  <Text className="text-blue-600 font-medium">Quên mật khẩu?</Text>
                </TouchableOpacity>
              </View>

              <Button
                mode="contained"
                onPress={handleLogin}
                loading={isLoggingIn}
                disabled={isLoggingIn}
                contentStyle={{ height: 50 }}
                className="rounded-xl bg-blue-600 mt-4"
              >
                Đăng nhập
              </Button>
            </Card.Content>
          </Card>

          <View className="flex-row items-center justify-center mt-10 space-x-2">
            <ShieldCheck size={16} color="#94a3b8" />
            <Text className="text-slate-400 text-xs">
              Mọi hoạt động đều được ghi lại và bảo mật
            </Text>
          </View>
        </View>
      </ScrollView>

      <Snackbar
        visible={errorVisible || !!loginError}
        onDismiss={() => setErrorVisible(false)}
        action={{ label: 'Đóng', onPress: () => setErrorVisible(false) }}
        className="bg-red-500"
      >
        {loginError ? 'Sai tài khoản hoặc mật khẩu' : 'Vui lòng điền đầy đủ thông tin'}
      </Snackbar>
    </KeyboardAvoidingView>
  );
};

export default LoginScreen;
