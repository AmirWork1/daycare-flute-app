export type ClientServiceType = 'daycare' | 'flute';

export type EntryServiceType = 'daycare' | 'flute_30' | 'flute_45';

export interface ClientRates {
  daily: number;
  flute30: number;
  flute45: number;
}

export interface Client {
  id: string;
  parentName: string;
  childName: string;
  phone: string;
  serviceType: ClientServiceType;
  rates: ClientRates;
  createdAt?: number;
  updatedAt?: number;
}

export type ClientInput = Omit<Client, 'id' | 'createdAt' | 'updatedAt'>;

export interface Entry {
  id: string;
  clientId: string;
  date: string; // YYYY-MM-DD
  serviceType: EntryServiceType;
  priceSnapshot: number;
  isCancellation?: boolean;
  notes?: string;
  createdAt?: number;
}

export type EntryInput = Omit<Entry, 'id' | 'createdAt'>;

export type AppTab = 'daily' | 'clients' | 'summary';
