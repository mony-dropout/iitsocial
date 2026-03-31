const TURNSTILE_SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

type TurnstileVerificationResponse = {
  success: boolean;
  action?: string;
  hostname?: string;
  ["error-codes"]?: string[];
};

function getAllowedTurnstileHostnames() {
  try {
    const appUrl = new URL(process.env.APP_BASE_URL ?? "https://iitsocial.com");
    const hostname = appUrl.hostname;

    return new Set(
      hostname.startsWith("www.")
        ? [hostname, hostname.slice(4)]
        : [hostname, `www.${hostname}`],
    );
  } catch {
    return new Set(["iitsocial.com", "www.iitsocial.com"]);
  }
}

export async function verifyTurnstileToken(input: {
  token: string;
  remoteIp?: string | null;
  expectedAction?: string;
}) {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;
  if (!secretKey) {
    return { ok: false as const, error: "signup verification is not configured" };
  }

  const body = new URLSearchParams({
    secret: secretKey,
    response: input.token,
  });

  if (input.remoteIp) {
    body.set("remoteip", input.remoteIp);
  }

  let payload: TurnstileVerificationResponse;

  try {
    const response = await fetch(TURNSTILE_SITEVERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
      cache: "no-store",
    });

    if (!response.ok) {
      return { ok: false as const, error: "verification service unavailable" };
    }

    payload = (await response.json()) as TurnstileVerificationResponse;
  } catch {
    return { ok: false as const, error: "verification service unavailable" };
  }

  if (!payload.success) {
    return { ok: false as const, error: "please complete verification" };
  }

  if (input.expectedAction && payload.action && payload.action !== input.expectedAction) {
    return { ok: false as const, error: "verification failed" };
  }

  const allowedHostnames = getAllowedTurnstileHostnames();
  if (!payload.hostname || !allowedHostnames.has(payload.hostname)) {
    return { ok: false as const, error: "verification failed" };
  }

  return { ok: true as const };
}

export function getRequestRemoteIp(request: Request) {
  return request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
}
