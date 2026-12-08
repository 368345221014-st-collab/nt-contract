import { AppSettings, Contract, ContractFormData } from '../types/contract';
import { getOffsetDateString, normalizeDateString } from './dateUtils';

const SETTINGS_STORAGE_KEY = 'nt_contract_alert_settings_v1';
const LOCAL_CONTRACTS_KEY = 'nt_contract_alert_local_contracts_v1';

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return { webAppUrl: '', notificationEmail: '' };
    }
    const parsed = JSON.parse(raw);
    return {
      webAppUrl: typeof parsed.webAppUrl === 'string' ? parsed.webAppUrl.trim() : '',
      notificationEmail:
        typeof parsed.notificationEmail === 'string' ? parsed.notificationEmail.trim() : '',
    };
  } catch {
    return { webAppUrl: '', notificationEmail: '' };
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(
    SETTINGS_STORAGE_KEY,
    JSON.stringify({
      webAppUrl: settings.webAppUrl.trim(),
      notificationEmail: settings.notificationEmail.trim(),
    }),
  );
}

export function loadLocalContracts(): Contract[] {
  try {
    const raw = localStorage.getItem(LOCAL_CONTRACTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeContractRecord);
  } catch {
    return [];
  }
}

export function saveLocalContracts(contracts: Contract[]): void {
  localStorage.setItem(LOCAL_CONTRACTS_KEY, JSON.stringify(contracts));
}

export function createSampleContracts(): Contract[] {
  return [
    {
      id: generateContractId(),
      serviceType: 'NT Leased Line (วงจรเช่า/องค์กร)',
      circuitId: '880459102',
      promotion: 'NT Corporate Fiber Dedicated',
      speed: '500/500 Mbps',
      price: 4500,
      expiryDate: getOffsetDateString(9),
      notified30: 'SENT',
      notified15: 'SENT',
    },
    {
      id: generateContractId(),
      serviceType: 'NT Broadband (เน็ตบ้าน)',
      circuitId: '880123456',
      promotion: 'NT Fiber Plus',
      speed: '1000/500 Mbps',
      price: 590,
      expiryDate: getOffsetDateString(24),
      notified30: 'SENT',
      notified15: '',
    },
    {
      id: generateContractId(),
      serviceType: 'NT Mobile / my by NT (ซิมมือถือ)',
      circuitId: '081-904-2281',
      promotion: 'my 5G Max Speed Unlimit',
      speed: 'Unlimited 5G',
      price: 399,
      expiryDate: getOffsetDateString(142),
      notified30: '',
      notified15: '',
    },
    {
      id: generateContractId(),
      serviceType: 'NT Broadband (เน็ตบ้าน)',
      circuitId: '880998712',
      promotion: 'NT Max DFiber',
      speed: '600/600 Mbps',
      price: 490,
      expiryDate: getOffsetDateString(-4),
      notified30: 'SENT',
      notified15: 'SENT',
    },
  ];
}

export function generateContractId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `NT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  }
  return `NT-${Date.now().toString(36).toUpperCase()}`;
}

function normalizeContractRecord(raw: Record<string, unknown>): Contract {
  return {
    id: String(raw.id ?? generateContractId()),
    serviceType: String(raw.serviceType ?? 'NT Broadband (เน็ตบ้าน)'),
    circuitId: String(raw.circuitId ?? ''),
    promotion: String(raw.promotion ?? ''),
    speed: String(raw.speed ?? ''),
    price: Number(raw.price) || 0,
    expiryDate: normalizeDateString(raw.expiryDate as string),
    notified30: raw.notified30 ? String(raw.notified30) : '',
    notified15: raw.notified15 ? String(raw.notified15) : '',
  };
}

interface GasResponse<T = unknown> {
  status?: string;
  message?: string;
  data?: T;
}

async function parseGasResponse<T>(response: Response): Promise<GasResponse<T>> {
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${text || 'ไม่สามารถเชื่อมต่อ Web App URL ได้'}`);
  }
  try {
    const json = JSON.parse(text) as GasResponse<T>;
    if (json.status && json.status !== 'success') {
      throw new Error(json.message || 'Google Apps Script ตอบกลับสถานะผิดพลาด');
    }
    return json;
  } catch (err) {
    if (err instanceof Error && err.message !== 'Unexpected token') {
      if (text.trim().startsWith('<')) {
        throw new Error(
          'Web App URL ส่งกลับเป็นหน้า HTML — กรุณาตรวจสอบว่า Deploy Google Apps Script เป็น "Anyone (ทุกคน)" แล้ว',
        );
      }
    }
    throw err instanceof Error ? err : new Error('รูปแบบข้อมูล JSON จาก Google Apps Script ไม่ถูกต้อง');
  }
}

export async function fetchContractsFromGas(webAppUrl: string): Promise<Contract[]> {
  const response = await fetch(webAppUrl, {
    method: 'GET',
    redirect: 'follow',
  });
  const json = await parseGasResponse<Record<string, unknown>[]>(response);
  const rows = Array.isArray(json.data) ? json.data : [];
  return rows.map(normalizeContractRecord);
}

export async function createContractInGas(
  webAppUrl: string,
  contract: Contract,
): Promise<void> {
  const payload = {
    action: 'create',
    data: {
      id: contract.id,
      serviceType: contract.serviceType,
      circuitId: contract.circuitId,
      promotion: contract.promotion,
      speed: contract.speed,
      price: contract.price,
      expiryDate: contract.expiryDate,
    },
  };

  const response = await fetch(webAppUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  await parseGasResponse(response);
}

export async function updateContractInGas(
  webAppUrl: string,
  contract: ContractFormData & { id: string },
): Promise<void> {
  const payload = {
    action: 'update',
    data: {
      id: contract.id,
      serviceType: contract.serviceType,
      circuitId: contract.circuitId,
      promotion: contract.promotion,
      speed: contract.speed,
      price: contract.price,
      expiryDate: contract.expiryDate,
    },
  };

  const response = await fetch(webAppUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  await parseGasResponse(response);
}

export async function deleteContractInGas(webAppUrl: string, id: string): Promise<void> {
  const response = await fetch(webAppUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'delete',
      id,
    }),
    redirect: 'follow',
  });

  await parseGasResponse(response);
}

export async function sendTestEmailViaGas(webAppUrl: string, email: string): Promise<string> {
  const response = await fetch(webAppUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      action: 'testEmail',
      email,
    }),
    redirect: 'follow',
  });

  const json = await parseGasResponse(response);
  return json.message || 'ส่งอีเมลทดสอบเรียบร้อยแล้ว';
}
