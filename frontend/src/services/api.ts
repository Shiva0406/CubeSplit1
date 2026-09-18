/**
 * ============================================================
 * API SERVICE LAYER
 * ============================================================
 * This file centralizes backend calls for the Splitos FastAPI
 * service running on localhost:8000.
 * ============================================================
 */

const getApiBaseUrl = (): string => {
  const configured = (import.meta.env.VITE_API_BASE_URL || '').trim();
  return configured.replace(/\/$/, '');
};

const API_BASE_URL = getApiBaseUrl();

export const isRemoteBackendConfigured = (): boolean => Boolean(API_BASE_URL);

const buildApiUrl = (path: string): string => {
  if (!API_BASE_URL) {
    throw new Error('Backend URL is not configured. Set VITE_API_BASE_URL in your environment.');
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
};

const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('auth_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const clearAuth = () => {
  if (localStorage.getItem('auth_token')) {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('current_user');
  }
};

const handleUnauthorized = () => {
  clearAuth();
  if (typeof window !== 'undefined') {
    window.location.href = '/login';
  }
};

const getJson = async <T>(url: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(url, init);
  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized();
      throw new Error('Unauthorized');
    }
    const message = await response.text();
    throw new Error(message || 'Request failed');
  }
  return response.json() as Promise<T>;
};

const getText = async (url: string, init?: RequestInit): Promise<string> => {
  const response = await fetch(url, init);
  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized();
      throw new Error('Unauthorized');
    }
    const message = await response.text();
    throw new Error(message || 'Request failed');
  }
  return response.text();
};

const parseAuthError = (error: unknown): never => {
  if (error instanceof Error) throw error;
  throw new Error('Request failed');
};

const normalizeUser = (user: Record<string, unknown>): User => ({
  id: String(user.id ?? ''),
  email: String(user.email ?? ''),
  name: String(user.name ?? ''),
  avatar: typeof user.avatar === 'string' ? user.avatar : undefined,
});

export const mapBackendGroupToFrontendGroup = (group: any): Group => {
  const members: Record<string, Member> = {};
  (group.members || []).forEach((m: any, index: number) => {
    if (!m) return;
    if (typeof m === 'string') {
      members[m] = {
        id: m,
        name: `Member ${index + 1}`,
        email: `${m}@example.com`,
      };
    } else {
      const id = String(m.id || `member_${index}`);
      members[id] = {
        id,
        name: String(m.name || `Member ${index + 1}`),
        email: String(m.email || `${id}@example.com`),
      };
    }
  });

  const bills: Record<string, Bill> = {};
  (group.bills || []).forEach((b: any, index: number) => {
    if (!b) return;
    if (typeof b === 'string') {
      bills[b] = {
        id: b,
        amount: 0,
        desc: 'Imported bill',
        date: new Date().toISOString(),
        paidBy: Object.keys(members)[0] || '',
        shares: {},
      };
    } else {
      const id = String(b.id || `bill_${index}`);
      bills[id] = {
        id,
        amount: Number(b.amount || 0),
        desc: b.description || 'Imported bill',
        date: b.date || new Date().toISOString(),
        paidBy: b.paid_by || b.created_by || Object.keys(members)[0] || '',
        shares: b.shares || {},
      };
    }
  });

  return {
    id: group.id,
    name: group.name,
    members,
    bills,
  };
};

export const mapBackendBillToFrontendBill = (bill: any): Bill => ({
  id: bill.id,
  amount: Number(bill.amount || 0),
  desc: bill.description || 'Imported bill',
  date: new Date().toISOString(),
  paidBy: bill.paid_by || '',
  shares: {},
});

// ============================================================
// AUTH
// ============================================================

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

import type { Group, Member, Bill } from '@/types/splittoes';

/**
 * TODO: AWS — POST ${API_BASE_URL}/auth/signup
 * Lambda: handles user creation in MongoDB, returns JWT
 * Body: { email, password, name }
 */
export const signup = async (email: string, password: string, name: string): Promise<AuthResponse> => {
  try {
    const response = await getJson<{ access_token: string }>(buildApiUrl('/auth/signup'), {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ email, password, name }),
    });

    const token = response.access_token;
    localStorage.setItem('auth_token', token);

    const user = normalizeUser({
      id: response.user?.id || email,
      email,
      name: response.user?.name || name,
      avatar: response.user?.avatar,
    });

    localStorage.setItem('current_user', JSON.stringify(user));
    return { user, token };
  } catch (error) {
    parseAuthError(error);
  }
};

/**
 * TODO: AWS — POST ${API_BASE_URL}/auth/login
 * Lambda: validates credentials in MongoDB, returns JWT
 * Body: { email, password }
 */
