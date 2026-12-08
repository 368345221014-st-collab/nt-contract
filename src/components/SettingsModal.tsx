import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  Mail,
  Send,
  X,
} from 'lucide-react';
import { AppSettings } from '../types/contract';
import { sendTestEmailViaGas } from '../utils/gasApi';
import { GOOGLE_APPS_SCRIPT_TEMPLATE } from '../utils/gasTemplate';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onClose: () => void;
  onSaveSettings: (newSettings: AppSettings) => void;
  onNotify: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export function SettingsModal({
  isOpen,
  settings,
  onClose,
  onSaveSettings,
  onNotify,
}: SettingsModalProps) {
  const [webAppUrl, setWebAppUrl] = useState(settings.webAppUrl);
  const [notificationEmail, setNotificationEmail] = useState(settings.notificationEmail);
  const [isTestingEmail, setIsTestingEmail] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [showScriptGuide, setShowScriptGuide] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setWebAppUrl(settings.webAppUrl);
      setNotificationEmail(settings.notificationEmail);
      setTestResult(null);
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedUrl = webAppUrl.trim();
    const cleanedEmail = notificationEmail.trim();

    if (cleanedUrl && !cleanedUrl.startsWith('https://')) {
      setTestResult({
        ok: false,
        text: 'Web App URL ควรขึ้นต้นด้วย https://script.google.com/...',
      });
      return;
    }

    onSaveSettings({
      webAppUrl: cleanedUrl,
      notificationEmail: cleanedEmail,
    });
    onClose();
  };

  const handleTestEmail = async () => {
    const cleanedUrl = webAppUrl.trim();
    if (!cleanedUrl) {
      setTestResult({
        ok: false,
        text: 'กรุณาวาง Apps Script Web App URL ก่อนกดทดสอบส่งอีเมล',
      });
      return;
    }

    setIsTestingEmail(true);
    setTestResult(null);
    try {
      const msg = await sendTestEmailViaGas(cleanedUrl, notificationEmail.trim());
      setTestResult({ ok: true, text: msg });
      onNotify('success', msg);
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'ไม่สามารถส่งอีเมลทดสอบได้ กรุณาตรวจสอบ URL';
      setTestResult({ ok: false, text: errMsg });
      onNotify('error', errMsg);
    } finally {
      setIsTestingEmail(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_TEMPLATE);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      onNotify('error', 'ไม่สามารถคัดลอกโค้ดอัตโนมัติได้');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="bg-white border border-gray-200 rounded-xl w-full max-w-xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 bg-[#1F2937] text-white flex items-center justify-between gap-4 shrink-0">
          <h2 id="settings-modal-title" className="text-base font-bold">
            ตั้งค่าการเชื่อมต่อ Google Apps Script
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-gray-700 transition-colors cursor-pointer"
            aria-label="ปิดหน้าต่างตั้งค่า"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto">
          <div>
            <label htmlFor="webAppUrl" className="block text-sm font-semibold text-gray-700 mb-1.5">
              Apps Script Web App URL
            </label>
            <input
              id="webAppUrl"
              type="url"
              value={webAppUrl}
              onChange={(e) => setWebAppUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-gray-900 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#FFD100] focus:border-gray-900"
            />
            <p className="mt-1.5 text-xs text-gray-500">
              วางลิงก์ Web App ที่ Deploy จาก Google Apps Script (กำหนดสิทธิ์เป็น Anyone / ทุกคน)
            </p>
          </div>

          <div>
            <label
              htmlFor="notificationEmail"
              className="block text-sm font-semibold text-gray-700 mb-1.5"
            >
              Gmail ปลายทางสำหรับรับแจ้งเตือน (ไม่บังคับ)
            </label>
            <div className="relative">
              <Mail
                className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="notificationEmail"
                type="email"
                value={notificationEmail}
                onChange={(e) => setNotificationEmail(e.target.value)}
                placeholder="example@gmail.com (ปล่อยว่างเพื่อใช้ Gmail เจ้าของสคริปต์)"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FFD100] focus:border-gray-900"
              />
            </div>
            <p className="mt-1.5 text-xs text-gray-500">
              หากปล่อยว่าง ระบบจะส่งการแจ้งเตือนเข้าบัญชี Gmail ของเจ้าของสคริปต์โดยอัตโนมัติ
            </p>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-gray-900">ทดสอบระบบแจ้งเตือนอีเมล</p>
                <p className="text-xs text-gray-500">
                  ส่งคำสั่งทดสอบไปยัง Web App URL เพื่อตรวจสอบการส่งเข้า Gmail
                </p>
              </div>
              <button
                type="button"
                onClick={handleTestEmail}
                disabled={isTestingEmail}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#1F2937] hover:bg-gray-800 text-white disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isTestingEmail ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="w-3.5 h-3.5 text-[#FFD100]" aria-hidden="true" />
                )}
                <span>{isTestingEmail ? 'กำลังส่ง...' : 'ทดสอบส่งแจ้งเตือนเข้า Gmail'}</span>
              </button>
            </div>

            {testResult && (
              <div
                className={`p-3 rounded-lg text-xs font-medium border ${
                  testResult.ok
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}
              >
                {testResult.text}
              </div>
            )}
          </div>

          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowScriptGuide((prev) => !prev)}
              className="w-full px-4 py-3 bg-white hover:bg-gray-50 flex items-center justify-between gap-3 text-left text-xs font-semibold text-gray-700 cursor-pointer"
            >
              <span>ดูตัวอย่างโค้ด Google Apps Script (Code.gs) สำหรับ Google Sheets</span>
              {showScriptGuide ? (
                <ChevronUp className="w-4 h-4 text-gray-400 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />
              )}
            </button>

            {showScriptGuide && (
              <div className="border-t border-gray-200 bg-gray-900 text-gray-100 p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs text-gray-400">
                    คัดลอกไปวางใน Apps Script แล้ว Deploy เป็น Web App
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 cursor-pointer"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#FFD100]" />
                        <span>คัดลอกแล้ว</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>คัดลอกโค้ด</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="text-[11px] leading-relaxed font-mono-tabular overflow-x-auto max-h-56 text-gray-300">
                  <code>{GOOGLE_APPS_SCRIPT_TEMPLATE}</code>
                </pre>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg text-sm font-bold text-[#1F2937] bg-[#FFD100] hover:bg-[#f2c600] transition-colors cursor-pointer whitespace-nowrap"
            >
              บันทึกการตั้งค่า
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
