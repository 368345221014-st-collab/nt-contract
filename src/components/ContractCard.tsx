import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  Pencil,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Contract } from '../types/contract';
import { formatThaiDate, getContractStatus } from '../utils/dateUtils';

interface ContractCardProps {
  contract: Contract;
  isBusy: boolean;
  onRenewOneYear: (contract: Contract) => void;
  onEdit: (contract: Contract) => void;
  onDelete: (contract: Contract) => void;
}

export function ContractCard({
  contract,
  isBusy,
  onRenewOneYear,
  onEdit,
  onDelete,
}: ContractCardProps) {
  const status = getContractStatus(contract.expiryDate);

  const StatusIcon =
    status.level === 'normal'
      ? CheckCircle2
      : status.level === 'warning30'
        ? Clock
        : status.level === 'urgent15'
          ? AlertTriangle
          : XCircle;

  const formattedPrice = (Number(contract.price) || 0).toLocaleString('th-TH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  const sent30 = contract.notified30 === 'SENT';
  const sent15 = contract.notified15 === 'SENT';

  return (
    <article className="bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col justify-between transition-colors hover:border-gray-300">
      <div>
        <div className={`h-1.5 w-full ${status.topBarClass}`} aria-hidden="true" />

        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-gray-500 truncate">
                {contract.serviceType}
              </p>
              <h3 className="mt-1 text-base font-bold text-gray-900 truncate">
                {contract.promotion || 'ไม่ระบุชื่อโปรโมชั่น'}
              </h3>
            </div>
            <span className="font-mono-tabular text-xs font-semibold text-gray-700 bg-gray-100 px-2.5 py-1 rounded-md whitespace-nowrap shrink-0">
              {contract.circuitId}
            </span>
          </div>

          <div
            className={`mt-3.5 px-3 py-2 rounded-lg flex items-center gap-2 text-xs font-semibold ${status.badgeBgClass} ${status.badgeTextClass}`}
          >
            <StatusIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">{status.label}</span>
          </div>

          <dl className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-3 gap-3 text-sm">
            <div className="min-w-0">
              <dt className="text-xs text-gray-500">ความเร็ว</dt>
              <dd className="mt-0.5 font-semibold text-gray-900 truncate">
                {contract.speed || '-'}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-gray-500">ราคา/เดือน</dt>
              <dd className="mt-0.5 font-semibold text-gray-900 tabular-nums">
                ฿{formattedPrice}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-gray-500">วันหมดสัญญา</dt>
              <dd className="mt-0.5 font-semibold text-gray-900 tabular-nums truncate">
                {formatThaiDate(contract.expiryDate)}
              </dd>
            </div>
          </dl>

          <div className="mt-3.5 pt-3 border-t border-gray-100 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1.5 font-medium text-gray-600">
              <Mail className="w-3.5 h-3.5 text-gray-400" aria-hidden="true" />
              สถานะแจ้งเตือนอีเมล:
            </span>
            <span className={sent30 ? 'text-emerald-700 font-medium' : 'text-gray-400'}>
              30 วัน ({sent30 ? 'ส่งแล้ว' : 'ยังไม่ส่ง'})
            </span>
            <span aria-hidden="true" className="text-gray-300">
              ·
            </span>
            <span className={sent15 ? 'text-emerald-700 font-medium' : 'text-gray-400'}>
              15 วัน ({sent15 ? 'ส่งแล้ว' : 'ยังไม่ส่ง'})
            </span>
          </div>
        </div>
      </div>

      <div className="px-5 py-3 bg-gray-50/70 border-t border-gray-100 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onRenewOneYear(contract)}
          disabled={isBusy}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#FFD100] hover:bg-[#f2c600] text-[#1F2937] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {isBusy ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>ต่อสัญญา +1 ปี</span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(contract)}
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-100 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            <span>แก้ไข</span>
          </button>
          <button
            type="button"
            onClick={() => onDelete(contract)}
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-red-700 bg-white border border-gray-200 hover:bg-red-50 hover:border-red-200 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>ลบ</span>
          </button>
        </div>
      </div>
    </article>
  );
}
