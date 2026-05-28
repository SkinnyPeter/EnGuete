"use client";

import {
  BrowserCodeReader,
  BrowserMultiFormatReader,
  type IScannerControls,
} from "@zxing/browser";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";
import { Camera, CircleStop, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScannerOverlay } from "@/components/products/scanner-overlay";
import { normalizeBarcode } from "@/lib/open-food-facts";

type ScannerState =
  | "checking"
  | "idle"
  | "starting"
  | "scanning"
  | "success"
  | "stopped"
  | "permission-denied"
  | "no-camera"
  | "unsupported"
  | "error";

type CameraPermissionState = PermissionState | "unknown" | "unsupported";

interface ScannerDebugInfo {
  availableCameraCount: number;
  decodeAttemptCount: number;
  lastDecodeMessage: string;
  lastDetectedBarcode: string;
  permissionState: CameraPermissionState;
  selectedDeviceLabel: string;
  successfulDetections: number;
}

interface BarcodeScannerProps {
  detectedBarcode?: string;
  onDetected: (barcode: string) => void;
}

const FOOD_BARCODE_FORMATS = [
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
];

const SCANNER_HINTS = new Map<DecodeHintType, unknown>([
  [DecodeHintType.POSSIBLE_FORMATS, FOOD_BARCODE_FORMATS],
  [DecodeHintType.TRY_HARDER, true],
]);

const isDevelopment = process.env.NODE_ENV === "development";

