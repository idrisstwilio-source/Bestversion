/**
 * Get the API base URL
 * In development: uses current origin (empty string) to make relative requests
 * In production: uses the configured VITE_API_BASE or current origin
 */
export function getApiBaseUrl(): string {
  const envBase = import.meta.env.VITE_API_BASE;
  
  // If VITE_API_BASE is explicitly set, use it
  if (envBase && typeof envBase === 'string' && envBase.trim()) {
    return envBase.replace(/\/$/, '');
  }
  
  // Otherwise use relative URLs (current origin)
  return '';
}

/**
 * Construct a full API URL
 */
export function getApiUrl(path: string): string {
  const base = getApiBaseUrl();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return base ? `${base}${cleanPath}` : cleanPath;
}

/**
 * Make an API request with proper error handling
 */
export async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<{ data?: T; error?: string; status?: number }> {
  try {
    const url = getApiUrl(path);
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.error || errorMessage;
      } catch (e) {
        const text = await response.text();
        if (text) errorMessage = text;
      }
      return { error: errorMessage, status: response.status };
    }

    const data = await response.json();
    return { data };
  } catch (error: any) {
    console.error(`API request failed for ${path}:`, error);
    return {
      error: error?.message || 'Network error - unable to reach the server',
    };
  }
}