export const login = async (email: string, password: string): Promise<AuthResponse> => {
  try {
    const form = new URLSearchParams({ username: email, password });
    const response = await getJson<{ access_token: string }>(buildApiUrl('/auth/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });

    const token = response.access_token;
    localStorage.setItem('auth_token', token);

    const user = await fetchCurrentUser();
    return { user, token };
  } catch (error) {
    parseAuthError(error);
  }
};

export const fetchCurrentUser = async (): Promise<User> => {
  const token = localStorage.getItem('auth_token');
  if (!token) throw new Error('Unauthorized');
  const response = await getJson<any>(buildApiUrl('/auth/me'), {
    headers: getAuthHeaders(),
  });
  const user = normalizeUser(response);
  localStorage.setItem('current_user', JSON.stringify(user));
  return user;
};

/**
 * TODO: AWS — POST ${API_BASE_URL}/auth/logout
 * Lambda: invalidates the JWT session
 */
export const logout = async (): Promise<void> => {
  clearAuth();
};

/**
 * TODO: AWS — GET ${API_BASE_URL}/auth/me
 * Lambda: validates JWT, returns user from MongoDB
 */
export const getCurrentUser = (): User | null => {
  const stored = localStorage.getItem('current_user');
  return stored ? JSON.parse(stored) : null;
};

// ============================================================
// USER PROFILE
// ============================================================

/**
 * TODO: AWS — PUT ${API_BASE_URL}/users/${userId}
 * Lambda: updates user profile in MongoDB
 * Body: { name, avatar }
 * For avatar: upload to S3 first, then store the S3 URL
 */
export const updateProfile = async (userId: string, data: Partial<User>): Promise<User> => {
  const token = localStorage.getItem('auth_token');
  if (!token) throw new Error('Unauthorized');

  const response = await getJson<any>(buildApiUrl(`/users/${userId}`), {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  const updated = normalizeUser(response);
  localStorage.setItem('current_user', JSON.stringify(updated));
  return updated;
};

/**
 * TODO: AWS — PUT presigned S3 URL
 * Lambda: GET ${API_BASE_URL}/upload/avatar — returns presigned S3 upload URL
 * Then PUT the file directly to S3 using the presigned URL
 * Finally call updateProfile with the resulting S3 object URL
 */
export const uploadAvatar = async (_file: File): Promise<string> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.readAsDataURL(_file);
  });
};

// ============================================================
// GROUPS — Sync-Ready API Layer
// ============================================================
// When connected to AWS, all group data lives in MongoDB.
// Multiple users see the same group because MongoDB is the
// single source of truth. localStorage is only used for mock.

export const fetchGroups = async (): Promise<Group[]> => {
  const token = localStorage.getItem('auth_token');
  const response = await getJson<any[]>(buildApiUrl('/groups'), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  return response.map(mapBackendGroupToFrontendGroup);
};

/**
 * TODO: AWS — POST ${API_BASE_URL}/groups
 * Lambda: creates group in MongoDB, adds creator as admin member
 * Body: { name }
 */
export const createGroup = async (name: string): Promise<Group> => {
  const token = localStorage.getItem('auth_token');
  const response = await getJson<any>(buildApiUrl('/groups'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ name }),
  });
  return mapBackendGroupToFrontendGroup(response);
};

/**
 * TODO: AWS — PUT ${API_BASE_URL}/groups/${groupId}
 * Lambda: updates group name in MongoDB
 * Body: { name }
 */
