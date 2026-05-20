import useSWRMutation from 'swr/mutation';
import { AuthApi } from '@/services';
import { LoginRequest, UserResponse } from '@/types';
import { useAuthContext } from '@/context/AuthContext';

export const useAuth = () => {
    const { Login: contextLogin, Logout: contextLogout } = useAuthContext();

    const { trigger: login, isMutating: isLoggingIn, error: loginError } = useSWRMutation(
        'login',
        async (_url: string, { arg }: { arg: LoginRequest }) => {
            const result = await AuthApi.signIn(arg);
            if (result.status === 200) {
                const data = result.data as UserResponse;
                const token = data.token || ""; 
                await contextLogin(data.user, token);
                return data;
            }
            throw new Error(result.data?.message || 'Login failed');
        }
    );

    return {
        login,
        isLoggingIn,
        loginError,
        logout: contextLogout,
    };
};
