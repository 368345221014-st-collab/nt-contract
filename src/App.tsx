import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Database,
  FilePlus2,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Settings,
} from 'lucide-react';
import { ContractCard } from './components/ContractCard';
import { ContractModal } from './components/ContractModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { Header } from './components/Header';
import { SettingsModal } from './components/SettingsModal';
import { SummaryCards } from './components/SummaryCards';
import { ToastContainer } from './components/Toast';
import {
  AppSettings,
  Contract,
  ContractFormData,
  ToastMessage,
} from './types/contract';
import { addOneYear, getDaysRemaining } from './utils/dateUtils';
import {
  createContractInGas,
  createSampleContracts,
  deleteContractInGas,
  fetchContractsFromGas,
  generateContractId,
  loadLocalContracts,
  loadSettings,
  saveLocalContracts,
  saveSettings,
  updateContractInGas,
} from './utils/gasApi';

type FilterTab = 'all' | 'expiring' | 'broadband' | 'mobile' | 'leased';

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'expiring', label: 'ใกล้หมด / หมดสัญญา' },
  { id: 'broadband', label: 'NT Broadband' },
  { id: 'mobile', label: 'NT Mobile' },
  { id: 'leased', label: 'Leased Line' },
];

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSavingModal, setIsSavingModal] = useState<boolean>(false);
  const [busyCardId, setBusyCardId] = useState<string | null>(null);

  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [isContractModalOpen, setIsContractModalOpen] = useState<boolean>(false);
  const [editingContract, setEditingContract] = useState<Contract | null>(null);
  const [deletingContract, setDeletingContract] = useState<Contract | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isConnected = Boolean(settings.webAppUrl.trim());

  const addToast = useCallback(
    (type: ToastMessage['type'], message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const syncContracts = useCallback(
    async (targetUrl: string, showSuccessToast = false) => {
      const trimmedUrl = targetUrl.trim();
      if (!trimmedUrl) {
        const localData = loadLocalContracts();
        setContracts(localData);
        if (showSuccessToast) {
          addToast('info', 'โหลดข้อมูลจากหน่วยความจำเครื่อง (LocalStorage) เรียบร้อยแล้ว');
        }
        return;
      }

      setIsLoading(true);
      try {
        const remoteContracts = await fetchContractsFromGas(trimmedUrl);
        setContracts(remoteContracts);
        if (showSuccessToast) {
          addToast(
            'success',
            `ซิงก์ข้อมูลจาก Google Sheets สำเร็จ (${remoteContracts.length} รายการ)`,
          );
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'ไม่สามารถดึงข้อมูลจาก Google Apps Script ได้';
        addToast('error', message);
      } finally {
        setIsLoading(false);
      }
    },
    [addToast],
  );

  useEffect(() => {
    syncContracts(settings.webAppUrl, false);
  }, [settings.webAppUrl, syncContracts]);

  const sortedAndFilteredContracts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return [...contracts]
      .sort((a, b) => getDaysRemaining(a.expiryDate) - getDaysRemaining(b.expiryDate))
      .filter((item) => {
        if (filterTab === 'expiring' && getDaysRemaining(item.expiryDate) > 30) {
          return false;
        }
        if (filterTab === 'broadband' && !item.serviceType.includes('Broadband')) {
          return false;
        }
        if (filterTab === 'mobile' && !item.serviceType.includes('Mobile')) {
          return false;
        }
        if (filterTab === 'leased' && !item.serviceType.includes('Leased')) {
          return false;
        }

        if (!query) return true;
        return (
          item.circuitId.toLowerCase().includes(query) ||
          item.promotion.toLowerCase().includes(query) ||
          item.speed.toLowerCase().includes(query) ||
          item.serviceType.toLowerCase().includes(query)
        );
      });
  }, [contracts, filterTab, searchQuery]);

  const handleOpenCreateModal = () => {
    setEditingContract(null);
    setIsContractModalOpen(true);
  };

  const handleOpenEditModal = (contract: Contract) => {
    setEditingContract(contract);
    setIsContractModalOpen(true);
  };

  const handleSaveContract = async (formData: ContractFormData) => {
    setIsSavingModal(true);

    try {
      if (editingContract) {
        const updatedRecord: Contract = {
          ...editingContract,
          ...formData,
          notified30:
            editingContract.expiryDate !== formData.expiryDate
              ? ''
              : editingContract.notified30,
          notified15:
            editingContract.expiryDate !== formData.expiryDate
              ? ''
              : editingContract.notified15,
        };

        if (isConnected) {
          await updateContractInGas(settings.webAppUrl, updatedRecord);
          await syncContracts(settings.webAppUrl, false);
          addToast('success', `อัปเดตสัญญา ${updatedRecord.circuitId} บน Google Sheets แล้ว`);
        } else {
          const next = contracts.map((c) => (c.id === updatedRecord.id ? updatedRecord : c));
          setContracts(next);
          saveLocalContracts(next);
          addToast('success', `บันทึกการแก้ไข ${updatedRecord.circuitId} ลงเครื่องแล้ว`);
        }
      } else {
        const newRecord: Contract = {
          id: generateContractId(),
          ...formData,
          notified30: '',
          notified15: '',
        };

        if (isConnected) {
          await createContractInGas(settings.webAppUrl, newRecord);
          await syncContracts(settings.webAppUrl, false);
          addToast('success', `เพิ่มสัญญา ${newRecord.circuitId} ลง Google Sheets แล้ว`);
        } else {
          const next = [...contracts, newRecord];
          setContracts(next);
          saveLocalContracts(next);
          addToast('success', `เพิ่มสัญญา ${newRecord.circuitId} ลงเครื่องแล้ว`);
        }
      }

      setIsContractModalOpen(false);
      setEditingContract(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการบันทึกข้อมูล';
      addToast('error', msg);
    } finally {
      setIsSavingModal(false);
    }
  };

  const handleRenewOneYear = async (contract: Contract) => {
    const newExpiryDate = addOneYear(contract.expiryDate);
    const updatedRecord: Contract = {
      ...contract,
      expiryDate: newExpiryDate,
      notified30: '',
      notified15: '',
    };

    setBusyCardId(contract.id);
    try {
      if (isConnected) {
        await updateContractInGas(settings.webAppUrl, updatedRecord);
        await syncContracts(settings.webAppUrl, false);
        addToast(
          'success',
          `ต่อสัญญา ${contract.circuitId} +1 ปี (ถึง ${newExpiryDate}) บน Google Sheets แล้ว`,
        );
      } else {
        const next = contracts.map((c) => (c.id === contract.id ? updatedRecord : c));
        setContracts(next);
        saveLocalContracts(next);
        addToast('success', `ต่อสัญญา ${contract.circuitId} +1 ปี (ถึง ${newExpiryDate}) แล้ว`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ไม่สามารถต่อสัญญาได้';
      addToast('error', msg);
    } finally {
      setBusyCardId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingContract) return;
    setIsDeleting(true);

    try {
      if (isConnected) {
        await deleteContractInGas(settings.webAppUrl, deletingContract.id);
        await syncContracts(settings.webAppUrl, false);
        addToast('success', `ลบสัญญา ${deletingContract.circuitId} จาก Google Sheets แล้ว`);
      } else {
        const next = contracts.filter((c) => c.id !== deletingContract.id);
        setContracts(next);
        saveLocalContracts(next);
        addToast('success', `ลบสัญญา ${deletingContract.circuitId} ออกจากเครื่องแล้ว`);
      }
      setDeletingContract(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ไม่สามารถลบสัญญาได้';
      addToast('error', msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSaveSettings = (newSettings: AppSettings) => {
    saveSettings(newSettings);
    setSettings(newSettings);
    if (newSettings.webAppUrl) {
      addToast('info', 'บันทึกการตั้งค่าแล้ว กำลังซิงก์ข้อมูลจาก Google Sheets...');
    } else {
      addToast('info', 'บันทึกการตั้งค่าแล้ว (โหมดเก็บข้อมูลในเครื่อง)');
    }
  };

  const handleLoadSampleData = () => {
    const samples = createSampleContracts();
    setContracts(samples);
    saveLocalContracts(samples);
    addToast('success', 'โหลดข้อมูลตัวอย่าง 4 สัญญาเรียบร้อยแล้ว');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-gray-800">
      <Header
        isConnected={isConnected}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {!isConnected && (
        <div className="bg-[#FFD100]/25 border-b border-[#FFD100] text-gray-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
              <span>
                ยังไม่ได้เชื่อมต่อ Google Sheets (ระบบแจ้งเตือน Gmail ยังไม่ทำงาน) — กำลังจัดเก็บข้อมูลชั่วคราวในเบราว์เซอร์
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 font-semibold text-[#1F2937] underline underline-offset-2 hover:text-black cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0"
            >
              <Settings className="w-3.5 h-3.5" aria-hidden="true" />
              <span>เชื่อมต่อทันที</span>
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
              ติดตามวันหมดสัญญาบริการเครือข่าย NT
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              เรียงลำดับสัญญาที่ใกล้หมดอายุขึ้นก่อนโดยอัตโนมัติ ·{' '}
              {isConnected
                ? 'เชื่อมต่อ Google Sheets และแจ้งเตือน Gmail แล้ว'
                : 'โหมดจัดเก็บข้อมูลในเครื่อง (LocalStorage)'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => syncContracts(settings.webAppUrl, true)}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-100 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-4 h-4 ${isLoading ? 'animate-spin text-gray-900' : 'text-gray-500'}`}
                aria-hidden="true"
              />
              <span>รีเฟรชข้อมูล</span>
            </button>

            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold text-[#1F2937] bg-[#FFD100] hover:bg-[#f2c600] transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>เพิ่มสัญญาใหม่</span>
            </button>
          </div>
        </div>

        <SummaryCards contracts={contracts} />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
          <div
            className="flex items-center gap-1 p-1 bg-gray-200/70 rounded-xl overflow-x-auto"
            role="tablist"
            aria-label="กรองตามสถานะหรือประเภทบริการ"
          >
            {FILTER_TABS.map((tab) => {
              const isActive = filterTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setFilterTab(tab.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-white text-gray-900 shadow-xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาหมายเลขบริการ / โปรโมชั่น..."
              aria-label="ค้นหาสัญญา"
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FFD100] focus:border-gray-900"
            />
          </div>
        </div>

        {isLoading && contracts.length === 0 ? (
          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
            aria-label="กำลังโหลดข้อมูลสัญญา"
          >
            {[1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="bg-white border border-gray-200 rounded-xl overflow-hidden animate-pulse"
              >
                <div className="h-1.5 bg-gray-200 w-full" />
                <div className="p-5 space-y-4">
                  <div className="flex justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="h-3 bg-gray-200 rounded w-1/2" />
                      <div className="h-5 bg-gray-200 rounded w-3/4" />
                    </div>
                    <div className="h-6 bg-gray-200 rounded w-20" />
                  </div>
                  <div className="h-8 bg-gray-100 rounded-lg" />
                  <div className="grid grid-cols-3 gap-3 pt-3 border-t border-gray-100">
                    <div className="h-8 bg-gray-100 rounded" />
                    <div className="h-8 bg-gray-100 rounded" />
                    <div className="h-8 bg-gray-100 rounded" />
                  </div>
                </div>
                <div className="h-12 bg-gray-50 border-t border-gray-100" />
              </div>
            ))}
          </div>
        ) : contracts.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-10 text-center max-w-2xl mx-auto">
            <div className="w-12 h-12 rounded-xl bg-[#FFD100]/25 text-[#1F2937] flex items-center justify-center mx-auto">
              <FilePlus2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-gray-900">
              ยังไม่มีข้อมูลสัญญา NT ในระบบ
            </h3>
            <p className="mt-2 text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
              เริ่มต้นด้วยการเพิ่มสัญญาอินเทอร์เน็ต NT Broadband, ซิมมือถือ my by NT หรือวงจรเช่าองค์กร เพื่อคำนวณวันหมดอายุและแจ้งเตือนอัตโนมัติ
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold text-[#1F2937] bg-[#FFD100] hover:bg-[#f2c600] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>เพิ่มสัญญาแรก</span>
              </button>
              {!isConnected && (
                <button
                  type="button"
                  onClick={handleLoadSampleData}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-100 transition-colors cursor-pointer"
                >
                  <Database className="w-4 h-4 text-gray-500" aria-hidden="true" />
                  <span>โหลดข้อมูลตัวอย่าง</span>
                </button>
              )}
            </div>
          </div>
        ) : sortedAndFilteredContracts.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-10 text-center">
            <p className="text-base font-semibold text-gray-900">
              ไม่พบรายการสัญญาที่ตรงกับเงื่อนไขการค้นหา
            </p>
            <p className="mt-1 text-sm text-gray-500">
              ลองเปลี่ยนคำค้นหาหรือเลือกดูแท็บ &ldquo;ทั้งหมด&rdquo;
            </p>
            <button
              type="button"
              onClick={() => {
                setFilterTab('all');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 rounded-lg text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer"
            >
              ล้างตัวกรองทั้งหมด
            </button>
          </div>
        ) : (
          <div className="relative">
            {isLoading && (
              <div className="mb-4 px-4 py-2.5 rounded-lg bg-white border border-gray-200 flex items-center gap-2.5 text-xs font-medium text-gray-600">
                <Loader2 className="w-4 h-4 animate-spin text-[#1F2937]" aria-hidden="true" />
                <span>กำลังซิงก์ข้อมูลล่าสุดจาก Google Sheets...</span>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {sortedAndFilteredContracts.map((contract) => (
                <ContractCard
                  key={contract.id}
                  contract={contract}
                  isBusy={busyCardId === contract.id}
                  onRenewOneYear={handleRenewOneYear}
                  onEdit={handleOpenEditModal}
                  onDelete={(item) => setDeletingContract(item)}
                />
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-gray-200 bg-white py-4 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-500">
          <span>NT Contract Alert · ระบบจัดการวันหมดสัญญาบริการเครือข่าย NT</span>
          <span>ซิงก์ฐานข้อมูล Google Sheets และแจ้งเตือน Gmail ผ่าน Google Apps Script</span>
        </div>
      </footer>

      <ContractModal
        isOpen={isContractModalOpen}
        editingContract={editingContract}
        isSaving={isSavingModal}
        onClose={() => {
          if (!isSavingModal) {
            setIsContractModalOpen(false);
            setEditingContract(null);
          }
        }}
        onSave={handleSaveContract}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        onClose={() => setIsSettingsOpen(false)}
        onSaveSettings={handleSaveSettings}
        onNotify={addToast}
      />

      <DeleteConfirmModal
        contract={deletingContract}
        isDeleting={isDeleting}
        onCancel={() => {
          if (!isDeleting) setDeletingContract(null);
        }}
        onConfirm={handleConfirmDelete}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