export function BarcodeScanner({
  detectedBarcode,
  onDetected,
}: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const sessionIdRef = useRef(0);
  const [scannerState, setScannerState] = useState<ScannerState>("checking");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<ScannerDebugInfo>({
    availableCameraCount: 0,
    decodeAttemptCount: 0,
    lastDecodeMessage: "No decode attempts yet",
    lastDetectedBarcode: "",
    permissionState: "unknown",
    selectedDeviceLabel: "",
    successfulDetections: 0,
  });

  const updateDebugInfo = useCallback((nextInfo: Partial<ScannerDebugInfo>) => {
    if (!isDevelopment) {
      return;
    }

    setDebugInfo((currentInfo) => ({
      ...currentInfo,
      ...nextInfo,
    }));
  }, []);

  const stopScanner = useCallback(() => {
    sessionIdRef.current += 1;
    controlsRef.current?.stop();
    controlsRef.current = null;
    BrowserCodeReader.releaseAllStreams();

    const video = videoRef.current;
    const stream = video?.srcObject;

    if (stream instanceof MediaStream) {
      stream.getTracks().forEach((track) => track.stop());
    }

    if (video) {
      video.srcObject = null;
    }
  }, []);

  const startScanner = useCallback(async () => {
    setErrorMessage(null);
    decodeAttemptTracker.count = 0;
    decodeAttemptTracker.lastDetectedBarcode = "";
    decodeAttemptTracker.loggedMessages.clear();
    updateDebugInfo({
      decodeAttemptCount: 0,
      lastDecodeMessage: "Starting scanner",
      lastDetectedBarcode: "",
    });

    if (!navigator.mediaDevices?.getUserMedia) {
      setScannerState("unsupported");
      updateDebugInfo({
        lastDecodeMessage: "Browser does not support camera access",
        permissionState: "unsupported",
      });
      return;
    }

    if (!videoRef.current) {
      setScannerState("error");
      setErrorMessage("Camera preview could not be initialized.");
      updateDebugInfo({ lastDecodeMessage: "Video element is not mounted" });
      return;
    }

    stopScanner();
    const sessionId = sessionIdRef.current + 1;
    sessionIdRef.current = sessionId;
    setScannerState("starting");

    const reader = new BrowserMultiFormatReader(SCANNER_HINTS, {
      delayBetweenScanAttempts: 80,
      delayBetweenScanSuccess: 900,
      tryPlayVideoTimeout: 7000,
    });
    reader.possibleFormats = FOOD_BARCODE_FORMATS;

    try {
      const selectedCamera = await getPreferredCamera();
      updateDebugInfo({
        availableCameraCount: selectedCamera.availableCameraCount,
        permissionState: "granted",
        selectedDeviceLabel: selectedCamera.label,
      });

      controlsRef.current = selectedCamera.deviceId
        ? await reader.decodeFromVideoDevice(
            selectedCamera.deviceId,
            videoRef.current,
            (result, error, controls) => {
              handleDecodeCallback({
                controls,
                error,
                onDetected,
                resultText: result?.getText(),
                setScannerState,
                sessionId,
                sessionIdRef,
                stopScanner,
                updateDebugInfo,
              });
            },
          )
        : await reader.decodeFromConstraints(
            getEnvironmentCameraConstraints(),
            videoRef.current,
            (result, error, controls) => {
              handleDecodeCallback({
                controls,
                error,
                onDetected,
                resultText: result?.getText(),
                setScannerState,
                sessionId,
                sessionIdRef,
                stopScanner,
                updateDebugInfo,
              });
            },
          );

      if (sessionIdRef.current !== sessionId) {
        return;
      }

      setScannerState("scanning");
      updateSelectedDeviceFromVideo(videoRef.current, updateDebugInfo);
      updateDebugInfo({ lastDecodeMessage: "Scanning frames" });
    } catch (error) {
      const { state, message } = mapCameraError(error);
      setScannerState(state);
      setErrorMessage(message);
      updateDebugInfo({
        lastDecodeMessage: message,
        ...(state === "permission-denied" ? { permissionState: "denied" } : {}),
      });

      if (isDevelopment) {
        console.warn("[barcode-scanner] camera start failed", error);
      }

      stopScanner();
    }
  }, [onDetected, stopScanner, updateDebugInfo]);

  useEffect(() => {
    let permissionStatus: PermissionStatus | null = null;
    let isMounted = true;

    async function initializeScanner() {
      const permissionState = await readCameraPermissionState();

      if (!isMounted) {
        return;
      }

      updateDebugInfo({ permissionState });

      if (!navigator.mediaDevices?.getUserMedia) {
        setScannerState("unsupported");
        return;
      }

      setScannerState("idle");
      void startScanner();
    }

    async function watchPermissionState() {
      permissionStatus = await readCameraPermissionStatus();
      permissionStatus?.addEventListener("change", handlePermissionChange);
    }

    function handlePermissionChange() {
      if (permissionStatus) {
        updateDebugInfo({ permissionState: permissionStatus.state });
      }
    }

    void watchPermissionState();
    void initializeScanner();

    return () => {
      isMounted = false;
      permissionStatus?.removeEventListener("change", handlePermissionChange);
      stopScanner();
    };
  }, [startScanner, stopScanner, updateDebugInfo]);

  function handleStop() {
    stopScanner();
    setScannerState("stopped");
    updateDebugInfo({ lastDecodeMessage: "Scanner stopped" });
  }

  const isLoading = scannerState === "checking" || scannerState === "starting";
  const stateLabel = getScannerStateLabel(scannerState);

  return (
    <section className="overflow-hidden rounded-lg border bg-black shadow-soft">
      <div className="relative min-h-[520px] bg-black sm:min-h-[620px]">
        <video
          aria-label="Barcode camera preview"
          autoPlay
          className="h-full min-h-[520px] w-full object-cover sm:min-h-[620px]"
          muted
          playsInline
          ref={videoRef}
        />
        <ScannerOverlay
          isLoading={isLoading}
          isSuccess={scannerState === "success"}
          stateLabel={stateLabel}
        />
      </div>

      <div className="space-y-4 bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Badge>{stateLabel}</Badge>
              {detectedBarcode ? (
                <span className="text-sm text-muted-foreground">
                  Detected {detectedBarcode}
                </span>
              ) : null}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Camera frames stay on this device. Only the decoded barcode is sent to the app server for product lookup.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {scannerState === "scanning" || scannerState === "starting" ? (
              <Button onClick={handleStop} type="button" variant="outline">
                <CircleStop aria-hidden="true" className="h-4 w-4" />
                Stop
              </Button>
            ) : null}
            <Button onClick={startScanner} type="button" variant={scannerState === "scanning" ? "outline" : "primary"}>
              {scannerState === "success" || scannerState === "scanning" ? (
                <RotateCcw aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Camera aria-hidden="true" className="h-4 w-4" />
              )}
              {scannerState === "scanning" ? "Restart scanner" : scannerState === "success" ? "Scan again" : "Start camera"}
            </Button>
          </div>
        </div>

        {errorMessage ? (
          <div className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
            {errorMessage}
          </div>
        ) : null}

        {isDevelopment ? (
          <ScannerDebugPanel scannerState={scannerState} debugInfo={debugInfo} />
        ) : null}
      </div>
    </section>
  );
}

