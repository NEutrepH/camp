// Lecteur de codes-barres (chargé seulement quand on ouvre le scanner) : ZXing en JavaScript,
// parce que Safari sur iPhone n'a pas de détecteur de codes-barres intégré.
import { BrowserMultiFormatReader } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";

type Stop = () => void;

async function start(video: HTMLVideoElement, onCode: (code: string) => void): Promise<Stop> {
  const native = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => { detect(v: HTMLVideoElement): Promise<{ rawValue: string }[]> } }).BarcodeDetector;
  if (native) {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
    video.srcObject = stream;
    await video.play();
    const det = new native({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] });
    let alive = true;
    const loop = async () => {
      if (!alive) return;
      try {
        const res = await det.detect(video);
        if (res[0]?.rawValue) {
          alive = false;
          stream.getTracks().forEach((t) => t.stop());
          onCode(res[0].rawValue);
          return;
        }
      } catch {
        /* image pas prête */
      }
      setTimeout(loop, 160);
    };
    void loop();
    return () => {
      alive = false;
      stream.getTracks().forEach((t) => t.stop());
    };
  }
  const hints = new Map();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]);
  hints.set(DecodeHintType.TRY_HARDER, true);
  const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 120 });
  const controls = await reader.decodeFromConstraints(
    { video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
    video,
    (result, _err, ctl) => {
      if (result) {
        ctl.stop();
        onCode(result.getText());
      }
    },
  );
  return () => controls.stop();
}

(window as unknown as { CampScanner: unknown }).CampScanner = { start };
