import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { Contract, ContractFormData, SERVICE_TYPE_OPTIONS } from '../types/contract';
import { getTodayInputString, normalizeDateString } from '../utils/dateUtils';

interface ContractModalProps {
  isOpen: boolean;
  editingContract: Contract | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: (formData: ContractFormData) => void;
}

export function ContractModal({
  isOpen,
  editingContract,
  isSaving,
  onClose,
  onSave,
}: ContractModalProps) {
  const [serviceType, setServiceType] = useState<string>(SERVICE_TYPE_OPTIONS[0]);
  const [circuitId, setCircuitId] = useState('');
  const [promotion, setPromotion] = useState('');
  const [speed, setSpeed] = useState('');
  const [price, setPrice] = useState('');
  const [expiryDate, setExpiryDate] = useState(getTodayInputString());
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (editingContract) {
      setServiceType(editingContract.serviceType || SERVICE_TYPE_OPTIONS[0]);
      setCircuitId(editingContract.circuitId || '');
      setPromotion(editingContract.promotion || '');
      setSpeed(editingContract.speed || '');
      setPrice(String(editingContract.price ?? ''));
      setExpiryDate(normalizeDateString(editingContract.expiryDate) || getTodayInputString());
    } else {
      setServiceType(SERVICE_TYPE_OPTIONS[0]);
      setCircuitId('');
      setPromotion('');
      setSpeed('');
      setPrice('');
      setExpiryDate(getTodayInputString());
    }
  }, [isOpen, editingContract]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCircuit = circuitId.trim();
    const trimmedPromo = promotion.trim();
    const trimmedSpeed = speed.trim();
    const numericPrice = Number(price);

    if (!trimmedCircuit) {
      setErrorMsg('กรุณากรอกรหัสลูกค้า หรือหมายเลขบริการ');
      return;
    }
    if (!trimmedPromo) {
      setErrorMsg('กรุณากรอกชื่อโปรโมชั่น');
      return;
    }
    if (!trimmedSpeed) {
      setErrorMsg('กรุณากรอกความเร็วหรือแพ็กเกจ');
      return;
    }
    if (price === '' || Number.isNaN(numericPrice) || numericPrice < 0) {
      setErrorMsg('กรุณากรอกราคาต่อเดือนเป็นตัวเลขที่ถูกต้อง');
      return;
    }
    if (!expiryDate) {
      setErrorMsg('กรุณาเลือกวันที่หมดสัญญา');
      return;
    }

    onSave({
      serviceType,
      circuitId: trimmedCircuit,
      promotion: trimmedPromo,
      speed: trimmedSpeed,
      price: numericPrice,
      expiryDate,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contract-modal-title"
    >
      <div className="bg-white border border-gray-200 rounded-xl w-full max-w-lg shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 bg-[#1F2937] text-white flex items-center justify-between gap-4 shrink-0">
          <h2 id="contract-modal-title" className="text-base font-bold">
            {editingContract ? 'แก้ไขข้อมูลสัญญา NT' : 'เพิ่มสัญญา NT ใหม่'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-gray-700 transition-colors cursor-pointer"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          <div>
            <label htmlFor="serviceType" className="block text-sm font-semibold text-gray-700 mb-1.5">
              ประเภทบริการ
            </label>
            <select
              id="serviceType"
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FFD100] focus:border-gray-900"
            >
              {SERVICE_TYPE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="circuitId" className="block text-sm font-semibold text-gray-700 mb-1.5">
                รหัสลูกค้า / หมายเลขบริการ
              </label>
              <input
                id="circuitId"
                type="text"
                value={circuitId}
                onChange={(e) => setCircuitId(e.target.value)}
                placeholder="เช่น 880123456 หรือ 081-xxx-xxxx"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-gray-900 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#FFD100] focus:border-gray-900"
              />
            </div>

            <div>
              <label htmlFor="expiryDate" className="block text-sm font-semibold text-gray-700 mb-1.5">
                วันที่หมดสัญญา
              </label>
              <input
                id="expiryDate"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-gray-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FFD100] focus:border-gray-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="promotion" className="block text-sm font-semibold text-gray-700 mb-1.5">
              ชื่อโปรโมชั่น
            </label>
            <input
              id="promotion"
              type="text"
              value={promotion}
              onChange={(e) => setPromotion(e.target.value)}
              placeholder="เช่น NT Fiber Plus, NT Max DFiber"
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FFD100] focus:border-gray-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="speed" className="block text-sm font-semibold text-gray-700 mb-1.5">
                ความเร็ว
              </label>
              <input
                id="speed"
                type="text"
                value={speed}
                onChange={(e) => setSpeed(e.target.value)}
                placeholder="เช่น 1000/500 Mbps, 600/600 Mbps"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FFD100] focus:border-gray-900"
              />
            </div>

            <div>
              <label htmlFor="price" className="block text-sm font-semibold text-gray-700 mb-1.5">
                ราคาต่อเดือน (บาท)
              </label>
              <input
                id="price"
                type="number"
                min="0"
                step="any"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="เช่น 590"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-gray-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FFD100] focus:border-gray-900"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold text-[#1F2937] bg-[#FFD100] hover:bg-[#f2c600] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>
                {isSaving
                  ? 'กำลังบันทึก...'
                  : editingContract
                    ? 'บันทึกการแก้ไข'
                    : 'บันทึกสัญญาใหม่'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
