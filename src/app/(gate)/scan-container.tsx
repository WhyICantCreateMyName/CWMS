import React from 'react';
import UnifiedCameraScanner from '@/components/UnifiedCameraScanner';
import { useRouter } from 'expo-router';

const ContainerScanner = () => {
    const router = useRouter();

    return (
        <UnifiedCameraScanner
            mode="OCR_CONTAINER"
            onSuccess={(isoCode) => {
                router.replace({ pathname: '/verify', params: { isoCode } });
            }}
            onClose={() => router.back()}
        />
    );
};

export default ContainerScanner;
