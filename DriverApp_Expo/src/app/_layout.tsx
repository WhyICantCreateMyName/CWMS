import "../../global.css";
import { useEffect } from "react";
import { Stack, useRouter, useSegments, Slot } from "expo-router";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { AuthProvider, useAuthContext } from "@/context/AuthContext";
import { setupNotificationHandler } from "@/services/NotificationHandler";
import { registerPaperInterop } from "@/components/PaperInterop";

if (__DEV__) {
    const globalAny: any = global;
    globalAny.XMLHttpRequest = globalAny.originalXMLHttpRequest || globalAny.XMLHttpRequest;
    globalAny.FormData = globalAny.originalFormData || globalAny.FormData;
}

registerPaperInterop();
SplashScreen.preventAutoHideAsync();

function AuthGuard() {
    const { user, loading } = useAuthContext();
    const segments = useSegments();
    const router = useRouter();

    useEffect(() => {
        if (loading) return;

        const inAuthGroup = segments[0] === "(auth)";
        const inDriverGroup = segments[0] === "(driver)";
        const inGateGroup = segments[0] === "(gate)";

        if (!user) {
            if (!inAuthGroup) router.replace("/(auth)/login");
        } else {
            const role = user.role?.roleName;
            if (inAuthGroup) {
                if (role === "Admin" || role === "Driver") {
                    router.replace("/(driver)");
                } else if (role === "Gatekeeper") {
                    router.replace("/(gate)");
                }
            } else if (role === "Gatekeeper" && !inGateGroup) {
                router.replace("/(gate)");
            } else if ((role === "Admin" || role === "Driver") && !inDriverGroup) {
                router.replace("/(driver)");
            }
        }
    }, [user, loading, segments]);

    return <Slot />;
}

export default function RootLayout() {
    const [loaded, error] = useFonts({
    });

    useEffect(() => {
        if (error) throw error;
    }, [error]);

    useEffect(() => {
        if (loaded) {
            SplashScreen.hideAsync();
            setupNotificationHandler();
        }
    }, [loaded]);

    if (!loaded) return null;

    return (
        <AuthProvider>
            <AuthGuard />
        </AuthProvider>
    );
}
