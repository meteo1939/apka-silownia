import { useEffect, useRef, useState } from 'react';
import { Barcode, Camera, Check, Keyboard, LoaderCircle, ScanLine, X } from 'lucide-react';
import { Modal } from './Modal';
import { useTranslation } from '../lib/translations';
import type { Macros } from '../lib/nutrition';

interface DetectedBarcode {
  rawValue: string;
}

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<DetectedBarcode[]>;
}

type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorLike;

interface BarcodeProduct {
  code: string;
  name: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
}

interface BarcodeScannerProps {
  open: boolean;
  onClose: () => void;
  onAdd: (name: string, calories: number, macros: Macros) => Promise<void>;
}

const round1 = (value: number) => Math.round(value * 10) / 10;

const lookupProduct = async (code: string): Promise<BarcodeProduct> => {
  const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`);
  if (!response.ok) throw new Error('barcode_lookup_failed');
  const payload = await response.json() as {
    status?: number;
    product?: {
      product_name?: string;
      product_name_pl?: string;
      generic_name?: string;
      nutriments?: Record<string, unknown>;
    };
  };
  if (payload.status !== 1 || !payload.product) throw new Error('product_not_found');
  const product = payload.product;
  const nutrients = product.nutriments ?? {};
  const calories = Number(nutrients['energy-kcal_100g'] ?? 0);
  if (!Number.isFinite(calories) || calories <= 0) throw new Error('no_nutrition');
  return {
    code,
    name: product.product_name_pl || product.product_name || product.generic_name || `Produkt ${code}`,
    caloriesPer100g: calories,
    proteinPer100g: Number(nutrients.proteins_100g ?? 0) || 0,
    carbsPer100g: Number(nutrients.carbohydrates_100g ?? 0) || 0,
    fatPer100g: Number(nutrients.fat_100g ?? 0) || 0,
  };
};

export const BarcodeScanner = ({ open, onClose, onAdd }: BarcodeScannerProps) => {
  const { lang } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<BarcodeDetectorLike | null>(null);
  const timerRef = useRef<number | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [product, setProduct] = useState<BarcodeProduct | null>(null);
  const [grams, setGrams] = useState('100');

  const scannerSupported = typeof window !== 'undefined'
    && 'BarcodeDetector' in window
    && Boolean(navigator.mediaDevices?.getUserMedia);

  const stopCamera = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  };

  const close = () => {
    stopCamera();
    setProduct(null);
    setError(null);
    setManualCode('');
    setGrams('100');
    onClose();
  };

  useEffect(() => {
    if (!open) stopCamera();
    return () => stopCamera();
  }, [open]);

  const handleCode = async (code: string) => {
    const clean = code.replace(/\D/g, '');
    if (clean.length < 8) {
      setError(lang === 'pl' ? 'Kod kreskowy musi mieć co najmniej 8 cyfr.' : 'A barcode must have at least 8 digits.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const found = await lookupProduct(clean);
      stopCamera();
      setProduct(found);
      setManualCode(clean);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setError(message === 'product_not_found'
        ? (lang === 'pl' ? 'Nie znaleziono produktu w Open Food Facts.' : 'Product not found in Open Food Facts.')
        : message === 'no_nutrition'
          ? (lang === 'pl' ? 'Ten produkt nie ma danych kalorycznych.' : 'This product has no calorie data.')
          : (lang === 'pl' ? 'Nie udało się pobrać produktu. Spróbuj ręcznie.' : 'Could not load the product. Try manually.'));
    } finally {
      setBusy(false);
    }
  };

  const startCamera = async () => {
    setError(null);
    const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      setError(lang === 'pl' ? 'Ta przeglądarka nie obsługuje skanowania kamerą. Wpisz kod ręcznie.' : 'This browser does not support camera scanning. Enter the code manually.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOn(true);
      await new Promise<void>(resolve => {
        window.requestAnimationFrame(() => resolve());
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      detectorRef.current = new Detector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'] });
      timerRef.current = window.setInterval(async () => {
        if (!videoRef.current || !detectorRef.current || busy) return;
        try {
          const codes = await detectorRef.current.detect(videoRef.current);
          if (codes.length > 0) {
            const value = codes[0].rawValue;
            stopCamera();
            await handleCode(value);
          }
        } catch {
          // Keep scanning; transient detector errors are common.
        }
      }, 700);
    } catch {
      setError(lang === 'pl' ? 'Brak dostępu do kamery. Wpisz kod ręcznie.' : 'Camera access denied. Enter the code manually.');
    }
  };

  const addProduct = async () => {
    if (!product) return;
    const amount = Math.max(1, Math.min(2000, Number(grams) || 100));
    const factor = amount / 100;
    const macros: Macros = {
      protein: round1(product.proteinPer100g * factor),
      carbs: round1(product.carbsPer100g * factor),
      fat: round1(product.fatPer100g * factor),
    };
    await onAdd(`${product.name} (${amount}g)`, Math.round(product.caloriesPer100g * factor), macros);
    close();
  };

  return (
    <Modal open={open} onClose={close} label={lang === 'pl' ? 'Skaner kodów kreskowych' : 'Barcode scanner'} cardStyle={{ padding: 20, width: '100%', maxWidth: 460 }}>
      <div className="barcode-head">
        <div>
          <span className="eyebrow">{lang === 'pl' ? 'Szybkie dodawanie' : 'Quick add'}</span>
          <h3>{lang === 'pl' ? 'Skanuj produkt' : 'Scan a product'}</h3>
        </div>
        <button type="button" className="barcode-close" onClick={close} aria-label={lang === 'pl' ? 'Zamknij' : 'Close'}>
          <X size={17} />
        </button>
      </div>

      {!product ? (
        <>
          <p className="barcode-desc">
            {lang === 'pl'
              ? 'Użyj kamery lub wpisz kod EAN. Produkt pobierzemy z Open Food Facts.'
              : 'Use the camera or enter an EAN code. We load the product from Open Food Facts.'}
          </p>

          {cameraOn ? (
            <div className="barcode-camera">
              <video ref={videoRef} muted playsInline />
              <div className="barcode-scan-frame" />
              <button type="button" className="barcode-stop" onClick={stopCamera}>
                <X size={14} /> {lang === 'pl' ? 'Zatrzymaj kamerę' : 'Stop camera'}
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn-primary barcode-camera-btn" onClick={() => void startCamera()}>
              <Camera size={16} /> {lang === 'pl' ? 'Uruchom kamerę' : 'Open camera'}
            </button>
          )}

          <div className="barcode-manual">
            <span className="eyebrow"><Keyboard size={12} /> {lang === 'pl' ? 'Ręcznie' : 'Manual'}</span>
            <div className="barcode-manual-row">
              <div className="barcode-input-wrap">
                <Barcode size={16} />
                <input
                  className="input-field"
                  inputMode="numeric"
                  value={manualCode}
                  onChange={event => setManualCode(event.target.value)}
                  placeholder={lang === 'pl' ? 'Kod EAN, np. 590...' : 'EAN code, e.g. 590...'}
                  onKeyDown={event => event.key === 'Enter' && void handleCode(manualCode)}
                />
              </div>
              <button type="button" className="btn btn-secondary" disabled={busy || manualCode.length < 8} onClick={() => void handleCode(manualCode)}>
                {busy ? <LoaderCircle size={15} className="arena-spin" /> : <ScanLine size={15} />}
                {lang === 'pl' ? 'Szukaj' : 'Lookup'}
              </button>
            </div>
          </div>

          {!scannerSupported && (
            <p className="barcode-hint">
              {lang === 'pl'
                ? 'Kamera nie jest dostępna w tej przeglądarce — wpisz kod ręcznie.'
                : 'Camera is not available in this browser — enter the code manually.'}
            </p>
          )}
          {error && <p className="barcode-error" role="alert">{error}</p>}
        </>
      ) : (
        <div className="barcode-product">
          <div className="barcode-product-head">
            <span className="barcode-product-icon"><Check size={18} /></span>
            <div>
              <span className="eyebrow">{lang === 'pl' ? 'Znaleziono produkt' : 'Product found'}</span>
              <strong>{product.name}</strong>
              <span>EAN {product.code}</span>
            </div>
          </div>
          <div className="barcode-macros">
            <span><strong>{Math.round(product.caloriesPer100g)}</strong> kcal / 100 g</span>
            <span>B {product.proteinPer100g} g</span>
            <span>W {product.carbsPer100g} g</span>
            <span>T {product.fatPer100g} g</span>
          </div>
          <label className="barcode-grams">
            <span>{lang === 'pl' ? 'Ile gramów?' : 'How many grams?'}</span>
            <input className="input-field" type="number" inputMode="decimal" min={1} max={2000} value={grams} onChange={event => setGrams(event.target.value)} />
          </label>
          <div className="barcode-product-actions">
            <button type="button" className="btn btn-secondary" onClick={() => { setProduct(null); setManualCode(''); }}>
              {lang === 'pl' ? 'Skanuj ponownie' : 'Scan again'}
            </button>
            <button type="button" className="btn btn-primary" onClick={() => void addProduct()}>
              <PlusIcon /> {lang === 'pl' ? 'Dodaj posiłek' : 'Add meal'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};

const PlusIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
);
