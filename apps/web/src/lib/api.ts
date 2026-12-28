import { queryClient } from "./query-client";

export function getApiUrl(): string {
  const url = import.meta.env.VITE_API_URL;
  if (!url && import.meta.env.PROD) {
    throw new Error("CRITICAL: VITE_API_URL is not defined in production environment.");
  }
  return url || "http://localhost:3000";
}

export function getToken(): string | null {
  return localStorage.getItem("token");
}

export function setToken(token: string): void {
  localStorage.setItem("token", token);
}

export function removeToken(): void {
  localStorage.removeItem("token");
}

export function isTokenExpired(token: string): boolean {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return true;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const payload = JSON.parse(jsonPayload);
    if (!payload.exp) return false;
    return Date.now() >= payload.exp * 1000;
  } catch {
    return true;
  }
}

export function isUserAuthenticated(): boolean {
  const token = getToken();
  if (!token) return false;
  if (isTokenExpired(token)) {
    removeToken();
    return false;
  }
  return true;
}

export function handleUnauthorized(): void {
  removeToken();
  queryClient.clear();
  if (window.location.pathname !== "/login") {
    window.location.href = "/login";
  }
}

export async function fetchOrderPdfBlob(orderId: number): Promise<Blob> {
  const token = getToken();
  const apiUrl = getApiUrl();
  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${apiUrl}/api/orders/${orderId}/pdf`, {
    credentials: "include",
    headers,
  });

  if (response.status === 401) {
    handleUnauthorized();
    throw new Error("Sesión expirada o no autorizada");
  }

  if (!response.ok) {
    let errorMsg = `Error al generar PDF (código ${response.status})`;
    try {
      const errJson = await response.json();
      if (errJson?.error) errorMsg = errJson.error;
    } catch {
      // ignore
    }
    throw new Error(errorMsg);
  }

  return await response.blob();
}

export async function openOrderPdf(orderId: number): Promise<void> {
  const blob = await fetchOrderPdfBlob(orderId);
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = `orden-${orderId}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 5000);
}

type ExportQueryValue = string | number | boolean | undefined;

function extractFilenameFromHeader(
  disposition: string | null,
  fallback: string,
): string {
  if (!disposition) return fallback;
  const match = disposition.match(/filename="?([^";]+)"?/i);
  return match?.[1] ?? fallback;
}

export async function downloadExcelExport(
  endpoint:
    | "/api/exports/orders"
    | "/api/exports/payments"
    | "/api/exports/accounting",
  params: Record<string, ExportQueryValue>,
  fallbackFilename: string,
): Promise<void> {
  const token = getToken();
  const apiUrl = getApiUrl();
  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      searchParams.set(key, String(value));
    }
  }

  const queryString = searchParams.toString();
  const url = queryString
    ? `${apiUrl}${endpoint}?${queryString}`
    : `${apiUrl}${endpoint}`;

  const response = await fetch(url, {
    credentials: "include",
    headers,
  });

  if (response.status === 401) {
    handleUnauthorized();
    throw new Error("Sesión expirada o no autorizada");
  }

  if (!response.ok) {
    let errorMsg = `Error al generar archivo Excel (código ${response.status})`;
    try {
      const errJson = await response.json();
      if (errJson?.error) errorMsg = errJson.error;
    } catch {
      // ignore
    }
    throw new Error(errorMsg);
  }

  const blob = await response.blob();
  const filename = extractFilenameFromHeader(
    response.headers.get("Content-Disposition"),
    fallbackFilename,
  );

  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 5000);
}
