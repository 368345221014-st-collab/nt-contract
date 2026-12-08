export type ServiceType =
  | 'NT Broadband (เน็ตบ้าน)'
  | 'NT Mobile / my by NT (ซิมมือถือ)'
  | 'NT Leased Line (วงจรเช่า/องค์กร)';

export const SERVICE_TYPE_OPTIONS: ServiceType[] = [
  'NT Broadband (เน็ตบ้าน)',
  'NT Mobile / my by NT (ซิมมือถือ)',
  'NT Leased Line (วงจรเช่า/องค์กร)',
];

export interface Contract {
  id: string;
  serviceType: ServiceType | string;
  circuitId: string;
  promotion: string;
  speed: string;
  price: number;
  expiryDate: string; // YYYY-MM-DD
  notified30?: string; // e.g., 'SENT' or ''
  notified15?: string; // e.g., 'SENT' or ''
}

export interface ContractFormData {
  serviceType: ServiceType | string;
  circuitId: string;
  promotion: string;
  speed: string;
  price: number;
  expiryDate: string; // YYYY-MM-DD
}

export interface AppSettings {
  webAppUrl: string;
  notificationEmail: string;
}

export type ContractStatusLevel = 'normal' | 'warning30' | 'urgent15' | 'expired';

export interface ContractStatusInfo {
  level: ContractStatusLevel;
  daysRemaining: number;
  label: string;
  shortLabel: string;
  topBarClass: string;
  badgeTextClass: string;
  badgeBgClass: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}
