
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

type ApiResult = {
  success?: boolean;
  message?: string;
  error?: {
    message?: string;
  };
  data?: {
    accessToken?: string;
    refreshToken?: string;
  };
  accessToken?: string;
  refreshToken?: string;
};

// Share one refresh request between simultaneous API calls.
let refreshPromise: Promise<boolean> | null = null;

async function readResponse(response: Response): Promise<any> {
  const text = await response.text();

  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

function clearAuthSession() {
  sessionStorage.removeItem("accessToken");
  sessionStorage.removeItem("refreshToken");
  sessionStorage.removeItem("user");
}

async function refreshAccessToken(): Promise<boolean> {
  if (refreshPromise) {
    return refreshPromise;
  }

  const pending = (async () => {
    const refreshToken = sessionStorage.getItem("refreshToken");

    if (!refreshToken) return false;

    try {
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refreshToken }),
      });

      const result: ApiResult = await readResponse(response);
      const tokens = result.data ?? result;

      if (
        !response.ok ||
        !tokens.accessToken ||
        !tokens.refreshToken
      ) {
        return false;
      }

      sessionStorage.setItem("accessToken", tokens.accessToken);
      sessionStorage.setItem("refreshToken", tokens.refreshToken);

      return true;
    } catch {
      return false;
    }
  })();

  refreshPromise = pending;

  try {
    return await pending;
  } finally {
    if (refreshPromise === pending) {
      refreshPromise = null;
    }
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  retry = true
): Promise<T> {
  const isPublicAuthRequest =
    endpoint === "/auth/login" ||
    endpoint === "/auth/register" ||
    endpoint === "/auth/refresh";

  const accessToken =
    typeof window !== "undefined" && !isPublicAuthRequest
      ? sessionStorage.getItem("accessToken")
      : null;

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(accessToken
        ? { Authorization: `Bearer ${accessToken}` }
        : {}),
      ...options.headers,
    },
  });

  if (
    response.status === 401 &&
    retry &&
    !isPublicAuthRequest &&
    typeof window !== "undefined"
  ) {
    const refreshed = await refreshAccessToken();

    if (refreshed) {
      return apiRequest<T>(endpoint, options, false);
    }

    clearAuthSession();
    window.location.href = "/login";

    throw new Error("Session expired. Please log in again.");
  }

  const result: ApiResult = await readResponse(response);

  if (!response.ok) {
    throw new Error(
      result.error?.message ||
      result.message ||
      `Request failed with status ${response.status}`
    );
  }

  return result as T;
}