function handleDecodeCallback({
  controls,
  error,
  onDetected,
  resultText,
  setScannerState,
  sessionId,
  sessionIdRef,
  stopScanner,
  updateDebugInfo,
}: {
  controls: IScannerControls;
  error: unknown;
  onDetected: (barcode: string) => void;
  resultText?: string;
  setScannerState: (state: ScannerState) => void;
  sessionId: number;
  sessionIdRef: MutableRefObject<number>;
  stopScanner: () => void;
  updateDebugInfo: (nextInfo: Partial<ScannerDebugInfo>) => void;
}) {
  if (sessionIdRef.current !== sessionId) {
    return;
  }

  decodeAttemptTracker.count += 1;

  if (resultText) {
    const barcode = normalizeBarcode(resultText);

    if (!barcode || decodeAttemptTracker.lastDetectedBarcode === barcode) {
      return;
    }

    decodeAttemptTracker.lastDetectedBarcode = barcode;
    decodeAttemptTracker.successfulDetections += 1;
    controls.stop();
    setScannerState("success");
    updateDebugInfo({
      decodeAttemptCount: decodeAttemptTracker.count,
      lastDecodeMessage: "Barcode decoded",
      lastDetectedBarcode: barcode,
      successfulDetections: decodeAttemptTracker.successfulDetections,
    });
    stopScanner();
    onDetected(barcode);
    return;
  }

  const errorName = getErrorName(error);

  if (decodeAttemptTracker.count % 20 === 0 || errorName !== "NotFoundException") {
    updateDebugInfo({
      decodeAttemptCount: decodeAttemptTracker.count,
      lastDecodeMessage:
        errorName === "NotFoundException"
          ? `No barcode found in frame (${decodeAttemptTracker.count} attempts)`
          : `${errorName || "Decode attempt failed"} (${decodeAttemptTracker.count} attempts)`,
    });
  }

  logDecodeErrorOnce(error);
}

const decodeAttemptTracker = {
  count: 0,
  lastDetectedBarcode: "",
  loggedMessages: new Set<string>(),
  successfulDetections: 0,
};

function logDecodeErrorOnce(error: unknown) {
  if (!isDevelopment) {
    return;
  }

  const errorName = getErrorName(error);

  if (!errorName || errorName === "NotFoundException") {
    return;
  }

  if (decodeAttemptTracker.loggedMessages.has(errorName)) {
    return;
  }

  decodeAttemptTracker.loggedMessages.add(errorName);
  console.debug("[barcode-scanner] decode callback error", error);
}

async function getPreferredCamera() {
  const permissionStream = await navigator.mediaDevices.getUserMedia(
    getEnvironmentCameraConstraints(),
  );
  permissionStream.getTracks().forEach((track) => track.stop());

  const devices = await BrowserCodeReader.listVideoInputDevices();

  if (devices.length === 0) {
    throw new DOMException("No camera found", "NotFoundError");
  }

  const labelledDevices = devices.filter((device) => device.label.trim().length > 0);
  const preferredDevice =
    labelledDevices.find((device) => /back|rear|environment|world|wide|triple/i.test(device.label)) ??
    labelledDevices.find((device) => !/front|facetime|user/i.test(device.label));

  return {
    availableCameraCount: devices.length,
    deviceId: preferredDevice?.deviceId,
    label:
      preferredDevice?.label ||
      (devices.length > 1 ? "Environment camera constraint" : devices[0]?.label || "Default camera"),
  };
}

