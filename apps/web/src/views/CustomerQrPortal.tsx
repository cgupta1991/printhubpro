import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  ShieldCheck,
  QrCode,
  Loader2,
  RefreshCw,
  Smartphone,
  Monitor,
  Sparkles,
  ExternalLink,
  Wand2,
  Sliders,
  Undo2,
  Check,
  Camera,
  CreditCard,
  Volume2,
  Copy,
  ChevronRight,
  BookOpen,
  ArrowRight,
  Printer,
  Sparkle,
  Eye,
  Building2,
  Store,
  Lock,
  AlertCircle,
  AlertTriangle,
  AlertOctagon,
  Maximize2,
  Crop,
} from 'lucide-react';
import {
  autoCropImageFile,
  loadHtmlImage,
  processImageWithStats,
  stampJpeg300Dpi,
} from '../utils/canvasPrintUtils';
import {
  ImageFixStudioModal,
  ImageEnhancementSettings,
} from '../components/ImageFixStudioModal';
import { IdCardMergerModal } from '../components/IdCardMergerModal';
import { PassportPhotoModal } from '../components/PassportPhotoModal';
import { DocumentSheetPreviewModal } from '../components/DocumentSheetPreviewModal';
import { SarkariFormsModal, SarkariFormTemplate } from '../components/SarkariFormsModal';
import {
  AutoAdjustPrintOutModal,
  AutoAdjustedPrintOutResult,
} from '../components/AutoAdjustPrintOutModal';

interface CustomerQrPortalProps {
  lang: 'en' | 'hi';
  shopCode?: string;
}

interface UploadedFileItem {
  id: string;
  fileId: string;
  name: string;
  pages: number;
  totalPages: number;
  pageRangeMode: 'ALL' | 'CUSTOM' | 'ODD' | 'EVEN';
  customRange: string;
  nUp: 1 | 2;
  copies: number;
  color: 'BW' | 'COLOR';
  duplex: boolean;
  paperSize: string;
  binding: string;
  lamination?: boolean;
  serviceType?: 'DOCUMENT' | 'ID_2_IN_1' | 'PASSPORT_SHEET' | 'PRINT_OUT' | 'SARKARI_FORM';
  itemTotal?: number;
  isImage?: boolean;
  previewUrl?: string;
  originalPreviewUrl?: string;
  originalFile?: File;
  autoCropped?: boolean;
  removedAreaPercent?: number;
  isEnhanced?: boolean;
  enhancementDetails?: string;
  isIdCard2in1?: boolean;
  isPassportSheet?: boolean;
  isAutoAdjusted?: boolean;
  smartAnalysis?: {
    bwPages: number;
    colorPages: number;
    blankPages: number;
    recommendedPaperSavings: number;
    estimatedPrintTimeSeconds: number;
  };
}

// Helper to calculate effective pages based on mode and custom range
function calculateSelectedPages(
  mode: 'ALL' | 'CUSTOM' | 'ODD' | 'EVEN',
  totalPages: number,
  customRangeStr?: string
): number {
  if (totalPages <= 1) return 1;
  if (mode === 'ALL') return totalPages;
  if (mode === 'ODD') return Math.ceil(totalPages / 2);
  if (mode === 'EVEN') return Math.floor(totalPages / 2);
  if (mode === 'CUSTOM' && customRangeStr) {
    const pages = new Set<number>();
    const parts = customRangeStr.split(',').map((s) => s.trim());
    for (const p of parts) {
      if (p.includes('-')) {
        const [startStr, endStr] = p.split('-').map((s) => parseInt(s.trim()));
        const start = Math.max(1, startStr || 1);
        const end = Math.min(totalPages, endStr || totalPages);
        for (let i = start; i <= end; i++) pages.add(i);
      } else {
        const num = parseInt(p);
        if (!isNaN(num) && num >= 1 && num <= totalPages) pages.add(num);
      }
    }
    return pages.size > 0 ? pages.size : totalPages;
  }
  return totalPages;
}

// Web Audio API Synthesizer Chime Ding (No external audio file needed!)
function playOrderReadyDing() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    // First bell note: C5 (523.25 Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(523.25, now);
    gain1.gain.setValueAtTime(0.35, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.9);

    // Second harmonious bell note: E5 (659.25 Hz) slightly delayed
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(659.25, now + 0.16);
    gain2.gain.setValueAtTime(0.4, now + 0.16);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.16);
    osc2.stop(now + 1.2);

    // Haptic vibration on mobile
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([200, 100, 300]);
    }
  } catch (_) {}
}

