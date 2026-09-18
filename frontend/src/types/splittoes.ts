export interface Member {
  id: string;
  name: string;
  email: string;
  phone?: string;
}

export interface Bill {
  id: string;
  amount: number;
  desc: string;
  date: string;
  paidBy: string;
  shares: Record<string, number>;
}

export interface Group {
  id: string;
  name: string;
  members: Record<string, Member>;
  bills: Record<string, Bill>;
}

export interface AppState {
  groups: Record<string, Group>;
  activeGroupId: string | null;
}

export type PageId = 'groups' | 'members' | 'bills' | 'settlement';