function getEnvironmentCameraConstraints(): MediaStreamConstraints {
  return {
    audio: false,
    video: {
      facingMode: { ideal: "environment" },
      height: { ideal: 1080 },
      width: { ideal: 1920 },
    },
  };
}

async function readCameraPermissionStatus() {
  if (!navigator.permissions?.query) {
    return null;
  }

  try {
    return await navigator.permissions.query({ name: "camera" as PermissionName });
  } catch {
    return null;
  }
}

async function readCameraPermissionState(): Promise<CameraPermissionState> {
  const status = await readCameraPermissionStatus();
  return status?.state ?? "unknown";
}

function updateSelectedDeviceFromVideo(
  video: HTMLVideoElement | null,
  updateDebugInfo: (nextInfo: Partial<ScannerDebugInfo>) => void,
) {
  const stream = video?.srcObject;

  if (!(stream instanceof MediaStream)) {
    return;
  }

  const track = stream.getVideoTracks()[0];
  const settings = track?.getSettings();

  updateDebugInfo({
    selectedDeviceLabel: track?.label || settings?.deviceId || "Active camera",
  });
}

function getErrorName(error: unknown) {
  if (!error) {
    return "";
  }

  if (typeof error === "object" && "name" in error && typeof error.name === "string") {
    return error.name;
  }

  return error instanceof Error ? error.name : "";
}

function ScannerDebugPanel({
  debugInfo,
  scannerState,
}: {
  debugInfo: ScannerDebugInfo;
  scannerState: ScannerState;
}) {
  return (
    <div className="rounded-md border bg-background p-3 text-xs text-muted-foreground">
      <p className="mb-2 font-medium text-foreground">Scanner debug</p>
      <dl className="grid gap-2 sm:grid-cols-2">
        <DebugItem label="Permission" value={debugInfo.permissionState} />
        <DebugItem label="Status" value={scannerState} />
        <DebugItem label="Camera" value={debugInfo.selectedDeviceLabel || "Unknown"} />
        <DebugItem label="Cameras found" value={String(debugInfo.availableCameraCount)} />
        <DebugItem label="Last decode" value={debugInfo.lastDecodeMessage} />
        <DebugItem label="Last barcode" value={debugInfo.lastDetectedBarcode || "None"} />
        <DebugItem label="Decode attempts" value={String(debugInfo.decodeAttemptCount)} />
        <DebugItem label="Successful detections" value={String(debugInfo.successfulDetections)} />
      </dl>
    </div>
  );
}

function DebugItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-medium text-foreground">{label}</dt>
      <dd className="break-words">{value}</dd>
    </div>
  );
}

function getScannerStateLabel(state: ScannerState) {
  switch (state) {
    case "checking":
      return "Checking camera";
    case "idle":
      return "Ready";
    case "starting":
      return "Starting camera";
    case "scanning":
      return "Scanning";
    case "success":
      return "Barcode detected";
    case "stopped":
      return "Stopped";
    case "permission-denied":
      return "Permission denied";
    case "no-camera":
      return "No camera found";
    case "unsupported":
      return "Unsupported browser";
    case "error":
      return "Scanner error";
  }
}

function mapCameraError(error: unknown): {
  state: ScannerState;
  message: string;
} {
  const name = error instanceof DOMException ? error.name : getErrorName(error);

  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return {
      state: "permission-denied",
      message: "Camera permission was denied. You can enable it in browser settings or use manual entry.",
    };
  }

  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return {
      state: "no-camera",
      message: "No camera was found on this device. Manual barcode entry is still available.",
    };
  }

  if (name === "OverconstrainedError" || name === "ConstraintNotSatisfiedError") {
    return {
      state: "error",
      message: "The requested rear camera constraints are not available on this device.",
    };
  }

  if (name === "NotReadableError" || name === "TrackStartError") {
    return {
      state: "error",
      message: "The camera is already in use or could not be started.",
    };
  }

  return {
    state: "error",
    message: "The barcode scanner could not start in this browser.",
  };
}
