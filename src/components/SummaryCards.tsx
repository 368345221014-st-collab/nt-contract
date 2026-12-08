import { AlertCircle, Banknote, FileText } from 'lucide-react';
import { Contract } from '../types/contract';
import { getContractStatus } from '../utils/dateUtils';

interface SummaryCardsProps {
  contracts: Contract[];
}

export function SummaryCards({ contracts }: SummaryCardsProps) {
  const totalCount = contracts.length;

  let expiringSoonCount = 0;
  let expiredCount = 0;
  let totalMonthlyCost = 0;

  let broadbandCount = 0;
  let mobileCount = 0;
  let leasedCount = 0;

  for (const contract of contracts) {
    const status = getContractStatus(contract.expiryDate);
    if (status.level === 'warning30' || status.level === 'urgent15') {
      expiringSoonCount += 1;
    } else if (status.level === 'expired') {
      expiredCount += 1;
    }

    totalMonthlyCost += Number(contract.price) || 0;

    if (contract.serviceType.includes('Broadband')) {
      broadbandCount += 1;
    } else if (contract.serviceType.includes('Mobile')) {
      mobileCount += 1;
    } else if (contract.serviceType.includes('Leased')) {
      leasedCount += 1;
    }
  }

  const attentionCount = expiringSoonCount + expiredCount;
  const formattedMonthly = totalMonthlyCost.toLocaleString('th-TH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  const formattedAnnual = (totalMonthlyCost * 12).toLocaleString('th-TH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  return (
    <section aria-label="สรุปภาพรวมสัญญา" className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
      <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-gray-500">จำนวนสัญญาทั้งหมด</span>
          <div className="w-9 h-9 rounded-lg bg-gray-100 text-[#1F2937] flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-bold text-gray-900 tabular-nums">{totalCount}</span>
          <span className="text-sm text-gray-500">รายการ</span>
        </div>
        <p className="mt-2 text-xs text-gray-500 tabular-nums">
          Broadband {broadbandCount} · Mobile {mobileCount} · Leased {leasedCount}
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-gray-500">
            ใกล้หมดสัญญา (เหลือไม่ถึง 30 วัน)
          </span>
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              attentionCount > 0
                ? 'bg-amber-50 text-amber-600'
                : 'bg-emerald-50 text-emerald-600'
            }`}
          >
            <AlertCircle className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span
            className={`text-3xl font-bold tabular-nums ${
              attentionCount > 0 ? 'text-amber-600' : 'text-gray-900'
            }`}
          >
            {attentionCount}
          </span>
          <span className="text-sm text-gray-500">รายการ</span>
        </div>
        <p className="mt-2 text-xs text-gray-500 tabular-nums">
          {attentionCount === 0
            ? 'ทุกสัญญายังมีระยะเวลามากกว่า 30 วัน'
            : `ใกล้หมด ${expiringSoonCount} รายการ · หมดสัญญาแล้ว ${expiredCount} รายการ`}
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-gray-500">
            ยอดรวมค่าบริการรายเดือนทั้งหมด
          </span>
          <div className="w-9 h-9 rounded-lg bg-[#FFD100]/25 text-[#1F2937] flex items-center justify-center shrink-0">
            <Banknote className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-3xl font-bold text-gray-900 tabular-nums">
            ฿{formattedMonthly}
          </span>
          <span className="text-sm text-gray-500">/ เดือน</span>
        </div>
        <p className="mt-2 text-xs text-gray-500 tabular-nums">
          ประมาณการรายปี ฿{formattedAnnual} / ปี
        </p>
      </div>
    </section>
  );
}