export const CustomerQrPortal: React.FC<CustomerQrPortalProps> = ({ lang, shopCode: propShopCode }) => {
  const urlParams = new URLSearchParams(window.location.search);
  const rawShopCode = urlParams.get('shop') || urlParams.get('code') || propShopCode;
  const targetShopCode = (rawShopCode || '').toUpperCase();

  const [shopInfo, setShopInfo] = useState<{
    shopName: string;
    shopCode: string;
    branchId: string;
    shopId: string;
    upiId?: string;
    isShopOpen?: boolean;
    isExpired?: boolean;
    expireMessage?: string;
    paperInkStatus?: 'all_good' | 'low_ink' | 'no_paper';
    rateCard?: Record<string, number>;
  } | null>(null);

  const [files, setFiles] = useState<UploadedFileItem[]>([]);
  const [defaultDocDuplex, setDefaultDocDuplex] = useState<boolean>(false);
  const [autoCropOnUpload, setAutoCropOnUpload] = useState<boolean>(true);

  const [paymentMethod, setPaymentMethod] = useState<'COUNTER_CASH' | 'UPI_ONLINE'>('UPI_ONLINE');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState<any | null>(null);
  const [liveOrderStatus, setLiveOrderStatus] = useState<string>('QUEUED');
  const [quoteSummary, setQuoteSummary] = useState<any>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

  // Photo & Document Image Studio Fix States
  const [editingFile, setEditingFile] = useState<UploadedFileItem | null>(null);
  const [isFixModalOpen, setIsFixModalOpen] = useState(false);
  const [fixingFileId, setFixingFileId] = useState<string | null>(null);

  // Advanced Feature Modals
  const [isIdMergerOpen, setIsIdMergerOpen] = useState(false);
  const [isPassportModalOpen, setIsPassportModalOpen] = useState(false);
  const [isSarkariModalOpen, setIsSarkariModalOpen] = useState(false);
  const [isPrintOutModalOpen, setIsPrintOutModalOpen] = useState(false);
  const [previewSheetFile, setPreviewSheetFile] = useState<UploadedFileItem | null>(null);

  // Ref to track previous status so audio ding rings only on transition to ready
  const prevStatusRef = useRef<string>('QUEUED');

  // Fetch shop profile & open/closed status dynamically with live polling
  const fetchShopDetails = useCallback(() => {
    if (!targetShopCode) return;
    fetch(`/api/v1/public/qr/${encodeURIComponent(targetShopCode)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          const isExp = Boolean(data.data.isExpired);
          const isOpen = data.data.isShopOpen !== false && data.data.isActive !== false && !isExp;
          setShopInfo((prev) => ({
            shopName: data.data.shopName,
            shopCode: data.data.shopCode,
            shopId: data.data.shopId,
            branchId: data.data.branches?.[0]?.id || prev?.branchId || '',
            upiId: data.data.upiId || `${data.data.shopCode.toLowerCase()}@upi`,
            isShopOpen: isOpen,
            isExpired: isExp,
            expireMessage: data.data.expireMessage,
            paperInkStatus: data.data.paperInkStatus || 'all_good',
            rateCard: data.data.rateCard || prev?.rateCard,
          }));
        }
      })
      .catch(() => {
        // Fallback demo data if never loaded
        setShopInfo((prev) => {
          if (prev) return prev;
          return {
            shopName: targetShopCode === 'CHAN-12' ? 'Chandan Cyber Cafe' : 'Print Shop',
            shopCode: targetShopCode,
            shopId: 'shop-active',
            branchId: 'branch-active',
            upiId: `${targetShopCode.toLowerCase()}@upi`,
            isShopOpen: true,
          };
        });
      });
  }, [targetShopCode]);

  useEffect(() => {
    fetchShopDetails();
    const interval = setInterval(fetchShopDetails, 4000);
    return () => clearInterval(interval);
  }, [fetchShopDetails]);

  // Calculate live server quote when items or settings change
  useEffect(() => {
    if (!shopInfo?.branchId || files.length === 0) return;

    fetch('/api/v1/public/quotes/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        branchId: shopInfo.branchId,
        items: files.map((f) => ({
          fileId: f.fileId,
          originalName: f.name,
          pageCount: f.pages,
          copies: f.copies,
          colorMode: f.color,
          duplex: f.duplex,
          paperSize: f.paperSize,
          binding: f.binding,
          lamination: Boolean(f.lamination),
          serviceType: f.serviceType || 'DOCUMENT',
        })),
      }),
    })
      .then((res) => res.json())
      .then((resData) => {
        if (resData.success) {
          setQuoteSummary(resData.data);
        }
      })
      .catch(() => {});
  }, [files, shopInfo?.branchId]);

  // Polling order tracking status when order is submitted
  useEffect(() => {
    if (!submittedOrder?.trackingCode) return;

    const interval = setInterval(() => {
      fetch(`/api/v1/public/orders/track/${submittedOrder.trackingCode}`)
        .then((res) => res.json())
        .then((resData) => {
          if (resData.success && resData.data) {
            const newStatus = resData.data.status;
            const newPayStatus = resData.data.paymentStatus;
            // Play chime ding on transition to ready/completed or newly paid UPI
            if (
              ((newStatus === 'READY_FOR_PICKUP' || newStatus === 'COMPLETED') &&
                prevStatusRef.current !== 'READY_FOR_PICKUP' &&
                prevStatusRef.current !== 'COMPLETED') ||
              (submittedOrder.paymentStatus !== 'PAID' && newPayStatus === 'PAID')
            ) {
              playOrderReadyDing();
            }
            prevStatusRef.current = newStatus;
            setLiveOrderStatus(newStatus);
            setSubmittedOrder((prev: any) =>
              prev && (prev.status !== newStatus || prev.paymentStatus !== newPayStatus)
                ? { ...prev, status: newStatus, paymentStatus: newPayStatus }
                : prev
            );
          }
        })
        .catch(() => {});
    }, 2500);

    return () => clearInterval(interval);
  }, [submittedOrder?.trackingCode, submittedOrder?.paymentStatus]);

  // Standard File Upload Handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (shopInfo?.isShopOpen === false) {
      alert(
        lang === 'hi'
          ? 'दुकान अभी बंद है। फाइल अपलोड एवं प्रिंट ऑर्डर्स अस्थायी रूप से रोक दिए गए हैं।'
          : 'Shop is currently closed. Customer file uploads and print orders are paused.'
      );
      return;
    }
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    setIsUploading(true);
    const newItems: UploadedFileItem[] = [];

    for (let i = 0; i < selectedFiles.length; i++) {
      const rawFile = selectedFiles[i];
      const isImage = rawFile.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|bmp|gif)$/i.test(rawFile.name);

      let uploadFile = rawFile;
      let previewUrl = isImage ? URL.createObjectURL(rawFile) : undefined;
      let originalPreviewUrl = previewUrl;
      let autoCropped = false;
      let autoEnhanced = false;
      let removedAreaPercent = 0;

      if (isImage && autoCropOnUpload) {
        const cropRes = await autoCropImageFile(rawFile);
        uploadFile = cropRes.file;
        previewUrl = cropRes.previewUrl;
        originalPreviewUrl = cropRes.originalPreviewUrl;
        autoCropped = cropRes.cropped && cropRes.removedAreaPercent > 0;
        autoEnhanced = Boolean(cropRes.enhanced);
        removedAreaPercent = cropRes.removedAreaPercent;
      }

      const formData = new FormData();
      formData.append('file', uploadFile);

      try {
        const uploadUrl = targetShopCode
          ? `/api/v1/public/upload?shopCode=${encodeURIComponent(targetShopCode)}`
          : '/api/v1/public/upload';
        const response = await fetch(uploadUrl, {
          method: 'POST',
          body: formData,
        });
        const resData = await response.json();

        let smartAnalysis = undefined;
        try {
          const smartRes = await fetch('/api/v1/public/analyze-document', {
            method: 'POST',
            body: formData,
          });
          const sJson = await smartRes.json();
          if (sJson.success && sJson.data) {
            smartAnalysis = sJson.data;
          }
        } catch (_) {}

        if (resData.success) {
          const totalP = resData.data.pageCount || 1;
          newItems.push({
            id: `upl-${Date.now()}-${i}`,
            fileId: resData.data.fileId,
            name: rawFile.name,
            pages: totalP,
            totalPages: totalP,
            pageRangeMode: 'ALL',
            customRange: `1-${totalP}`,
            nUp: 1,
            copies: 1,
            color: smartAnalysis && smartAnalysis.colorPages > 0 ? 'COLOR' : 'BW',
            duplex: defaultDocDuplex,
            paperSize: 'A4',
            binding: 'NONE',
            lamination: false,
            serviceType: 'DOCUMENT',
            smartAnalysis,
            isImage,
            previewUrl,
            originalPreviewUrl,
            originalFile: isImage ? rawFile : undefined,
            autoCropped,
            removedAreaPercent,
            isEnhanced: autoCropped || autoEnhanced,
            enhancementDetails: autoCropped
              ? lang === 'hi'
                ? `✂️ ऑटो-क्रॉप (-${removedAreaPercent}% बैकग्राउंड हटाया गया)${autoEnhanced ? ' • ✨ स्कैन क्लियर' : ''}`
                : `✂️ Auto-Cropped (-${removedAreaPercent}% background removed)${autoEnhanced ? ' • ✨ Scan Enhanced' : ''}`
              : autoEnhanced
              ? lang === 'hi'
                ? '✨ ऑटो-क्लीन डॉक्यूमेंट स्कैन'
                : '✨ Auto-Cleaned Document Scan'
              : undefined,
          });
        }
      } catch (err) {
        newItems.push({
          id: `upl-${Date.now()}-${i}`,
          fileId: `file_${Date.now()}`,
          name: rawFile.name,
          pages: 1,
          totalPages: 1,
          pageRangeMode: 'ALL',
          customRange: '1',
          nUp: 1,
          copies: 1,
          color: 'BW',
          duplex: defaultDocDuplex,
          paperSize: 'A4',
          binding: 'NONE',
          lamination: false,
          serviceType: 'DOCUMENT',
          isImage,
          previewUrl,
          originalPreviewUrl,
          originalFile: isImage ? rawFile : undefined,
          autoCropped,
          removedAreaPercent,
        });
      }
    }

    setFiles((prev) => [...prev, ...newItems]);
    setIsUploading(false);
  };

  // Add 2-in-1 ID Card from IdCardMergerModal (Exact CR-80 85.6 x 53.98 mm)
  const handleAddMergedIdCard = async (
    file: File,
    previewUrl: string,
    selectedPaperSize: string = 'A4',
    colorMode: 'BW' | 'COLOR' = 'BW'
  ) => {
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/v1/public/upload', {
        method: 'POST',
        body: formData,
      });
      const resData = await response.json();
      const fileId = resData.success ? resData.data.fileId : `file_id_${Date.now()}`;

      setFiles((prev) => [
        ...prev,
        {
          id: `id2in1-${Date.now()}`,
          fileId,
          name: file.name,
          pages: 1,
          totalPages: 1,
          pageRangeMode: 'ALL',
          customRange: '1',
          nUp: 1,
          copies: 1,
          color: colorMode,
          duplex: false,
          paperSize: selectedPaperSize,
          binding: 'NONE',
          lamination: false,
          serviceType: 'ID_2_IN_1',
          isImage: true,
          isIdCard2in1: true,
          isEnhanced: true,
          enhancementDetails:
            lang === 'hi'
              ? `🪪 आधार/पैन 2-इन-1 (${selectedPaperSize} • असली साइज 85.6×54mm)`
              : `🪪 ID Card 2-in-1 (${selectedPaperSize} • Exact 85.6×54mm CR-80)`,
          previewUrl,
          originalPreviewUrl: previewUrl,
        },
      ]);
    } catch {
      setFiles((prev) => [
        ...prev,
        {
          id: `id2in1-${Date.now()}`,
          fileId: `file_id_${Date.now()}`,
          name: file.name,
          pages: 1,
          totalPages: 1,
          pageRangeMode: 'ALL',
          customRange: '1',
          nUp: 1,
          copies: 1,
          color: colorMode,
          duplex: false,
          paperSize: selectedPaperSize,
          binding: 'NONE',
          lamination: false,
          serviceType: 'ID_2_IN_1',
          isImage: true,
          isIdCard2in1: true,
          isEnhanced: true,
          enhancementDetails: 'ID Card 2-in-1 (85.6×54mm CR-80)',
          previewUrl,
          originalPreviewUrl: previewUrl,
        },
      ]);
    } finally {
      setIsUploading(false);
    }
  };

  // Add Print Out (Any File) Auto-Adjusted Item
  const handleAddAutoAdjustedPrintOut = async (result: AutoAdjustedPrintOutResult) => {
    setIsUploading(true);
    let finalFileId = result.fileId;

    if (!finalFileId) {
      const fd = new FormData();
      fd.append('file', result.file);
      try {
        const uploadUrl = targetShopCode
          ? `/api/v1/public/upload?shopCode=${encodeURIComponent(targetShopCode)}`
          : '/api/v1/public/upload';
        const response = await fetch(uploadUrl, { method: 'POST', body: fd });
        const resData = await response.json();
        if (resData.success && resData.data?.fileId) {
          finalFileId = resData.data.fileId;
        }
      } catch {}
    }

    setFiles((prev) => [
      ...prev,
      {
        id: `printout-${Date.now()}`,
        fileId: finalFileId || `file_po_${Date.now()}`,
        name: result.originalName,
        pages: result.pageCount,
        totalPages: result.pageCount,
        pageRangeMode: 'ALL',
        customRange: `1-${result.pageCount}`,
        nUp: 1,
        copies: result.copies,
        color: result.colorMode,
        duplex: result.duplex,
        paperSize: result.paperSize,
        binding: 'NONE',
        lamination: result.lamination,
        serviceType: 'PRINT_OUT',
        isImage: result.isImage,
        isAutoAdjusted: true,
        isEnhanced: true,
        enhancementDetails: result.enhancementDetails,
        previewUrl: result.previewUrl,
        originalPreviewUrl: result.previewUrl,
      },
    ]);
    setIsUploading(false);
  };

  // Add Passport Photo Sheet from PassportPhotoModal
  const handleAddPassportSheet = async (
    file: File,
    previewUrl: string,
    layoutCount: number,
    selectedPaperSize: string = 'PHOTO_4X6',
    photoSizeLabel: string = '2×2 Inch'
  ) => {
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    const detailLabel =
      lang === 'hi'
        ? `📸 ${layoutCount} × ${photoSizeLabel} पासपोर्ट फोटो (${selectedPaperSize})`
        : `📸 ${layoutCount} × ${photoSizeLabel} Passport Photos (${selectedPaperSize})`;

    try {
      const response = await fetch('/api/v1/public/upload', {
        method: 'POST',
        body: formData,
      });
      const resData = await response.json();
      const fileId = resData.success ? resData.data.fileId : `file_pass_${Date.now()}`;

      setFiles((prev) => [
        ...prev,
        {
          id: `passport-${Date.now()}`,
          fileId,
          name: file.name,
          pages: 1,
          totalPages: 1,
          pageRangeMode: 'ALL',
          customRange: '1',
          nUp: 1,
          copies: 1,
          color: 'COLOR',
          duplex: false,
          paperSize: selectedPaperSize,
          binding: 'NONE',
          lamination: false,
          serviceType: 'PASSPORT_SHEET',
          isImage: true,
          isPassportSheet: true,
          isEnhanced: true,
          enhancementDetails: detailLabel,
          previewUrl,
          originalPreviewUrl: previewUrl,
        },
      ]);
    } catch {
      setFiles((prev) => [
        ...prev,
        {
          id: `passport-${Date.now()}`,
          fileId: `file_pass_${Date.now()}`,
          name: file.name,
          pages: 1,
          totalPages: 1,
          pageRangeMode: 'ALL',
          customRange: '1',
          nUp: 1,
          copies: 1,
          color: 'COLOR',
          duplex: false,
          paperSize: selectedPaperSize,
          binding: 'NONE',
          lamination: false,
          serviceType: 'PASSPORT_SHEET',
          isImage: true,
          isPassportSheet: true,
          isEnhanced: true,
          enhancementDetails: detailLabel,
          previewUrl,
          originalPreviewUrl: previewUrl,
        },
      ]);
    } finally {
      setIsUploading(false);
    }
  };

  // Add Official Govt or Blank Form from SarkariFormsModal
  const handleAddSarkariForm = (form: SarkariFormTemplate) => {
    setFiles((prev) => [
      ...prev,
      {
        id: `form-${Date.now()}`,
        fileId: `sarkari_${form.id}`,
        name: `${form.title}.pdf`,
        pages: form.pages,
        totalPages: form.pages,
        pageRangeMode: 'ALL',
        customRange: `1-${form.pages}`,
        nUp: 1,
        copies: 1,
        color: form.recommendedColor,
        duplex: form.pages > 1,
        paperSize: 'A4',
        binding: 'NONE',
        lamination: false,
        serviceType: 'SARKARI_FORM',
        isEnhanced: true,
        enhancementDetails: form.previewBadge || 'Official Govt Form',
      },
    ]);
  };

  const handleSaveSheetSettings = (
    fileId: string,
    newPaperSize: string
  ) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, paperSize: newPaperSize } : f))
    );
  };

  // 1-Click Auto Fix: Smart Auto-Crop extra borders, clean shadows, and sharpen document text
  const handleOneClickAutoFix = async (fileItem: UploadedFileItem) => {
    const srcUrl = fileItem.originalPreviewUrl || fileItem.previewUrl;
    if (!srcUrl) return;
    setFixingFileId(fileItem.id);

    try {
      const img = await loadHtmlImage(srcUrl);
      const processed = processImageWithStats(img, {
        autoTrim: true,
        cleanMode: 'document_clean',
        brightness: 0,
        contrast: 4,
      });

      const blob: Blob | null = await new Promise((resolve) =>
        processed.canvas.toBlob(resolve, 'image/jpeg', 0.95)
      );
      if (!blob) {
        setFixingFileId(null);
        return;
      }

      const dpiBlob = await stampJpeg300Dpi(blob);
      const newPreviewUrl = URL.createObjectURL(dpiBlob);
      const newFile = new File([dpiBlob], fileItem.name.replace(/\.[^.]+$/, '_autofix.jpg'), {
        type: 'image/jpeg',
      });
      const formData = new FormData();
      formData.append('file', newFile);

      const cropTag = processed.cropped ? ` + ${processed.removedAreaPercent}% क्रॉप` : '';
      const cropTagEn = processed.cropped ? ` + Cropped (-${processed.removedAreaPercent}%)` : '';

      try {
        const res = await fetch('/api/v1/public/upload', {
          method: 'POST',
          body: formData,
        });
        const resData = await res.json();
        if (resData.success) {
          setFiles((prev) =>
            prev.map((f) =>
              f.id === fileItem.id
                ? {
                    ...f,
                    fileId: resData.data.fileId,
                    previewUrl: newPreviewUrl,
                    autoCropped: processed.cropped || f.autoCropped,
                    removedAreaPercent: processed.cropped
                      ? processed.removedAreaPercent
                      : f.removedAreaPercent,
                    isEnhanced: true,
                    enhancementDetails:
                      lang === 'hi'
                        ? `🪄 AI ऑटो-फिक्स: साफ़ व शैडो रिमूव${cropTag}`
                        : `🪄 AI Auto-Fixed: Cleaned & Sharpened${cropTagEn}`,
                  }
                : f
            )
          );
        }
      } catch {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === fileItem.id
              ? {
                  ...f,
                  previewUrl: newPreviewUrl,
                  isEnhanced: true,
                  enhancementDetails: 'Auto Enhanced & Cropped',
                }
              : f
          )
        );
      } finally {
        setFixingFileId(null);
      }
    } catch {
      setFixingFileId(null);
    }
  };

  const handleOpenManualStudio = (fileItem: UploadedFileItem) => {
    setEditingFile(fileItem);
    setIsFixModalOpen(true);
  };

  const handleSaveFromStudio = async (
    fileId: string,
    enhancedBlob: Blob,
    newPreviewUrl: string,
    settings: ImageEnhancementSettings
  ) => {
    const targetFile = files.find((f) => f.id === fileId);
    if (!targetFile) return;

    const newFile = new File([enhancedBlob], targetFile.name.replace(/\.[^.]+$/, '_studio.jpg'), { type: 'image/jpeg' });
    const formData = new FormData();
    formData.append('file', newFile);

    try {
      const res = await fetch('/api/v1/public/upload', {
        method: 'POST',
        body: formData,
      });
      const resData = await res.json();
      if (resData.success) {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === fileId
              ? {
                  ...f,
                  fileId: resData.data.fileId,
                  previewUrl: newPreviewUrl,
                  autoCropped: Boolean(
                    settings.autoCrop ||
                      (settings.cropMargins &&
                        (settings.cropMargins.top > 0 ||
                          settings.cropMargins.bottom > 0 ||
                          settings.cropMargins.left > 0 ||
                          settings.cropMargins.right > 0))
                  ),
                  isEnhanced: true,
                  enhancementDetails: `Studio Fix: ${settings.preset}${settings.autoCrop ? ' + Auto-Cropped' : ''} (${settings.rotation + settings.deskewAngle}° deskew)`,
                }
              : f
          )
        );
      }
    } catch {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === fileId
            ? {
                ...f,
                previewUrl: newPreviewUrl,
                isEnhanced: true,
                enhancementDetails: `Studio Fix (${settings.rotation + settings.deskewAngle}°)`,
              }
            : f
        )
      );
    }
  };

  const handleRevertToOriginal = async (fileId: string) => {
    const target = files.find((f) => f.id === fileId);
    let restoredServerFileId = target?.fileId;

    if (target?.originalFile) {
      try {
        const fd = new FormData();
        fd.append('file', target.originalFile);
        const res = await fetch('/api/v1/public/upload', { method: 'POST', body: fd });
        const json = await res.json();
        if (json.success && json.data?.fileId) {
          restoredServerFileId = json.data.fileId;
        }
      } catch {}
    }

    setFiles((prev) =>
      prev.map((f) =>
        f.id === fileId
          ? {
              ...f,
              fileId: restoredServerFileId || f.fileId,
              previewUrl: f.originalPreviewUrl,
              autoCropped: false,
              removedAreaPercent: 0,
              isEnhanced: false,
              enhancementDetails: undefined,
            }
          : f
      )
    );
  };

  // Page range and N-Up updates
  const handleUpdatePageSettings = (
    id: string,
    mode: 'ALL' | 'CUSTOM' | 'ODD' | 'EVEN',
    customRange?: string,
    nUp?: 1 | 2
  ) => {
    setFiles((prev) =>
      prev.map((f) => {
        if (f.id !== id) return f;
        const newMode = mode ?? f.pageRangeMode;
        const newRange = customRange !== undefined ? customRange : f.customRange;
        const newNUp = nUp !== undefined ? nUp : f.nUp;

        const selectedPages = calculateSelectedPages(newMode, f.totalPages || f.pages, newRange);
        const effectivePages = newNUp === 2 ? Math.ceil(selectedPages / 2) : selectedPages;

        return {
          ...f,
          pageRangeMode: newMode,
          customRange: newRange,
          nUp: newNUp,
          pages: effectivePages,
        };
      })
    );
  };

  const handleUpdate = (id: string, field: keyof UploadedFileItem, value: any) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, [field]: value } : f))
    );
  };

  const handleRemoveFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleSubmitOrder = async () => {
    if (!shopInfo) return;
    if (shopInfo.isShopOpen === false) {
      alert(
        lang === 'hi'
          ? 'दुकान अभी बंद है। नया प्रिंट ऑर्डर सबमिट नहीं किया जा सकता।'
          : 'Shop is currently closed. Cannot submit order at this time.'
      );
      return;
    }
    setIsSubmitting(true);

    try {
      const payload = {
        shopId: shopInfo.shopId,
        branchId: shopInfo.branchId,
        customerName,
        customerPhone,
        paymentMethod,
        idempotencyKey: `idemp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        items: files.map((f) => ({
          fileId: f.fileId,
          originalName: f.name,
          pageCount: f.pages,
          copies: f.copies,
          colorMode: f.color,
          duplex: f.duplex,
          paperSize: f.paperSize,
          binding: f.binding,
          lamination: Boolean(f.lamination),
          serviceType: f.serviceType || 'DOCUMENT',
        })),
      };

      const res = await fetch('/api/v1/public/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const resData = await res.json();
      if (resData.success) {
        setSubmittedOrder(resData.data);
        setLiveOrderStatus(resData.data.status);
        prevStatusRef.current = resData.data.status;
      } else {
        alert(resData.error || 'Order submission error. Please try again.');
      }
    } catch (err) {
      alert('Order submission error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSimulateUpiPayment = async () => {
    if (!submittedOrder) return;
    try {
      const res = await fetch('/api/v1/public/payments/simulate-success', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: submittedOrder.orderId,
          txnId: `UPI_SIM_${Date.now()}`,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const nextStatus = data.data?.order?.status || 'QUEUED';
        setSubmittedOrder((prev: any) => ({
          ...prev,
          paymentStatus: 'PAID',
          status: nextStatus,
        }));
        prevStatusRef.current = nextStatus;
        setLiveOrderStatus(nextStatus);
        playOrderReadyDing();
      }
    } catch (err) {
      alert('Failed to simulate UPI payment');
    }
  };

  const grandTotal = quoteSummary ? quoteSummary.grandTotal : 0;

  // Guard: Customer Portal is NOT a public generic page — it requires an active Shop QR scan!
  if (!targetShopCode) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center p-4 sm:p-6 text-center max-w-md mx-auto">
        <div className="w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-xl space-y-5 animate-fade-in">
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner border border-blue-100">
            <QrCode className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900">
              {lang === 'hi' ? 'दुकान का QR कोड स्कैन करें' : 'Scan Shop QR Code to Print'}
            </h2>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              {lang === 'hi'
                ? 'यह ग्राहक पोर्टल सीधे दुकानदार के प्रिंटर से जुड़ा होता है। फाइल अपलोड करने के लिए कृपया दुकान के काउंटर पर लगे QR स्टैंडी को स्कैन करें।'
                : 'This customer portal connects directly to the shop’s local printer. Please scan the QR standee on the shop counter to upload files.'}
            </p>
          </div>
          <div className="pt-2">
            <a
              href="/"
              className="inline-block w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black transition shadow-sm"
            >
              {lang === 'hi' ? '← मुख्य वेबसाइट पर जाएं' : '← Return to Main Website'}
            </a>
          </div>
        </div>
      </div>
    );
  }

  // Render Order Tracking View if submitted
  if (submittedOrder) {
    const shopUpi = shopInfo?.upiId || 'shop@upi';
    const upiIntentUrl = `upi://pay?pa=${encodeURIComponent(shopUpi)}&pn=${encodeURIComponent(shopInfo?.shopName || 'Print Shop')}&am=${submittedOrder.grandTotal.toFixed(2)}&cu=INR&tn=${encodeURIComponent('Print Order ' + submittedOrder.pickupCode)}`;
    const isAwaitingUpiPayment =
      submittedOrder.paymentMethod === 'UPI_ONLINE' && submittedOrder.paymentStatus !== 'PAID';

    return (
      <div className="max-w-md mx-auto my-6 p-6 bg-white rounded-3xl shadow-xl border border-slate-200 text-center animate-fade-in">
        {isAwaitingUpiPayment ? (
          <>
            <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
              <Lock className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight" data-testid="upi-payment-required-heading">
              {lang === 'hi' ? '💳 UPI पेमेंट पूरा करें' : '💳 Complete UPI Payment First'}
            </h2>
            <p className="text-xs text-amber-800 font-semibold mt-1 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              {lang === 'hi'
                ? `₹${submittedOrder.grandTotal.toFixed(2)} UPI पेमेंट सफल होने के बाद ही आपकी फाइल प्रिंटर पर जाएगी।`
                : `Printing is held — sent to printer ONLY after ₹${submittedOrder.grandTotal.toFixed(2)} UPI payment succeeds.`}
            </p>
          </>
        ) : (
          <>
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight" data-testid="order-queued-heading">
              {lang === 'hi' ? 'ऑर्डर दर्ज हो चुका है! 🎉' : 'Order Placed Successfully! 🎉'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {lang === 'hi'
                ? `${shopInfo?.shopName || 'दुकान'} के प्रिंटर पर आपका ऑर्डर कतार में है।`
                : `Your order is in the live print queue at ${shopInfo?.shopName || 'Shop'}.`}
            </p>
          </>
        )}

        {/* Pickup Token Card */}
        <div className="my-5 p-5 bg-gradient-to-b from-blue-50/80 to-indigo-50/60 rounded-2xl border border-blue-200 shadow-xs">
          <span className="text-[11px] uppercase font-black text-blue-800 tracking-wider block">
            {lang === 'hi' ? 'काउंटर पिकअप टोकन (Pickup Token)' : 'Counter Pickup Token'}
          </span>
          <span className="text-4xl sm:text-5xl font-black text-blue-700 tracking-widest my-2 block font-mono">
            #{submittedOrder.pickupCode}
          </span>
          <span className="text-xs text-slate-600 block">
            {lang === 'hi'
              ? 'प्रिंट लेते समय यह टोकन नंबर काउंटर पर बताएं'
              : 'Show this token at the counter to collect your prints'}
          </span>
        </div>

        {/* Multi-Step Live Progress Tracker */}
        <div className="mb-6 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black uppercase text-slate-700 tracking-wider">
              {lang === 'hi' ? 'लाइव प्रिंट स्टेटस (Real-time)' : 'Live Print Progress'}
            </span>
            <button
              onClick={playOrderReadyDing}
              className="text-[11px] text-blue-600 hover:text-blue-800 font-bold flex items-center space-x-1"
              title="Test audio alert bell"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'घंटी बजाएं' : 'Test Bell'}</span>
            </button>
          </div>

          <div className="space-y-3">
            {/* Step 1: Payment Gate / Queued */}
            <div className="flex items-center space-x-3 text-xs">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${
                  isAwaitingUpiPayment || liveOrderStatus === 'PENDING_PAYMENT'
                    ? 'bg-amber-500 text-white animate-pulse'
                    : liveOrderStatus === 'QUEUED'
                    ? 'bg-blue-600 text-white animate-pulse'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                {isAwaitingUpiPayment || liveOrderStatus === 'PENDING_PAYMENT' ? '₹' : '✓'}
              </div>
              <div className="flex-1">
                <span className="font-bold text-slate-800 block">
                  {isAwaitingUpiPayment || liveOrderStatus === 'PENDING_PAYMENT'
                    ? (lang === 'hi' ? '1. UPI पेमेंट बाकी (प्रिंटर रुका है)' : '1. Awaiting UPI Payment (Held Before Printer)')
                    : (lang === 'hi' ? '1. ऑर्डर कतार में प्राप्त (Queued)' : '1. Order Received in Printer Queue')}
                </span>
                <span className="text-[10px] text-slate-500">
                  {isAwaitingUpiPayment || liveOrderStatus === 'PENDING_PAYMENT'
                    ? (lang === 'hi' ? 'बिन पेमेंट सफल हुए प्रिंटर पर नहीं भेजा जाएगा 🔒' : 'Locked until UPI payment confirms 🔒')
                    : liveOrderStatus === 'QUEUED'
                    ? (lang === 'hi' ? 'दुकानदार के प्रिंट एजेंट का इंतज़ार...' : 'Waiting for spooler...')
                    : (lang === 'hi' ? 'सफलतापूर्वक भेजा गया' : 'Handed to spooler')}
                </span>
              </div>
            </div>

            {/* Step 2: Spooling & Printing */}
            <div className="flex items-center space-x-3 text-xs">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${
                  isAwaitingUpiPayment || liveOrderStatus === 'PENDING_PAYMENT' || liveOrderStatus === 'QUEUED'
                    ? 'bg-slate-200 text-slate-400'
                    : liveOrderStatus === 'PROCESSING' || liveOrderStatus === 'PRINTING' || liveOrderStatus === 'PRINTED'
                    ? 'bg-blue-600 text-white animate-pulse'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                {liveOrderStatus === 'PROCESSING' || liveOrderStatus === 'PRINTING' ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : liveOrderStatus === 'READY_FOR_PICKUP' || liveOrderStatus === 'COMPLETED' || liveOrderStatus === 'PRINTED' ? (
                  '✓'
                ) : (
                  '2'
                )}
              </div>
              <div className="flex-1">
                <span className="font-bold text-slate-800 block">
                  {lang === 'hi' ? '2. प्रिंटर में प्रिंट हो रहा है (Printing)' : '2. Printing in Progress'}
                </span>
                <span className="text-[10px] text-slate-500">
                  {isAwaitingUpiPayment
                    ? (lang === 'hi' ? 'पेमेंट के बाद शुरू होगा' : 'Starts after payment')
                    : liveOrderStatus === 'PRINTING'
                    ? (lang === 'hi' ? 'कागज प्रिंटर से निकल रहा है 🖨️' : 'Paper printing now 🖨️')
                    : (lang === 'hi' ? 'प्रिंटिंग प्रक्रिया' : 'Print processing')}
                </span>
              </div>
            </div>

            {/* Step 3: Ready */}
            <div className="flex items-center space-x-3 text-xs">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${
                  liveOrderStatus === 'READY_FOR_PICKUP' || liveOrderStatus === 'COMPLETED' || liveOrderStatus === 'PRINTED'
                    ? 'bg-emerald-600 text-white animate-bounce'
                    : 'bg-slate-200 text-slate-400'
                }`}
              >
                {liveOrderStatus === 'READY_FOR_PICKUP' || liveOrderStatus === 'COMPLETED' || liveOrderStatus === 'PRINTED' ? '🎉' : '3'}
              </div>
              <div className="flex-1">
                <span className="font-bold text-slate-800 block">
                  {lang === 'hi' ? '3. प्रिंट तैयार है! (Ready for Pickup)' : '3. Ready for Counter Pickup'}
                </span>
                <span className="text-[10px] text-slate-500">
                  {liveOrderStatus === 'READY_FOR_PICKUP' || liveOrderStatus === 'PRINTED'
                    ? (lang === 'hi' ? 'काउंटर से टोकन दिखाकर तुरंत लें ✅' : 'Collect immediately at counter ✅')
                    : (lang === 'hi' ? 'तैयार होने पर घंटी बजेगी' : 'Chime rings when ready')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Direct 1-Tap UPI Intent Pay Section */}
        {submittedOrder.paymentStatus === 'PENDING' && submittedOrder.paymentMethod === 'UPI_ONLINE' && (
          <div className="mb-6 p-4 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl border border-emerald-200 text-left space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase text-emerald-900 tracking-wider flex items-center space-x-1.5">
                <Smartphone className="w-4 h-4 text-emerald-700" />
                <span>{lang === 'hi' ? '1-टैप UPI पेमेंट' : 'Instant 1-Tap UPI Pay'}</span>
              </span>
              <span className="text-xs font-black text-emerald-800 font-mono">
                ₹{submittedOrder.grandTotal.toFixed(2)}
              </span>
            </div>

            <p className="text-[11px] text-emerald-800 leading-snug">
              {lang === 'hi'
                ? 'नीचे बटन दबाते ही आपके फोन में PhonePe या GooglePay सीधा खुल जाएगा:'
                : 'Tap below to open your UPI app directly on this phone:'}
            </p>

            {/* Direct UPI Intent Button */}
            <a
              href={upiIntentUrl}
              className="block w-full py-3 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-black text-center shadow-md transition"
            >
              ⚡ {lang === 'hi' ? `PhonePe / GPay से ₹${submittedOrder.grandTotal.toFixed(2)} पे करें` : `Pay ₹${submittedOrder.grandTotal.toFixed(2)} via UPI App`}
            </a>

            {/* Quick App Specific Buttons */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <a
                href={`phonepe://pay?pa=${encodeURIComponent(shopUpi)}&pn=${encodeURIComponent(shopInfo?.shopName || 'Print')}&am=${submittedOrder.grandTotal.toFixed(2)}&cu=INR`}
                className="py-2 bg-white border border-emerald-300 hover:bg-emerald-50 text-slate-800 rounded-lg text-[11px] font-bold text-center shadow-xs transition"
              >
                PhonePe
              </a>
              <a
                href={`gpay://upi/pay?pa=${encodeURIComponent(shopUpi)}&pn=${encodeURIComponent(shopInfo?.shopName || 'Print')}&am=${submittedOrder.grandTotal.toFixed(2)}&cu=INR`}
                className="py-2 bg-white border border-emerald-300 hover:bg-emerald-50 text-slate-800 rounded-lg text-[11px] font-bold text-center shadow-xs transition"
              >
                Google Pay
              </a>
              <a
                href={`paytmmp://pay?pa=${encodeURIComponent(shopUpi)}&pn=${encodeURIComponent(shopInfo?.shopName || 'Print')}&am=${submittedOrder.grandTotal.toFixed(2)}&cu=INR`}
                className="py-2 bg-white border border-emerald-300 hover:bg-emerald-50 text-slate-800 rounded-lg text-[11px] font-bold text-center shadow-xs transition"
              >
                Paytm
              </a>
            </div>

            {/* Copy UPI ID */}
            <div className="flex items-center justify-between text-[11px] text-slate-600 bg-white/80 p-2 rounded-lg border border-emerald-200">
              <span className="font-mono truncate mr-2">UPI: {shopUpi}</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(shopUpi);
                  setCopiedUpi(true);
                  setTimeout(() => setCopiedUpi(false), 2000);
                }}
                className="text-emerald-700 font-bold shrink-0 hover:underline flex items-center space-x-1"
              >
                <Copy className="w-3 h-3" />
                <span>{copiedUpi ? (lang === 'hi' ? 'कॉपी हुआ!' : 'Copied!') : (lang === 'hi' ? 'कॉपी' : 'Copy')}</span>
              </button>
            </div>

            {/* Sandbox Simulation button for quick testing */}
            <button
              onClick={handleSimulateUpiPayment}
              className="w-full py-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-lg text-[10px] font-bold transition text-center"
            >
              {lang === 'hi' ? '🧪 डेमो: तुरंत सफल भुगतान टेस्ट करें (Sandbox)' : '🧪 Demo: Simulate Successful Payment'}
            </button>
          </div>
        )}

        <div className="text-left space-y-2 text-xs border-t border-slate-100 pt-3 text-slate-600">
          <div className="flex justify-between">
            <span className="text-slate-500">Order ID:</span>
            <span className="font-semibold text-slate-800 font-mono">{submittedOrder.orderNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Total Amount:</span>
            <span className="font-black text-emerald-600 text-sm">₹{submittedOrder.grandTotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Payment:</span>
            <span className="font-bold" data-testid="submitted-payment-status">
              {submittedOrder.paymentStatus === 'PAID'
                ? '✅ Paid Online'
                : submittedOrder.paymentMethod === 'UPI_ONLINE'
                ? '⏳ UPI Pending (Print Held)'
                : '⏳ Counter Cash / Pending'}
            </span>
          </div>
        </div>

        <button
          onClick={() => {
            setSubmittedOrder(null);
            setFiles([]);
          }}
          className="mt-5 w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs transition shadow-sm"
        >
          {lang === 'hi' ? '+ नया प्रिंट ऑर्डर करें' : '+ Print Another Document'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-2xl w-full mx-auto pb-8">
      {/* Zero Retention Privacy Strip */}
      <div className="flex items-center space-x-2 text-xs font-bold text-emerald-800 bg-white p-3 rounded-2xl border border-emerald-200/80 shadow-xs">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>
          {lang === 'hi'
            ? '🔒 100% Zero File Retention: प्रिंट होते ही आपकी फाइल सर्वर और दुकान के PC से स्वतः मिटा दी जाती है।'
            : '🔒 100% Zero File Retention: Documents are automatically purged immediately after printing.'}
        </span>
      </div>

      <div className="w-full">
        {/* Shop Header Banner */}
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white p-5 sm:p-6 rounded-3xl shadow-lg mb-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center space-x-2">
              <QrCode className="w-5 h-5 text-blue-200" />
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/30 border border-blue-300/30">
                {lang === 'hi' ? 'दुकान कोड' : 'Shop Code'}: {shopInfo?.shopCode || targetShopCode}
              </span>
            </div>
            {shopInfo?.isShopOpen === false && (
              <span className="px-3 py-1 rounded-full text-xs font-black bg-rose-500 text-white border border-rose-300 flex items-center space-x-1 animate-pulse shadow-sm">
                <Lock className="w-3 h-3 mr-0.5" />
                <span>{lang === 'hi' ? 'दुकान बंद है' : 'Shop Closed'}</span>
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {shopInfo?.shopName || 'Print Shop'}
          </h1>
          <p className="text-blue-100 text-xs mt-1">
            {shopInfo?.isShopOpen === false
              ? (lang === 'hi'
                  ? 'दुकानदार द्वारा नए ऑर्डर्स और QR फाइल अपलोड अस्थायी रूप से रोक दिए गए हैं।'
                  : 'Customer QR file uploads and print orders are temporarily paused by the shopkeeper.')
              : (lang === 'hi'
                  ? 'बिना लाइन में लगे फोन से डायरेक्ट प्रिंट दें — 100% सुरक्षित एवं पारदर्शी'
                  : 'Print directly from your phone — Fast, transparent & private.')}
          </p>
        </div>

        {shopInfo?.isShopOpen === false ? (
          /* PROMINENT SHOP CLOSED NOTICE */
          <div className="bg-white border-2 border-rose-200 rounded-3xl p-6 sm:p-10 text-center shadow-xs mb-6 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
              <Store className="w-8 h-8" />
            </div>
            <div>
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-black uppercase tracking-wider mb-2">
                <Lock className="w-3.5 h-3.5" />
                <span>{shopInfo?.isExpired ? (lang === 'hi' ? 'डेमो समाप्त / प्रिंटिंग बंद' : 'Demo Expired') : (lang === 'hi' ? 'QR अपलोड बंद है' : 'QR Uploads Paused')}</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">
                {shopInfo?.isExpired
                  ? (lang === 'hi' ? 'दुकान का फ्री ट्रायल समाप्त हो चुका है' : 'Shop Demo / Free Trial Expired')
                  : (lang === 'hi' ? 'दुकान अभी बंद है | Shop is Closed' : 'Shop is Currently Closed')}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mt-2 leading-relaxed">
                {shopInfo?.isExpired
                  ? (shopInfo.expireMessage || (lang === 'hi'
                      ? 'दुकान का 24 घंटे का फ्री ट्रायल पूरा हो गया है और प्रिंटिंग बंद हो गई है। कृपया दुकानदार से संपर्क करें।'
                      : 'The 24-hour evaluation demo for this shop has expired and printing is stopped. Please ask the shopkeeper to activate their plan.'))
                  : (lang === 'hi'
                      ? 'दुकानदार ने अभी कस्टमर ऑर्डर्स और QR फाइल अपलोड बंद कर रखा है। जब दुकानदार प्रिंट एजेंट से "Shop Open" करेंगे, तब यह पेज अपने आप चालू हो जाएगा।'
                      : 'The shopkeeper has temporarily paused incoming QR uploads and orders. This page will automatically reactivate as soon as the shop reopens.')}
              </p>
            </div>
            <div className="pt-2 flex items-center justify-center space-x-3">
              <button
                type="button"
                onClick={fetchShopDetails}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow-sm inline-flex items-center space-x-2"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'स्थिति दोबारा जांचें (Refresh)' : 'Check Status Again'}</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Paper & Ink Real-Time Shop Warnings */}
            {shopInfo?.paperInkStatus === 'low_ink' && (
              <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-3.5 mb-4 shadow-xs flex items-center space-x-3 text-amber-900 animate-in fade-in duration-200">
                <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center shrink-0 text-amber-700">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="text-xs">
                  <p className="font-bold">
                    {lang === 'hi' ? '⚠️ दुकान सूचना: स्याही कम है (Low Ink Alert)' : '⚠️ Shop Notice: Low Ink Alert'}
                  </p>
                  <p className="text-[11px] text-amber-800 leading-tight mt-0.5">
                    {lang === 'hi'
                      ? 'दुकान के प्रिंटर में स्याही कम है। रंगीन व फोटो प्रिंटिंग में कुछ अतिरिक्त समय लग सकता है।'
                      : 'Shop printer is running low on ink. Color & photo prints may take additional time.'}
                  </p>
                </div>
              </div>
            )}

            {shopInfo?.paperInkStatus === 'no_paper' && (
              <div className="bg-rose-50 border-2 border-rose-300 rounded-2xl p-4 mb-4 shadow-xs flex items-start space-x-3 text-rose-900 animate-in fade-in duration-200">
                <div className="w-9 h-9 rounded-xl bg-rose-100 flex items-center justify-center shrink-0 text-rose-700 mt-0.5">
                  <AlertOctagon className="w-5 h-5" />
                </div>
                <div className="text-xs">
                  <p className="font-bold text-rose-900">
                    {lang === 'hi' ? '🚨 दुकान सूचना: कागज़ समाप्त है (No Paper Alert)' : '🚨 Shop Notice: Out of Paper'}
                  </p>
                  <p className="text-[11px] text-rose-800 leading-tight mt-0.5">
                    {lang === 'hi'
                      ? 'दुकान के प्रिंटर में कागज़ खत्म है। कृपया नया प्रिंट ऑर्डर देने से पहले काउंटर पर दुकानदार से संपर्क करें।'
                      : 'Shop printer is currently out of paper. Please contact the shopkeeper before submitting print orders.'}
                  </p>
                </div>
              </div>
            )}

            {/* TOP 5 SMART QUICK ACTION MODES */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 mb-4">
              {/* Card 1: Standard Document (1 Side / 2 Side) */}
              <label className="bg-white hover:bg-blue-50/50 border border-slate-200 hover:border-blue-400 p-3 rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer transition shadow-xs group">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center transition mb-1.5">
                  <FileText className="w-4 h-4" />
                </div>
                <span className="text-xs font-black text-slate-800 block">
                  {lang === 'hi' ? 'दस्तावेज़ / PDF' : 'Document'}
                </span>
                <span className="text-[10px] text-blue-600 font-bold mt-0.5">
                  1 Side / 2 Side
                </span>
                <span className="text-[9px] text-slate-400 mt-0.5">
                  ₹{shopInfo?.rateCard?.bwSingle ?? 2} · ₹{shopInfo?.rateCard?.bwBackToBack ?? 3}
                </span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.doc,.txt"
                  onChange={handleFileUpload}
                  disabled={isUploading}
                  className="hidden"
                />
              </label>

              {/* Card 2: NEW Print Out (Any File - Auto-Adjust Everything Perfect) */}
              <button
                type="button"
                onClick={() => setIsPrintOutModalOpen(true)}
                className="bg-gradient-to-b from-purple-50/80 to-white hover:from-purple-100/80 border-2 border-purple-300 hover:border-purple-500 p-3 rounded-2xl flex flex-col items-center justify-center text-center transition shadow-xs group relative"
              >
                <span className="absolute -top-2 right-2 px-1.5 py-0.2 rounded-full text-[9px] font-black bg-purple-600 text-white uppercase shadow-xs">
                  Auto-Fit ✨
                </span>
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 group-hover:bg-purple-600 group-hover:text-white flex items-center justify-center transition mb-1.5">
                  <Maximize2 className="w-4 h-4" />
                </div>
                <span className="text-xs font-black text-slate-900 block">
                  {lang === 'hi' ? 'Print Out (Any File)' : 'Print Out (Any File)'}
                </span>
                <span className="text-[10px] text-purple-700 font-bold mt-0.5">
                  {lang === 'hi' ? 'हर फाइल परफेक्ट सेट' : 'Auto-Adjust Perfect'}
                </span>
                <span className="text-[9px] text-slate-500 mt-0.5">
                  B&W ₹{shopInfo?.rateCard?.printOutBw ?? 5} · Col ₹{shopInfo?.rateCard?.printOutColor ?? 12}
                </span>
              </button>

              {/* Card 3: 2-in-1 ID Card (Aadhaar / PAN - Exact Real Size 85.6x54mm) */}
              <button
                type="button"
                onClick={() => setIsIdMergerOpen(true)}
                className="bg-white hover:bg-indigo-50/50 border border-slate-200 hover:border-indigo-400 p-3 rounded-2xl flex flex-col items-center justify-center text-center transition shadow-xs group"
              >
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white flex items-center justify-center transition mb-1.5">
                  <CreditCard className="w-4 h-4" />
                </div>
                <span className="text-xs font-black text-slate-800 block">
                  {lang === 'hi' ? 'आधार / पैन ID 2-in-1' : 'ID 2-in-1'}
                </span>
                <span className="text-[10px] text-indigo-600 font-bold mt-0.5">
                  85.6×54mm Auto
                </span>
                <span className="text-[9px] text-slate-400 mt-0.5">
                  ₹{shopInfo?.rateCard?.idCard2in1Bw ?? 10} · Col ₹{shopInfo?.rateCard?.idCard2in1Color ?? 20}
                </span>
              </button>

              {/* Card 4: 8 Passport Photos */}
              <button
                type="button"
                onClick={() => setIsPassportModalOpen(true)}
                className="bg-white hover:bg-emerald-50/50 border border-slate-200 hover:border-emerald-400 p-3 rounded-2xl flex flex-col items-center justify-center text-center transition shadow-xs group"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white flex items-center justify-center transition mb-1.5">
                  <Camera className="w-4 h-4" />
                </div>
                <span className="text-xs font-black text-slate-800 block">
                  {lang === 'hi' ? 'पासपोर्ट फोटो (2×2")' : 'Passport (2×2")'}
                </span>
                <span className="text-[10px] text-emerald-600 font-bold mt-0.5">
                  {lang === 'hi' ? 'सभी पेपर साइज ऑटो' : 'Auto All Papers'}
                </span>
                <span className="text-[9px] text-slate-400 mt-0.5">
                  4×6 ₹{shopInfo?.rateCard?.passport4x6 ?? 30} · A4 ₹{shopInfo?.rateCard?.passportA4 ?? 50}
                </span>
              </button>

              {/* Card 5: Sarkari & Ready Forms */}
              <button
                type="button"
                onClick={() => setIsSarkariModalOpen(true)}
                className="col-span-2 sm:col-span-1 bg-white hover:bg-amber-50/50 border border-slate-200 hover:border-amber-400 p-3 rounded-2xl flex flex-col items-center justify-center text-center transition shadow-xs group"
              >
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white flex items-center justify-center transition mb-1.5">
                  <Building2 className="w-4 h-4" />
                </div>
                <span className="text-xs font-black text-slate-800 block">
                  {lang === 'hi' ? 'सरकारी फ़ॉर्म' : 'Sarkari Forms'}
                </span>
                <span className="text-[10px] text-amber-600 font-bold mt-0.5">
                  {lang === 'hi' ? '1-क्लिक प्रिंट' : 'Instant Vault'}
                </span>
                <span className="text-[9px] text-slate-400 mt-0.5">
                  Ready Formats
                </span>
              </button>
            </div>

            {/* Quick Document 1-Side / 2-Side & Smart Auto-Crop Mode Bar */}
            <div className="bg-white border border-slate-200 rounded-2xl p-3 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs shadow-2xs">
              <div className="flex items-center flex-wrap gap-2">
                <span className="font-black text-slate-700 flex items-center space-x-1.5">
                  <Printer className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>
                    {lang === 'hi'
                      ? 'प्रिंट मोड:'
                      : 'Upload Modes:'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setAutoCropOnUpload((v) => !v)}
                  className={`px-2.5 py-1 rounded-xl border font-bold text-[11px] transition flex items-center space-x-1 ${
                    autoCropOnUpload
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800 shadow-2xs'
                      : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                  }`}
                  title="Automatically remove extra unwanted table/border area on upload"
                >
                  <Crop className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'hi'
                      ? `ऑटो-क्रॉप: ${autoCropOnUpload ? 'चालू ✓' : 'बंद'}`
                      : `Auto-Crop: ${autoCropOnUpload ? 'ON ✓' : 'OFF'}`}
                  </span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setDefaultDocDuplex(false)}
                  className={`px-3 py-1.5 rounded-xl border font-bold transition flex items-center justify-center space-x-1.5 ${
                    !defaultDocDuplex
                      ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>📄 1 Side</span>
                  <span className={!defaultDocDuplex ? 'text-blue-100' : 'text-slate-400'}>
                    (₹{shopInfo?.rateCard?.bwSingle ?? 2}/pg)
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setDefaultDocDuplex(true)}
                  className={`px-3 py-1.5 rounded-xl border font-bold transition flex items-center justify-center space-x-1.5 ${
                    defaultDocDuplex
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>📑 2 Side (Both)</span>
                  <span className={defaultDocDuplex ? 'text-indigo-100' : 'text-slate-400'}>
                    (₹{shopInfo?.rateCard?.bwBackToBack ?? 3}/sheet)
                  </span>
                </button>
              </div>
            </div>

            {/* Real Upload Dropzone */}
            <div className="relative border-2 border-dashed border-blue-300 hover:border-blue-500 bg-blue-50/40 hover:bg-blue-50/70 rounded-2xl p-6 sm:p-7 text-center transition cursor-pointer mb-6">
              <input
                type="file"
                multiple
                accept=".pdf,.png,.jpg,.jpeg,.webp,.bmp,.docx,.doc,.txt,.csv,.xlsx"
                onChange={handleFileUpload}
                disabled={isUploading}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              {isUploading ? (
                <div className="flex flex-col items-center justify-center space-y-2">
                  <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                  <span className="text-xs font-bold text-blue-700">
                    {lang === 'hi' ? 'फाइल अपलोड एवं पेज गिने जा रहे हैं...' : 'Uploading & Analyzing Page Counts...'}
                  </span>
                </div>
              ) : (
                <div>
                  <UploadCloud className="w-10 h-10 text-blue-600 mx-auto mb-2" />
                  <h3 className="font-bold text-slate-800 text-sm sm:text-base">
                    {lang === 'hi'
                      ? `यहाँ फाइल चुनें या ड्रैग करें (${defaultDocDuplex ? '2 Side' : '1 Side'} मोड)`
                      : `Tap to Upload Documents (${defaultDocDuplex ? '2-Side Back-to-Back' : '1-Side Single'})`}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    PDF, Word, JPG, PNG, TXT • Automatic page counting & instant preview
                  </p>
                </div>
              )}
            </div>
          </>
        )}

        {/* Uploaded Files & Print Specifications */}
        <div className="space-y-4 mb-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-black text-slate-800 flex items-center space-x-2">
              <FileText className="w-4 h-4 text-blue-600" />
              <span>{lang === 'hi' ? 'चुनी गई फाइलें और सेटिंग्स' : 'Your Files & Print Settings'}</span>
            </h2>
            <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
              {files.length} {lang === 'hi' ? 'फाइलें' : 'Files'}
            </span>
          </div>

          {files.length === 0 && (
            <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center text-slate-400 text-xs">
              {lang === 'hi'
                ? 'कृपया ऊपर दिए गए विकल्पों से फाइल, आधार कार्ड या पासपोर्ट फोटो अपलोड करें'
                : 'Upload files above to customize print settings'}
            </div>
          )}

          {files.map((file, idx) => {
            const quotedItem = quoteSummary?.items?.[idx];
            return (
            <div
              key={file.id}
              className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3.5 animate-fade-in"
            >
              <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                    <span className="font-bold text-slate-800 text-xs sm:text-sm truncate">
                      {file.name}
                    </span>
                    <span className="px-2 py-0.2 bg-slate-100 text-slate-700 border border-slate-200 rounded-full text-[10px] font-bold">
                      📄 {file.paperSize || 'A4'}
                    </span>
                    <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold border ${
                      file.duplex
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        : 'bg-blue-50 text-blue-700 border-blue-200'
                    }`}>
                      {file.duplex ? '📑 2 Side' : '📄 1 Side'}
                    </span>
                    {file.autoCropped && (
                      <span className="px-2 py-0.2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] font-bold">
                        ✂️ Auto-Cropped{file.removedAreaPercent ? ` (-${file.removedAreaPercent}%)` : ''}
                      </span>
                    )}
                    {file.isIdCard2in1 && (
                      <span className="px-2 py-0.2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full text-[10px] font-bold">
                        🪪 ID 2-in-1 (85.6×54mm)
                      </span>
                    )}
                    {file.isAutoAdjusted && (
                      <span className="px-2 py-0.2 bg-purple-50 text-purple-700 border border-purple-200 rounded-full text-[10px] font-bold">
                        ✨ Print Out Auto-Adjust
                      </span>
                    )}
                    {file.isPassportSheet && (
                      <span className="px-2 py-0.2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-[10px] font-bold">
                        📸 Passport Sheet
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {file.totalPages > 1
                      ? `${file.pages} of ${file.totalPages} ${lang === 'hi' ? 'पेज चुने गए' : 'pages selected'}`
                      : `${file.pages} ${lang === 'hi' ? 'पेज' : 'Page'}`}
                    {quotedItem?.itemTotal !== undefined && (
                      <span className="ml-2 font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.2 rounded-full">
                        ₹{Number(quotedItem.itemTotal).toFixed(2)}
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewSheetFile(file)}
                    className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold border border-blue-200 transition flex items-center space-x-1 shadow-xs"
                    title="Live Physical Paper Sheet Preview"
                  >
                    <Eye className="w-3.5 h-3.5 text-blue-600" />
                    <span>{lang === 'hi' ? '📄 पेपर प्रीव्यू' : '📄 Sheet Preview'}</span>
                  </button>
                  <button
                    onClick={() => handleRemoveFile(file.id)}
                    className="text-xs text-rose-500 hover:text-rose-700 font-bold shrink-0 p-1"
                  >
                    {lang === 'hi' ? 'हटाएं' : 'Remove'}
                  </button>
                </div>
              </div>

              {/* Smart AI Analysis Chip */}
              {file.smartAnalysis && (
                <div className="p-2.5 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl text-xs flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-1.5">
                    <span className="font-extrabold text-blue-700">⚡ AI Page Scan:</span>
                    <span className="text-slate-700 font-medium">
                      {file.smartAnalysis.bwPages} B&W • {file.smartAnalysis.colorPages} Color
                      {file.smartAnalysis.blankPages > 0 && (
                        <span className="text-emerald-700 font-bold ml-1">
                          • {file.smartAnalysis.blankPages} Blank (Free Saved! 🎉)
                        </span>
                      )}
                    </span>
                  </div>
                  <span className="text-[11px] text-indigo-700 font-mono font-bold bg-white px-2 py-0.5 rounded shadow-sm border border-indigo-100">
                    ⏱️ ~{file.smartAnalysis.estimatedPrintTimeSeconds}s print
                  </span>
                </div>
              )}

              {/* Photo Quality & Tirchha / Dark Auto & Manual Fix Card */}
              {file.isImage && file.previewUrl && (
                <div className="p-3 bg-gradient-to-r from-slate-50 via-blue-50/50 to-indigo-50/50 rounded-xl border border-blue-200 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="relative w-12 h-12 rounded-lg bg-slate-900 border border-slate-300 overflow-hidden shrink-0 shadow-xs">
                        <img
                          src={file.previewUrl}
                          alt="Document Preview"
                          className="w-full h-full object-cover"
                        />
                        {file.isEnhanced && (
                          <div className="absolute top-0.5 right-0.5 bg-emerald-600 text-white p-0.5 rounded-full shadow">
                            <Check className="w-2 h-2 stroke-[3]" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center space-x-2 flex-wrap gap-1">
                          <span className="font-extrabold text-xs text-slate-800">
                            {lang === 'hi' ? '📷 फोटो सुधार (Photo Fix Tool)' : '📷 Photo & Document Fix'}
                          </span>
                          {file.isEnhanced ? (
                            <span className="px-2 py-0.2 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center space-x-1">
                              <Sparkles className="w-2.5 h-2.5 text-emerald-600" />
                              <span>{lang === 'hi' ? '✓ साफ़ व सीधा (Enhanced)' : '✓ Enhanced'}</span>
                            </span>
                          ) : (
                            <span className="px-2 py-0.2 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-800 border border-amber-300">
                              {lang === 'hi' ? 'तिरछा / डार्क फोटो?' : 'Tilted / Dark?'}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-tight truncate">
                          {file.isEnhanced
                            ? (file.enhancementDetails || (lang === 'hi' ? 'डॉक्यूमेंट सीधा, ब्राइट व साफ़ किया गया' : 'Document straightened & enhanced'))
                            : (lang === 'hi'
                                ? 'क्या फोटो तिरछी, अंधेरे में या परछाई वाली है? ऑटो या मैनुअल ठीक करें:'
                                : 'Straighten & brighten before printing:')}
                        </p>
                      </div>
                    </div>

                    {/* Fix Buttons */}
                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        type="button"
                        disabled={fixingFileId === file.id}
                        onClick={() => handleOneClickAutoFix(file)}
                        className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-[11px] font-black shadow-xs transition flex items-center space-x-1 disabled:opacity-50"
                        title="1-Click Auto Fix"
                      >
                        {fixingFileId === file.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Wand2 className="w-3 h-3" />
                        )}
                        <span>{fixingFileId === file.id ? (lang === 'hi' ? 'सुधार रहे हैं...' : 'Fixing...') : (lang === 'hi' ? '🪄 ऑटो फिक्स' : '🪄 Auto Fix')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenManualStudio(file)}
                        className="px-2.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-black shadow-xs transition flex items-center space-x-1"
                        title="Manual studio adjustment"
                      >
                        <Sliders className="w-3 h-3" />
                        <span>{lang === 'hi' ? '🛠️ स्टूडियो' : '🛠️ Studio'}</span>
                      </button>

                      {file.isEnhanced && (
                        <button
                          type="button"
                          onClick={() => handleRevertToOriginal(file.id)}
                          className="p-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition"
                          title="Revert to original"
                        >
                          <Undo2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* SMART MULTI-PAGE SELECTOR & PAPER SAVER WIDGET (For multi-page PDFs) */}
              {file.totalPages > 1 && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700 flex items-center space-x-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                      <span>{lang === 'hi' ? '📄 पेज रेंज सेलेक्टर (Specific Pages)' : '📄 Print Page Range'}</span>
                    </span>

                    <div className="flex items-center flex-wrap gap-1 text-xs">
                      {[
                        { mode: 'ALL', label: `All (${file.totalPages})` },
                        { mode: 'ODD', label: 'Odd' },
                        { mode: 'EVEN', label: 'Even' },
                        { mode: 'CUSTOM', label: 'Custom' },
                      ].map((item) => (
                        <button
                          key={item.mode}
                          type="button"
                          onClick={() =>
                            handleUpdatePageSettings(
                              file.id,
                              item.mode as any,
                              file.customRange,
                              file.nUp
                            )
                          }
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition ${
                            file.pageRangeMode === item.mode
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Custom Range Input */}
                  {file.pageRangeMode === 'CUSTOM' && (
                    <div className="flex items-center space-x-2 pt-1">
                      <span className="text-[11px] text-slate-500 shrink-0">
                        {lang === 'hi' ? 'पेज नंबर टाइप करें:' : 'Enter Pages:'}
                      </span>
                      <input
                        type="text"
                        value={file.customRange}
                        onChange={(e) =>
                          handleUpdatePageSettings(
                            file.id,
                            'CUSTOM',
                            e.target.value,
                            file.nUp
                          )
                        }
                        placeholder="e.g. 1-3, 5, 8"
                        className="flex-1 p-1 px-2 text-xs font-mono border border-slate-300 rounded-md bg-white"
                      />
                    </div>
                  )}

                  {/* N-Up 2-in-1 Paper Saver Toggle */}
                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 text-xs">
                    <span className="text-slate-600 font-medium">
                      {lang === 'hi' ? '📚 2-in-1 पेपर सेवर (2 पेज प्रति शीट):' : '📚 2-in-1 Paper Saver:'}
                    </span>
                    <select
                      value={file.nUp}
                      onChange={(e) =>
                        handleUpdatePageSettings(
                          file.id,
                          file.pageRangeMode,
                          file.customRange,
                          parseInt(e.target.value) as any
                        )
                      }
                      className="bg-white border border-slate-300 rounded-md p-1 text-[11px] font-bold text-slate-700"
                    >
                      <option value="1">1 Page per Sheet (Normal)</option>
                      <option value="2">2 Pages on 1 Sheet (Save 50% Paper 🌿)</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Print Options Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                {/* Paper Size */}
                <div>
                  <label className="text-slate-500 block mb-1 font-medium text-[11px]">
                    {lang === 'hi' ? 'पेज साइज (Paper Size)' : 'Paper Size'}
                  </label>
                  <select
                    value={file.paperSize || 'A4'}
                    onChange={(e) => handleUpdate(file.id, 'paperSize', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                  >
                    <option value="A4">A4 (Standard / सामान्य)</option>
                    <option value="LEGAL">Legal (स्टैंप/कचहरी)</option>
                    <option value="A3">A3 (बड़ा साइज / Large)</option>
                    <option value="PHOTO_4X6">Photo 4x6 (फोटो पेपर)</option>
                    <option value="PHOTO_5X7">Photo 5x7 (स्टूडियो पेपर)</option>
                    <option value="PVC_CARD">PVC Card (प्लास्टिक कार्ड)</option>
                    <option value="LETTER">Letter</option>
                  </select>
                </div>

                {/* Color Mode */}
                <div>
                  <label className="text-slate-500 block mb-1 font-medium text-[11px]">
                    {lang === 'hi' ? 'कलर मोड' : 'Color Mode'}
                  </label>
                  <select
                    value={file.color}
                    onChange={(e) => handleUpdate(file.id, 'color', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                  >
                    <option value="BW">Black & White (B&W)</option>
                    <option value="COLOR">Full Color (रंगीन)</option>
                  </select>
                </div>

                {/* 1 Side vs 2 Side Prominent Toggle Buttons */}
                <div>
                  <label className="text-slate-500 block mb-1 font-medium text-[11px]">
                    {lang === 'hi' ? 'प्रिंट साइड्स (1 / 2 Side)' : 'Sides (1 / 2 Side)'}
                  </label>
                  <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
                    <button
                      type="button"
                      onClick={() => handleUpdate(file.id, 'duplex', false)}
                      className={`py-1 px-1.5 rounded-md font-bold text-[11px] transition ${
                        !file.duplex
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      1 Side
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdate(file.id, 'duplex', true)}
                      className={`py-1 px-1.5 rounded-md font-bold text-[11px] transition ${
                        file.duplex
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      2 Side
                    </button>
                  </div>
                </div>

                {/* Copies */}
                <div>
                  <label className="text-slate-500 block mb-1 font-medium text-[11px]">
                    {lang === 'hi' ? 'कॉपियां' : 'Copies'}
                  </label>
                  <div className="flex items-center bg-slate-50 border border-slate-300 rounded-lg p-1 gap-1">
                    <button
                      type="button"
                      aria-label="Decrease copies"
                      disabled={file.copies <= 1}
                      onClick={() => handleUpdate(file.id, 'copies', Math.max(1, file.copies - 1))}
                      className="w-7 h-7 shrink-0 rounded-md bg-white border border-slate-300 text-slate-700 font-black flex items-center justify-center hover:bg-slate-100 active:scale-95 disabled:opacity-40"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={file.copies}
                      onChange={(e) => handleUpdate(file.id, 'copies', Math.min(100, Math.max(1, parseInt(e.target.value) || 1)))}
                      className="w-full min-w-0 text-center bg-transparent font-bold outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Increase copies"
                      disabled={file.copies >= 100}
                      onClick={() => handleUpdate(file.id, 'copies', Math.min(100, file.copies + 1))}
                      className="w-7 h-7 shrink-0 rounded-md bg-blue-600 text-white font-black flex items-center justify-center hover:bg-blue-700 active:scale-95 disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Finishing / Binding & Lamination */}
                <div className="col-span-2 sm:col-span-1">
                  <label className="text-slate-500 block mb-1 font-medium text-[11px]">
                    {lang === 'hi' ? 'बाइंडिंग / लैमिनेशन' : 'Finishing'}
                  </label>
                  <select
                    value={file.binding}
                    onChange={(e) => handleUpdate(file.id, 'binding', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                  >
                    <option value="NONE">{lang === 'hi' ? 'कोई नहीं' : 'None'}</option>
                    <option value="CORNER_STAPLE">
                      {lang === 'hi'
                        ? `कॉर्नर पिन (+₹${shopInfo?.rateCard?.cornerStaple ?? 5})`
                        : `Corner Staple (+₹${shopInfo?.rateCard?.cornerStaple ?? 5})`}
                    </option>
                    <option value="SPIRAL">
                      {lang === 'hi'
                        ? `स्पाइरल (+₹${shopInfo?.rateCard?.spiralBinding ?? 30})`
                        : `Spiral (+₹${shopInfo?.rateCard?.spiralBinding ?? 30})`}
                    </option>
                  </select>
                </div>
              </div>

              {/* Lamination Opt-in Toggle */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                <label className="flex items-center space-x-2 cursor-pointer text-slate-700 font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(file.lamination)}
                    onChange={(e) => handleUpdate(file.id, 'lamination', e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600"
                  />
                  <span>
                    {lang === 'hi'
                      ? `✨ लैमिनेशन भी जोड़ें (+₹${shopInfo?.rateCard?.laminationA4 ?? 20}/शीट)`
                      : `✨ Add Lamination (+₹${shopInfo?.rateCard?.laminationA4 ?? 20}/sheet)`}
                  </span>
                </label>
                {file.serviceType && file.serviceType !== 'DOCUMENT' && (
                  <span className="text-[10px] font-bold text-slate-400">
                    Rate Mode: {file.serviceType.replace(/_/g, ' ')}
                  </span>
                )}
              </div>
            </div>
            );
          })}
        </div>

        {/* Customer Info & Payment Section */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-sm space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'hi' ? 'आपका नाम (पिकअप के लिए)' : 'Your Name (For pickup)'}
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Ramesh Kumar"
                className="w-full p-2.5 border border-slate-300 rounded-xl text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'hi' ? 'मोबाइल नंबर (SMS / ट्रैकिंग)' : 'Mobile Number'}
              </label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full p-2.5 border border-slate-300 rounded-xl text-xs sm:text-sm"
              />
            </div>
          </div>

          {/* Payment Methods */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              {lang === 'hi' ? 'भुगतान का तरीका चुनें' : 'Choose Payment Method'}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('UPI_ONLINE')}
                className={`p-3.5 rounded-2xl border text-left flex items-start space-x-3 transition ${
                  paymentMethod === 'UPI_ONLINE'
                    ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-600'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="w-4 h-4 rounded-full border border-blue-600 flex items-center justify-center mt-0.5 shrink-0">
                  {paymentMethod === 'UPI_ONLINE' && <div className="w-2 h-2 bg-blue-600 rounded-full" />}
                </div>
                <div>
                  <span className="font-bold text-slate-800 text-xs sm:text-sm block">
                    {lang === 'hi' ? '⚡ ऑनलाइन UPI (1-टैप Pay)' : '⚡ Instant 1-Tap UPI'}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    PhonePe, Google Pay, Paytm
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('COUNTER_CASH')}
                className={`p-3.5 rounded-2xl border text-left flex items-start space-x-3 transition ${
                  paymentMethod === 'COUNTER_CASH'
                    ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-600'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="w-4 h-4 rounded-full border border-blue-600 flex items-center justify-center mt-0.5 shrink-0">
                  {paymentMethod === 'COUNTER_CASH' && <div className="w-2 h-2 bg-blue-600 rounded-full" />}
                </div>
                <div>
                  <span className="font-bold text-slate-800 text-xs sm:text-sm block">
                    {lang === 'hi' ? 'काउंटर पर कैश दें' : 'Pay Cash at Counter'}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {lang === 'hi' ? 'प्रिंट लेते समय नकद दें' : 'Pay cash upon collecting prints'}
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* Live Total & Checkout Button */}
          <div className="border-t border-slate-200 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] text-slate-500 block">
                {lang === 'hi' ? 'कुल राशि (पारदर्शी बिल)' : 'Grand Total'}
              </span>
              <span className="text-2xl sm:text-3xl font-black text-slate-900">
                ₹{grandTotal.toFixed(2)}
              </span>
            </div>

            <button
              onClick={handleSubmitOrder}
              disabled={isSubmitting || files.length === 0 || shopInfo?.isShopOpen === false}
              className="w-full sm:w-auto px-6 sm:px-7 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-2xl font-black text-xs sm:text-sm shadow-lg shadow-blue-500/25 transition flex items-center justify-center space-x-2"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {shopInfo?.isShopOpen === false
                  ? (lang === 'hi' ? 'दुकान बंद है' : 'Shop Closed')
                  : paymentMethod === 'UPI_ONLINE'
                  ? (lang === 'hi' ? '💳 UPI पेमेंट करें व प्रिंट भेजें 🚀' : '💳 Proceed to Pay via UPI 🚀')
                  : (lang === 'hi' ? 'प्रिंट ऑर्डर दें 🚀' : 'Confirm & Print 🚀')}
              </span>
            </button>
          </div>

          <div className="flex items-center space-x-2 text-[11px] text-slate-400 justify-center">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {lang === 'hi'
                ? 'आपकी फाइलें प्रिंट के बाद ऑटोमैटिक डिलीट हो जाती हैं।'
                : 'Files are automatically purged after print delivery.'}
            </span>
          </div>
        </div>
      </div>

      {/* Advanced Interactive Photo & Document Studio Modal */}
      <ImageFixStudioModal
        isOpen={isFixModalOpen}
        onClose={() => {
          setIsFixModalOpen(false);
          setEditingFile(null);
        }}
        fileItem={editingFile}
        lang={lang}
        onSaveEnhanced={handleSaveFromStudio}
      />

      {/* Advanced ID Card 2-in-1 Dual Side Merger Modal (Exact CR-80 85.6x53.98mm Size) */}
      <IdCardMergerModal
        isOpen={isIdMergerOpen}
        onClose={() => setIsIdMergerOpen(false)}
        lang={lang}
        idBwPrice={shopInfo?.rateCard?.idCard2in1Bw}
        idColorPrice={shopInfo?.rateCard?.idCard2in1Color}
        pvcCardPrice={shopInfo?.rateCard?.pvcCard}
        onAddMergedDocument={handleAddMergedIdCard}
      />

      {/* NEW: Print Out (Any File) Auto-Adjust Everything Perfect Modal */}
      <AutoAdjustPrintOutModal
        isOpen={isPrintOutModalOpen}
        onClose={() => setIsPrintOutModalOpen(false)}
        lang={lang}
        shopCode={targetShopCode}
        printOutBwPrice={shopInfo?.rateCard?.printOutBw}
        printOutColorPrice={shopInfo?.rateCard?.printOutColor}
        photo4x6Price={shopInfo?.rateCard?.photo4x6}
        laminationPrice={shopInfo?.rateCard?.laminationA4}
        onAddAutoAdjustedFile={handleAddAutoAdjustedPrintOut}
      />

      {/* Advanced 8 Passport Photo Studio Modal */}
      <PassportPhotoModal
        isOpen={isPassportModalOpen}
        onClose={() => setIsPassportModalOpen(false)}
        lang={lang}
        onAddPassportSheet={handleAddPassportSheet}
      />

      {/* Live Physical Paper Sheet Preview Modal (A4, Legal, A3, 4x6) */}
      <DocumentSheetPreviewModal
        isOpen={!!previewSheetFile}
        onClose={() => setPreviewSheetFile(null)}
        lang={lang}
        fileItem={previewSheetFile}
        onSaveSettings={handleSaveSheetSettings}
      />

      {/* Sarkari & Ready Forms Vault Modal */}
      <SarkariFormsModal
        isOpen={isSarkariModalOpen}
        onClose={() => setIsSarkariModalOpen(false)}
        lang={lang}
        onAddFormToQueue={handleAddSarkariForm}
      />
    </div>
  );
};
