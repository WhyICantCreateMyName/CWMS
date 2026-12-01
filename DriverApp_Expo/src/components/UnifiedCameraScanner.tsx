import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import { Button } from 'react-native-paper';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import { recognizeText } from '@infinitered/react-native-mlkit-text-recognition';
import { X, Zap, ZapOff, Camera as CameraIcon } from 'lucide-react-native';
import * as ScreenOrientation from 'expo-screen-orientation';

const { width } = Dimensions.get('window');

// Regex patterns
const ISO_REGEX = /[A-Z]{4}\d{7}/g;
const CWMS_CODE_REGEX = /CWMS-[A-Z0-9]{8}/;
const SEAL_CODE_REGEX = /HC\d{7}/;
const PLATE_REGEX = /[0-9]{2}[A-Z1]{1,3}-?[0-9]{3,5}(\.?[0-9]{1,2})?/;

export type ScannerMode = 'OCR_CONTAINER' | 'QR_JOB_ORDER' | 'BARCODE_IOT' | 'QR_SEAL' | 'OCR_PLATE';

interface UnifiedCameraScannerProps {
  mode: ScannerMode;
  onSuccess: (result: string) => void;
  onClose: () => void;
  instructionText?: string;
}

export default function UnifiedCameraScanner({
  mode,
  onSuccess,
  onClose,
  instructionText,
}: UnifiedCameraScannerProps) {
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const lockOrientation = async () => {
      try {
        if (mode === 'OCR_CONTAINER' || mode === 'OCR_PLATE') {
          await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
        } else {
          await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT);
        }
      } catch (err) {
        console.warn('Failed to lock screen orientation:', err);
      }
    };

    lockOrientation();

    return () => {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT).catch((err) => {
        console.warn('Failed to restore screen orientation:', err);
      });
    };
  }, [mode]);

  // 1. Check Permissions
  if (!permission) return null;

  if (!permission.granted) {
    return (
      <View className="flex-1 bg-black items-center justify-center p-6">
        <CameraIcon size={64} color="#64748b" />
        <Text className="text-white text-center mt-4 mb-8 text-lg font-semibold">
          Ứng dụng cần quyền truy cập Camera để thực hiện quét camera.
        </Text>
        <Button mode="contained" onPress={requestPermission} className="rounded-2xl w-full py-2 bg-blue-600">
          CẤP QUYỀN TRUY CẬP
        </Button>
      </View>
    );
  }

  // 2. Handle Manual OCR Capture (for Container ISO Code and License Plate)
  const captureAndScanOCR = async () => {
    if (!cameraRef.current || isProcessing) return;
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const photo = await cameraRef.current.takePictureAsync({ base64: false, skipProcessing: true, shutterSound: false });
      if (!photo) throw new Error('Không thể chụp ảnh');

      const result = await recognizeText(photo.uri);
      const rawText = result?.text?.toUpperCase().replace(/\s/g, '') ?? '';

      switch (mode) {
        case 'OCR_CONTAINER': {
          const match = rawText.match(ISO_REGEX);
          if (match && match.length > 0) {
            onSuccess(match[0]);
          } else {
            setErrorMessage('KHÔNG TÌM THẤY MÃ CONTAINER ISO. VUI LÒNG THỬ LẠI.');
          }
          break;
        }

        case 'OCR_PLATE': {
          const lines = result?.text?.split('\n').map(l => l.toUpperCase().replace(/\s/g, '')).filter(Boolean) ?? [];
          let matchedPlate = '';

          for (const line of lines) {
            const match = line.match(PLATE_REGEX);
            if (match && match.length > 0) {
              matchedPlate = match[0];
              break;
            }
          }

          if (!matchedPlate && lines.length >= 2) {
            for (let i = 0; i < lines.length - 1; i++) {
              // Thử ghép xuôi (Dòng trên + Dòng dưới)
              const combinedForward = lines[i] + lines[i + 1];
              let match = combinedForward.match(PLATE_REGEX);
              if (match && match.length > 0) {
                matchedPlate = match[0];
                break;
              }

              // Thử ghép ngược (Dòng dưới + Dòng trên - phòng trường hợp MLKit đọc ngược)
              const combinedBackward = lines[i + 1] + lines[i];
              match = combinedBackward.match(PLATE_REGEX);
              if (match && match.length > 0) {
                matchedPlate = match[0];
                break;
              }
            }
          }

          if (matchedPlate) {
            const cleanPlate = matchedPlate.replace(/[^A-Z0-9.]/g, '');
            const formatterMatch = cleanPlate.match(/^([0-9]{2})([A-Z1]{1,3})([0-9]{3,5}\.?[0-9]{0,2})$/);

            if (formatterMatch) {
              let prov = formatterMatch[1];
              let series = formatterMatch[2];
              let num = formatterMatch[3];

              // Tự động sửa lỗi nhận diện sai chữ cái đặc trưng cho rơ-moóc hoặc xe đầu kéo (C)
              if (series === 'L' || series === '1' || series === 'I' || series === 'B') {
                series = 'R';
              } else if (series === 'LM') {
                series = 'RM';
              } else if (series === '0' || series === '6' || series === 'O' || series === 'G') {
                series = 'C';
              }

              // Tự động sửa lỗi nhận diện sai chữ số đuôi
              const cleanNum = num.replace(/O/g, '0')
                .replace(/D/g, '0')
                .replace(/I/g, '1')
                .replace(/S/g, '5')
                .replace(/G/g, '6')
                .replace(/B/g, '8')
                .replace(/\./g, ''); // Loại bỏ toàn bộ dấu chấm trong số đuôi

              onSuccess(`${prov}${series}${cleanNum}`);
            } else {
              onSuccess(matchedPlate.replace(/[^A-Z0-9]/g, ''));
            }
          } else {
            setErrorMessage('KHÔNG TÌM THẤY BIỂN SỐ XE HỢP LỆ. VUI LÒNG THỬ LẠI.');
          }
          break;
        }

        default:
          break;
      }
    } catch (error) {
      console.error('Unified Scanner OCR error:', error);
      setErrorMessage('CÓ LỖI XẢY RA KHI PHÂN TÍCH ẢNH.');
    } finally {
      setIsProcessing(false);
    }
  };

  // 3. Handle Auto Barcode/QR Scanning
  const handleBarcodeScanned = ({ data }: BarcodeScanningResult) => {
    if (isProcessing) return;

    if (mode === 'QR_JOB_ORDER') {
      const match = data.toUpperCase().match(CWMS_CODE_REGEX);
      if (match) {
        onSuccess(match[0]);
      }
    } else if (mode === 'BARCODE_IOT') {
      if (data && data.length >= 12) {
        onSuccess(data.toUpperCase());
      }
    } else if (mode === 'QR_SEAL') {
      const match = data.toUpperCase().match(SEAL_CODE_REGEX);
      if (match) {
        onSuccess(match[0]);
      } else if (data.toUpperCase().startsWith('HC')) {
        // Fallback for Harcor seals if length differs
        onSuccess(data.toUpperCase());
      }
    }
  };

  // Configure UI styling depending on the scan mode
  const getModeStyles = () => {
    switch (mode) {
      case 'OCR_CONTAINER':
        return {
          frameStyle: styles.focusFrameContainer,
          borderColor: '#3b82f6',
          title: 'QUÉT CONTAINER ISO',
          defaultInstructions: 'Căn chỉnh mã hiệu Container vào khung và bấm nút Chụp',
        };
      case 'OCR_PLATE':
        return {
          frameStyle: styles.focusFrameContainer,
          borderColor: '#10b981',
          title: 'QUÉT BIỂN SỐ XE',
          defaultInstructions: 'Căn chỉnh biển số xe đầu kéo vào khung và bấm nút Chụp',
        };
      case 'QR_JOB_ORDER':
        return {
          frameStyle: styles.focusFrameQr,
          borderColor: '#f97316',
          title: 'QUÉT MÃ LỆNH QR',
          defaultInstructions: 'Đặt mã QR lệnh của xe ngoài vào khung để quét tự động',
        };
      case 'BARCODE_IOT':
        return {
          frameStyle: styles.focusFrameIot,
          borderColor: '#9333ea',
          title: 'QUÉT THIẾT BỊ IOT',
          defaultInstructions: 'Đưa mã vạch cảm biến IoT vào khung để quét tự động',
        };
      case 'QR_SEAL':
        return {
          frameStyle: styles.focusFrameSeal,
          borderColor: '#eab308',
          title: 'QUÉT MÃ KẸP CHÌ (SEAL)',
          defaultInstructions: 'Căn chỉnh mã QR trên kẹp chì vào khung để quét tự động',
        };
    }
  };

  const modeStyles = getModeStyles();

  const isOcrMode = mode === 'OCR_CONTAINER' || mode === 'OCR_PLATE';

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={
          !isOcrMode
            ? { barcodeTypes: ['qr', 'code128', 'ean13'] }
            : undefined
        }
        onBarcodeScanned={!isOcrMode ? handleBarcodeScanned : undefined}
      />

      {/* Overlay UI */}
      <View style={styles.overlay}>
        {/* Top Header */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={onClose} className="p-2.5 bg-black/55 rounded-full" activeOpacity={0.8}>
            <X color="white" size={24} />
          </TouchableOpacity>
          <View className="bg-black/55 px-5 py-2 rounded-full border border-white/10">
            <Text className="text-white font-black tracking-wide text-xs uppercase">
              {modeStyles.title}
            </Text>
          </View>
          <TouchableOpacity onPress={() => setTorch(t => !t)} className="p-2.5 bg-black/55 rounded-full" activeOpacity={0.8}>
            {torch ? <Zap color="#eab308" size={24} fill="#eab308" /> : <ZapOff color="white" size={24} />}
          </TouchableOpacity>
        </View>

        {/* Scan Target Area */}
        <View style={styles.scanArea}>
          <View style={[styles.focusFrameBase, modeStyles.frameStyle, { borderColor: modeStyles.borderColor }]} />

          <View className="mt-8 bg-black/70 px-6 py-4 rounded-2xl max-w-[90%] border border-white/5 shadow-2xl">
            <Text className="text-white text-center font-bold text-sm leading-relaxed">
              {instructionText || modeStyles.defaultInstructions}
            </Text>
          </View>

          {isProcessing && (
            <View className="mt-4 flex-row items-center bg-black/80 border border-blue-500/20 px-4 py-2.5 rounded-xl">
              <ActivityIndicator size="small" color="#3b82f6" />
              <Text className="text-blue-400 font-black ml-2 text-xs">Đang nhận diện ký tự...</Text>
            </View>
          )}

          {errorMessage && (
            <View className="mt-4 bg-red-600/90 border border-red-500/30 px-5 py-2.5 rounded-xl max-w-[85%]">
              <Text className="text-white font-bold text-xs text-center">{errorMessage}</Text>
            </View>
          )}
        </View>

        {/* Bottom Actions */}
        <View style={styles.bottomBar}>
          {isOcrMode && (
            <TouchableOpacity
              className="bg-blue-600 px-8 py-5 rounded-full shadow-2xl flex-row items-center justify-center border-4 border-white w-full max-w-[280px]"
              onPress={captureAndScanOCR}
              disabled={isProcessing}
              activeOpacity={0.85}
            >
              <CameraIcon color="white" size={24} />
              <Text className="text-white font-black text-lg ml-2">CHỤP & PHÂN TÍCH</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 30,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 30,
  },
  scanArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  focusFrameBase: {
    borderWidth: 3,
    borderRadius: 24,
    backgroundColor: 'transparent',
  },
  focusFrameContainer: {
    width: width * 0.85,
    height: 110,
  },
  focusFrameQr: {
    width: 250,
    height: 250,
  },
  focusFrameIot: {
    width: width * 0.8,
    height: 240,
  },
  focusFrameSeal: {
    width: 240,
    height: 240,
  },
  bottomBar: {
    alignItems: 'center',
    marginBottom: 20,
    width: '100%',
  },
});
