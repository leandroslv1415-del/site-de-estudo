type ProbeResult =
  | { kind: "ok" }
  | { kind: "rejected" | "unavailable" | "unexpected"; status: number }
  | { kind: "network" };

/** A resposta de PostgREST para uma relação inexistente comprova que a sonda chegou ao Data API. */
export async function checkDataApi(
  configuration: { url: string; key: string },
  request: typeof fetch = fetch,
): Promise<ProbeResult> {
  try {
    const endpoint = new URL("/rest/v1/__e1_connectivity_probe__?limit=0", configuration.url);
    const response = await request(endpoint, {
      headers: { apikey: configuration.key, accept: "application/json" },
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });

    if (response.status === 404) {
      try {
        const body: unknown = await response.json();
        if (body && typeof body === "object" && "code" in body && body.code === "PGRST205") {
          return { kind: "ok" };
        }
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
      }
      return { kind: "unexpected", status: 404 };
    }

    await response.body?.cancel();
    if (response.status === 401 || response.status === 403) {
      return { kind: "rejected", status: response.status };
    }
    if (response.status >= 500 || response.status === 429) {
      return { kind: "unavailable", status: response.status };
    }
    return { kind: "unexpected", status: response.status };
  } catch {
    return { kind: "network" };
  }
}
