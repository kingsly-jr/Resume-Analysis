import type { ApiErrorCode } from "@/types/api";

export interface ClientFallbackError {
  ok: false;
  error: {
    code: ApiErrorCode;
    message: string;
    retryable: boolean;
  };
}

/**
 * Shared client fetch helper with bounded timeout and graceful non-JSON 504/503 mapping.
 */
export async function fetchApiJsonWithTimeout<TResponse extends { ok: boolean }>(
  url: string,
  init: Omit<RequestInit, "cache" | "signal">,
  options: {
    timeoutMs: number;
    timeoutMessage: string;
    networkErrorMessage: string;
  }
): Promise<TResponse | ClientFallbackError> {
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), options.timeoutMs);

  try {
    const response = await fetch(url, {
      ...init,
      cache: "no-store",
      signal: controller.signal,
    });

    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      if (!response.ok) {
        if (response.status === 504 || response.status === 408) {
          return {
            ok: false,
            error: {
              code: "TIMEOUT",
              message: options.timeoutMessage,
              retryable: true,
            },
          };
        }

        return {
          ok: false,
          error: {
            code: "AI_PROVIDER_ERROR",
            message:
              response.status === 503
                ? "AI service is currently experiencing high demand. Please retry in a moment."
                : "Unable to complete the AI request right now. Please retry.",
            retryable: true,
          },
        };
      }

      return {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Received an unexpected response format from the server.",
          retryable: true,
        },
      };
    }

    if (
      typeof data !== "object" ||
      data === null ||
      !("ok" in data) ||
      typeof (data as { ok?: unknown }).ok !== "boolean"
    ) {
      return {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Received an unexpected response format from the server.",
          retryable: true,
        },
      };
    }

    return data as TResponse;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return {
        ok: false,
        error: {
          code: "TIMEOUT",
          message: options.timeoutMessage,
          retryable: true,
        },
      };
    }

    return {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: options.networkErrorMessage,
        retryable: true,
      },
    };
  } finally {
    clearTimeout(timeoutHandle);
  }
}
