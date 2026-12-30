export type ApiAuthUser = {
  id: number | string;
  email: string;
  role: string;
  full_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  phone?: string | null;
  gender?: string | null;
  date_of_birth?: string | null;
  avatar?: string | null;
  vendor_profile?: {
    business_name?: string | null;
    status?: string | null;
    commission_rate?: number | string | null;
  } | null;
};

export type ApiAuthSession = {
  token: string;
  user: ApiAuthUser;
};

const storageKey = "style-collective-api-auth";

export function getApiAuthSession(): ApiAuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const session = JSON.parse(raw) as Partial<ApiAuthSession>;
    if (typeof session.token !== "string" || !session.user || typeof session.user !== "object") {
      return null;
    }
    return session as ApiAuthSession;
  } catch {
    return null;
  }
}

export function setApiAuthSession(session: ApiAuthSession) {
  window.localStorage.setItem(storageKey, JSON.stringify(session));
}

export function clearApiAuthSession() {
  if (typeof window !== "undefined") window.localStorage.removeItem(storageKey);
}
