import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";

import { Colors, Radii, ScanReticle } from "../ui";

type CameraScannerProps = {
  title: string;
  helperText: string;
  onScanned: (value: string) => void;
  fallbackValue: string;
  onFallbackValueChange: (value: string) => void;
  onSubmitFallback: () => void;
  torchEnabled?: boolean;
};

export function CameraScanner({
  title,
  helperText,
  onScanned,
  fallbackValue,
  onFallbackValueChange,
  onSubmitFallback,
  torchEnabled = false,
}: CameraScannerProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [hasScanned, setHasScanned] = useState(false);

  const handleScanned = useCallback(
    ({ data }: { data: string }) => {
      if (hasScanned) {
        return;
      }

      setHasScanned(true);
      onScanned(data);
      setTimeout(() => setHasScanned(false), 1200);
    },
    [hasScanned, onScanned],
  );

  const openCamera = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        return;
      }
    }

    setCameraEnabled((current) => !current);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.helper}>{helperText}</Text>

      <Pressable onPress={openCamera} style={styles.cameraButton}>
        <Text style={styles.cameraButtonLabel}>{cameraEnabled ? 'Close live camera' : 'Open live camera scanner'}</Text>
      </Pressable>

      {cameraEnabled ? (
        <View style={styles.cameraFrame}>
          <CameraView
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
            enableTorch={torchEnabled}
            onBarcodeScanned={handleScanned}
            style={StyleSheet.absoluteFill}
          />
          <View pointerEvents="none" style={styles.overlay}>
            <ScanReticle size={184} />
          </View>
        </View>
      ) : null}

      {!permission?.granted ? (
        <Text style={styles.permissionNote}>Camera permission not granted yet. You can still paste a payload manually below.</Text>
      ) : null}

      <TextInput
        multiline
        onChangeText={onFallbackValueChange}
        placeholder="Manual fallback: paste scanned QR payload"
        style={styles.input}
        value={fallbackValue}
      />
      <Pressable onPress={onSubmitFallback} style={styles.manualButton}>
        <Text style={styles.manualButtonLabel}>Validate pasted payload</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  title: {
    color: Colors.ink,
    fontSize: 18,
    fontWeight: '700',
  },
  helper: {
    color: Colors.inkMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  cameraButton: {
    backgroundColor: Colors.accent,
    borderRadius: Radii.control,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cameraButtonLabel: {
    color: Colors.white,
    fontWeight: '700',
  },
  cameraFrame: {
    height: 260,
    overflow: 'hidden',
    borderRadius: Radii.panel,
    backgroundColor: Colors.ink,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionNote: {
    color: Colors.danger,
    fontSize: 12,
  },
  input: {
    minHeight: 90,
    borderWidth: 1,
    borderColor: Colors.surfaceAlt,
    borderRadius: Radii.control,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: Colors.surfaceRaised,
    color: Colors.ink,
    textAlignVertical: 'top',
  },
  manualButton: {
    backgroundColor: Colors.accentLight,
    borderRadius: Radii.control,
    paddingVertical: 12,
    alignItems: 'center',
  },
  manualButtonLabel: {
    color: Colors.accent,
    fontWeight: '700',
  },
});