export const updateGroupApi = async (groupId: string, name: string): Promise<void> => {
  const token = localStorage.getItem('auth_token');
  await getText(`${API_BASE_URL}/groups/${groupId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ name }),
  });
};

/**
 * TODO: AWS — DELETE ${API_BASE_URL}/groups/${groupId}
 * Lambda: deletes group from MongoDB (only admin can delete)
 */
export const deleteGroupApi = async (groupId: string): Promise<void> => {
  const token = localStorage.getItem('auth_token');
  await getText(`${API_BASE_URL}/groups/${groupId}`, {
    method: 'DELETE',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
};

// ============================================================
// MEMBERS — Multi-User Sync (The Key Feature)
// ============================================================
// Adding a member by email triggers:
// 1. If user exists in MongoDB → add to group + send push notification
// 2. If user does NOT exist → send invite email via SES
// Either way, the data syncs across all group members via polling.

/**
 * TODO: AWS — POST ${API_BASE_URL}/groups/${groupId}/members
 * Lambda: adds member by email. If not registered, sends SES invite.
 * Body: { email }
 * Response: { status: "added" } or { status: "invited" }
 *
 * THIS IS THE CORE SYNC ENDPOINT:
 * - Writes to MongoDB (shared source of truth)
 * - Sends FCM push to the added user
 * - Creates notification record for polling
 * - The added user sees the group on their next poll cycle (≤30s)
 */
export const addMemberByEmail = async (
  groupId: string,
  email: string,
  name: string,
  phone?: string
): Promise<Group> => {
  const token = localStorage.getItem('auth_token');
  const response = await getJson<any>(buildApiUrl(`/groups/${groupId}/members`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ email, name, phone }),
  });
  return mapBackendGroupToFrontendGroup(response);
};

/**
 * TODO: AWS — DELETE ${API_BASE_URL}/groups/${groupId}/members/${userId}
 * Lambda: removes member from group in MongoDB
 */
export const removeMember = async (groupId: string, userId: string): Promise<void> => {
  const token = localStorage.getItem('auth_token');
  await getText(buildApiUrl(`/groups/${groupId}/members/${userId}`), {
    method: 'DELETE',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
};

// ============================================================
// EXPENSES — Synced Across All Group Members
// ============================================================

/**
 * TODO: AWS — POST ${API_BASE_URL}/groups/${groupId}/expenses
 * Lambda: creates expense in MongoDB + notifies all group members
 * Body: { description, amount, paidBy, splits: [{ userId, amount }] }
 *
 * After creation, Lambda:
 * 1. Inserts expense in MongoDB
 * 2. Sends FCM push to all group members (except creator)
 * 3. Creates notification records for polling
 * 4. All members see the new expense on next poll
 */
export const createExpenseApi = async (
  groupId: string,
  expense: Omit<Bill, 'id'>
): Promise<Bill> => {
  const token = localStorage.getItem('auth_token');
  const response = await getJson<any>(buildApiUrl('/bills'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      description: expense.desc,
      amount: expense.amount,
      paid_by: expense.paidBy,
      group_id: groupId,
    }),
  });
  return mapBackendBillToFrontendBill(response);
};

/**
 * TODO: AWS — GET ${API_BASE_URL}/groups/${groupId}/balances
 * Lambda: calculates who owes whom from all expenses in MongoDB
 * Returns: { balances: Record<userId, amount>, settlements: [...] }
 */
export const getBalances = async (groupId: string): Promise<any> => {
  const token = localStorage.getItem('auth_token');
  return getJson<any>(buildApiUrl(`/groups/${groupId}/balances`), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
};

/**
 * GET /groups/{groupId}/settle — returns totals, per_share, members, settlements
 */
export const getSettlement = async (groupId: string): Promise<any> => {
  const token = localStorage.getItem('auth_token');
  return getJson<any>(buildApiUrl(`/groups/${groupId}/settle`), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
};

// ============================================================
// NOTIFICATIONS — Polling for Multi-User Sync
// ============================================================

/**
 * TODO: AWS — GET ${API_BASE_URL}/notifications/poll?since=ISO_DATE
 * Lambda: returns unread notifications since the given timestamp
 *
 * This is how User B discovers that User A added them to a group:
 * 1. User A adds User B → Lambda writes notification to MongoDB
 * 2. User B's app polls this endpoint every 30s
 * 3. Returns new notifications → app refreshes affected data
 *
 * Notification types that trigger data refresh:
 * - "new_group"   → re-fetch GET /groups
 * - "new_expense" → re-fetch GET /groups/{id}/expenses
 * - "new_member"  → re-fetch group member list
 * - "reminder"    → show balance reminder toast
 */
export const pollNotifications = async (
  since: string
): Promise<{ notifications: any[]; timestamp: string }> => {
  const token = localStorage.getItem('auth_token');
  return getJson<{ notifications: any[]; timestamp: string }>(
    `${API_BASE_URL}/notifications/poll?since=${encodeURIComponent(since)}`,
    { headers: token ? { Authorization: `Bearer ${token}` } : {} }
  );
};

/**
 * TODO: AWS — PUT ${API_BASE_URL}/notifications/${id}/read
 * Lambda: marks a notification as read in MongoDB
 */
export const markNotificationRead = async (notificationId: string): Promise<void> => {
  const token = localStorage.getItem('auth_token');
  await getText(buildApiUrl(`/notifications/${notificationId}/read`), {
    method: 'PUT',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
};

// ============================================================
// FCM TOKEN REGISTRATION
// ============================================================

/**
 * TODO: AWS — POST ${API_BASE_URL}/users/me/fcm-token
 * Lambda: stores the FCM device token in user's fcmTokens[] in MongoDB
 * Body: { token }
 *
 * Call this after:
 * 1. User grants notification permission
 * 2. Firebase returns a device token
 * 3. Send token to backend so Lambda can push to this device
 */
export const registerFcmToken = async (fcmToken: string): Promise<void> => {
  const token = localStorage.getItem('auth_token');
  await getText(buildApiUrl('/users/me/fcm-token'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ token: fcmToken }),
  });
};
