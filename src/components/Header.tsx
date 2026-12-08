import { Settings } from 'lucide-react';

interface HeaderProps {
  isConnected: boolean;
  onOpenSettings: () => void;
}

export function Header({ isConnected, onOpenSettings }: HeaderProps) {
  return (
    <header className="bg-[#1F2937] text-white border-b border-gray-800 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 rounded-lg bg-[#FFD100] text-[#1F2937] font-extrabold text-base flex items-center justify-center tracking-tight shrink-0"
            aria-hidden="true"
          >
            NT
          </div>
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-white truncate">
            NT Contract Alert
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium bg-gray-800 hover:bg-gray-700 text-gray-100 border border-gray-700 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD100]"
        >
          <Settings className="w-4 h-4 text-[#FFD100]" aria-hidden="true" />
          <span>ตั้งค่าการเชื่อมต่อ</span>
          <span className="sr-only">
            {isConnected ? ' (เชื่อมต่อ Google Sheets แล้ว)' : ' (ยังไม่ได้เชื่อมต่อ)'}
          </span>
        </button>
      </div>
    </header>
  );
}
