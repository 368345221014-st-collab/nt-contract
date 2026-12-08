import { AlertTriangle, Loader2, X } from 'lucide-react';
import { Contract } from '../types/contract';

interface DeleteConfirmModalProps {
  contract: Contract | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({
  contract,
  isDeleting,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  if (!contract) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="bg-white border border-gray-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <button
              type="button"
              onClick={onCancel}
              disabled={isDeleting}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
              aria-label="ปิดหน้าต่าง"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <h2 id="delete-modal-title" className="mt-4 text-lg font-bold text-gray-900">
            ยืนยันการลบข้อมูลสัญญา
          </h2>
          <p className="mt-2 text-sm text-gray-600 leading-relaxed">
            คุณต้องการลบสัญญา{' '}
            <span className="font-semibold text-gray-900">{contract.promotion}</span>{' '}
            (หมายเลขบริการ{' '}
            <span className="font-mono-tabular font-semibold text-gray-900">
              {contract.circuitId}
            </span>
            ) ออกจากระบบใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้
          </p>
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            {isDeleting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{isDeleting ? 'กำลังลบ...' : 'ยืนยันการลบ'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
