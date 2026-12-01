import React from 'react';
import { Modal, View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, IconButton } from 'react-native-paper';
import { WebView } from 'react-native-webview';
import { X } from 'lucide-react-native';

interface SignaturePadProps {
    visible: boolean;
    onClose: () => void;
    onSave: (base64Png: string) => void;
}

const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <style>
    body, html {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: #f8fafc;
      font-family: system-ui, sans-serif;
    }
    #canvas-container {
      width: 100%;
      height: calc(100% - 70px);
      position: relative;
    }
    canvas {
      width: 100%;
      height: 100%;
      display: block;
      background-color: #ffffff;
    }
    .footer {
      height: 70px;
      display: flex;
      justify-content: space-around;
      align-items: center;
      background-color: #f1f5f9;
      border-top: 1px solid #e2e8f0;
      padding: 0 16px;
    }
    button {
      flex: 1;
      height: 48px;
      font-size: 16px;
      font-weight: bold;
      border-radius: 12px;
      border: none;
      cursor: pointer;
      margin: 0 8px;
    }
    .btn-clear {
      background-color: #e2e8f0;
      color: #334155;
    }
    .btn-save {
      background-color: #2563eb;
      color: white;
    }
  </style>
</head>
<body>
  <div id="canvas-container">
    <canvas id="sig-canvas"></canvas>
  </div>
  <div class="footer">
    <button class="btn-clear" onclick="clearCanvas()">Xoá vẽ lại</button>
    <button class="btn-save" onclick="saveCanvas()">Xác nhận ký</button>
  </div>

  <script>
    const canvas = document.getElementById('sig-canvas');
    const ctx = canvas.getContext('2d');
    let drawing = false;
    let hasDrawn = false;

    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }

    window.addEventListener('resize', resizeCanvas);
    setTimeout(resizeCanvas, 150);

    function getTouchPos(e) {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: clientX - rect.left,
        y: clientY - rect.top
      };
    }

    function startDrawing(e) {
      drawing = true;
      hasDrawn = true;
      const pos = getTouchPos(e);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      e.preventDefault();
    }

    function draw(e) {
      if (!drawing) return;
      const pos = getTouchPos(e);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      e.preventDefault();
    }

    function stopDrawing() {
      drawing = false;
    }

    canvas.addEventListener('touchstart', startDrawing, { passive: false });
    canvas.addEventListener('touchmove', draw, { passive: false });
    canvas.addEventListener('touchend', stopDrawing);

    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseleave', stopDrawing);

    function clearCanvas() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      hasDrawn = false;
    }

    function saveCanvas() {
      if (!hasDrawn) {
        alert("Vui lòng ký trước khi xác nhận!");
        return;
      }
      
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      const tempCtx = tempCanvas.getContext('2d');
      tempCtx.fillStyle = '#ffffff';
      tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
      tempCtx.drawImage(canvas, 0, 0);

      const dataURL = tempCanvas.toDataURL('image/png');
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'SAVE', data: dataURL }));
    }
  </script>
</body>
</html>
`;

export default function SignaturePad({ visible, onClose, onSave }: SignaturePadProps) {
    const handleMessage = (event: any) => {
        try {
            const message = JSON.parse(event.nativeEvent.data);
            if (message.type === 'SAVE') {
                onSave(message.data);
            }
        } catch (error) {
            console.error('Failed to parse WebView message:', error);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent={false}>
            <View style={styles.container}>
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Tài xế ký chữ ký điện tử</Text>
                    <IconButton
                        icon={() => <X size={24} color="#64748b" />}
                        onPress={onClose}
                    />
                </View>
                <WebView
                    source={{ html: htmlContent }}
                    onMessage={handleMessage}
                    javaScriptEnabled={true}
                    domStorageEnabled={true}
                    style={styles.webview}
                />
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8fafc',
    },
    header: {
        height: 60,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        backgroundColor: 'white',
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
        paddingTop: 10,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1e293b',
    },
    webview: {
        flex: 1,
    },
});
