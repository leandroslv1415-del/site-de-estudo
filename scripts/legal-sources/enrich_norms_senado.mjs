import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";

const SENADO_BASE_URL = "https://legis.senado.leg.br/dadosabertos";
const SOURCE_RECORD = {
  code: "senado_dados_abertos",
  name: "Dados Abertos do Senado Federal",
  base_url: SENADO_BASE_URL,
  active: true,
};
const MIN_INTERVAL_MS = 180;
let lastRequestAt = 0;

function loadEnvLocal() {
  const envPath = path.resolve(".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local não encontrado na raiz do projeto.");
  }
  const raw = fs.readFileSync(envPath, "utf8").replace(/^\uFEFF/, "");
  const parsed = parseEnv(raw);
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || parsed.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const secretKey = (process.env.SUPABASE_SECRET_KEY || parsed.SUPABASE_SECRET_KEY || "").trim();
  if (!url || !secretKey) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SECRET_KEY ausente.");
  }
  return { url, secretKey };
}

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    limit: null,
    slugs: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--dry-run") opts.dryRun = true;
    else if (arg === "--limit") opts.limit = Number(argv[++i]);
    else if (arg === "--slugs") opts.slugs = argv[++i].split(",").map((s) => s.trim()).filter(Boolean);
  }
  return opts;
}

function mapSpeciesToSenadoTipo(species) {
  const s = (species || "").trim().toLowerCase();
  if (s === "lei") return "LEI";
  if (s === "decreto") return "DEC";
  if (s === "decreto-lei") return "DEL";
  if (s === "lei complementar") return "LCP";
  if (s === "emenda constitucional") return "EMC";
  if (s === "medida provisória" || s === "medida provisoria") return "MPV";
  return null;
}

async function throttle() {
  const elapsed = Date.now() - lastRequestAt;
  if (elapsed < MIN_INTERVAL_MS) {
    await new Promise((r) => setTimeout(r, MIN_INTERVAL_MS - elapsed));
  }
  lastRequestAt = Date.now();
}

async function fetchJsonWithRetry(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    await throttle();
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(12000),
      });
      if (res.status === 429 || res.status >= 500) {
        if (attempt === retries) return { ok: false, status: res.status, json: null, error: `HTTP ${res.status}` };
        await new Promise((r) => setTimeout(r, 1000 * attempt));
        continue;
      }
      if (!res.ok) {
        return { ok: false, status: res.status, json: null, error: `HTTP ${res.status}` };
      }
      const json = await res.json();
      return { ok: true, status: res.status, json, error: null };
    } catch (err) {
      if (attempt === retries) {
        return { ok: false, status: null, json: null, error: err instanceof Error ? err.message : String(err) };
      }
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

function extractUrn(urlDocumento) {
  if (!urlDocumento) return null;
  try {
    return new URL(urlDocumento).searchParams.get("urn");
  } catch {
    return null;
  }
}

function parseBrDateToIso(brDate) {
  if (!brDate || typeof brDate !== "string") return null;
  const match = brDate.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function normalizeNum(val) {
  return String(val ?? "").replace(/\D/g, "").replace(/^0+/, "");
}

async function querySenado(tipo, number, year) {
  const listUrl = `${SENADO_BASE_URL}/legislacao/lista.json?tipo=${encodeURIComponent(tipo)}&numero=${encodeURIComponent(number)}&ano=${encodeURIComponent(String(year))}`;
  const listRes = await fetchJsonWithRetry(listUrl);
  if (!listRes.ok) {
    return { ok: false, reason: "http_error", error: listRes.error, listUrl };
  }
  const rawDocs = listRes.json?.ListaDocumento?.documentos?.documento;
  const docs = Array.isArray(rawDocs) ? rawDocs : rawDocs ? [rawDocs] : [];
  const exactMatches = docs.filter(
    (d) => normalizeNum(d.numero) === normalizeNum(number) && String(d.anoassinatura ?? "") === String(year)
  );
  if (exactMatches.length === 0) {
    return { ok: false, reason: "not_found", error: "Nenhuma correspondência exata na listagem do Senado", listUrl };
  }
  if (exactMatches.length > 1) {
    return { ok: false, reason: "ambiguous", error: `${exactMatches.length} correspondências exatas retornadas`, listUrl };
  }

  const first = exactMatches[0];
  const detailUrl = `${SENADO_BASE_URL}/legislacao/${encodeURIComponent(first.id)}.json`;
  const detailRes = await fetchJsonWithRetry(detailUrl);
  if (!detailRes.ok) {
    return { ok: false, reason: "http_error", error: detailRes.error, listUrl, detailUrl };
  }
  const rawDetail = detailRes.json?.DetalheDocumento?.documentos?.documento;
  const detailDoc = Array.isArray(rawDetail) ? rawDetail[0] : rawDetail;
  const rawPubs = detailDoc?.publicacoes?.publicacao;
  const pubs = Array.isArray(rawPubs) ? rawPubs : rawPubs ? [rawPubs] : [];
  const urlDocumento = detailDoc?.identificacao?.urlDocumento ?? null;
  const mainPub = pubs.find((p) => p.tipo === "PUB") || pubs[0] || null;

  return {
    ok: true,
    listUrl,
    detailUrl,
    queriedAt: new Date().toISOString(),
    sourceId: String(first.id),
    normaNome: detailDoc?.identificacao?.normaNome ?? first.normaNome ?? null,
    ementa: first.ementa ?? null,
    dataAssinaturaIso: parseBrDateToIso(detailDoc?.identificacao?.dataassinatura ?? first.dataassinatura),
    publicationDateIso: parseBrDateToIso(mainPub?.data),
    urnLexml: extractUrn(urlDocumento),
    urlDocumento,
    publicacoes: pubs.map((p) => ({
      id: String(p.id ?? ""),
      tipo: String(p.tipo ?? ""),
      fonte: String(p.fonte ?? ""),
      data: p.data ?? null,
      urlPubOficial: p.urlPubOficial ?? null,
      idBinario: p.idBinario ? String(p.idBinario) : null,
      mime: p.mime ?? null,
    })),
  };
}

async function main() {
  const startedAt = Date.now();
  const opts = parseArgs(process.argv.slice(2));
  const { url, secretKey } = loadEnvLocal();
  const supabase = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (!opts.dryRun) {
    const { error: srcErr } = await supabase
      .from("official_sources")
      .upsert(SOURCE_RECORD, { onConflict: "code" });
    if (srcErr) throw new Error(`Erro ao registrar official_sources: ${srcErr.message}`);
  }

  async function withDbRetry(fn, retries = 3) {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const res = await fn();
        if (res?.error && attempt < retries) {
          await new Promise((r) => setTimeout(r, 1000 * attempt));
          continue;
        }
        return res;
      } catch (err) {
        if (attempt === retries) throw err;
        await new Promise((r) => setTimeout(r, 1000 * attempt));
      }
    }
  }

  let norms = [];
  if (opts.slugs?.length) {
    const { data, error } = await supabase
      .from("legal_norms")
      .select("id, canonical_slug, species, number, year, ementa, official_identifiers, publication_date, validation_status")
      .in("canonical_slug", opts.slugs)
      .order("canonical_slug", { ascending: true });
    if (error) throw new Error(`Erro ao consultar legal_norms: ${error.message}`);
    norms = data || [];
  } else {
    const pageSize = 1000;
    let from = 0;
    while (true) {
      const to = opts.limit && opts.limit > 0
        ? Math.min(from + pageSize - 1, opts.limit - 1)
        : from + pageSize - 1;
      const { data, error } = await supabase
        .from("legal_norms")
        .select("id, canonical_slug, species, number, year, ementa, official_identifiers, publication_date, validation_status")
        .order("canonical_slug", { ascending: true })
        .range(from, to);
      if (error) throw new Error(`Erro ao consultar legal_norms: ${error.message}`);
      if (!data?.length) break;
      norms.push(...data);
      if (data.length < pageSize || (opts.limit && norms.length >= opts.limit)) break;
      from += pageSize;
    }
  }

  let runId = null;
  if (!opts.dryRun) {
    const { data: runRow, error: runErr } = await supabase
      .from("ingestion_runs")
      .insert({
        run_type: "official_sync",
        status: "running",
        metrics: { dry_run: false, selected_count: norms.length, source_code: SOURCE_RECORD.code },
      })
      .select("id")
      .single();
    if (runErr) throw new Error(`Erro ao criar ingestion_runs: ${runErr.message}`);
    runId = runRow.id;
  }

  const metrics = {
    dry_run: opts.dryRun,
    norms_read: norms.length,
    norms_enriched: 0,
    norms_skipped_idempotent: 0,
    norms_unmapped_or_missing_keys: 0,
    norms_not_found_or_ambiguous: 0,
    errors: 0,
  };

  const details = [];

  let processed = 0;
  for (const norm of norms) {
    processed++;
    if (processed % 50 === 0 || processed === norms.length) {
      console.error(`[progresso] ${processed}/${norms.length} (enriched=${metrics.norms_enriched}, skipped=${metrics.norms_skipped_idempotent}, unmapped=${metrics.norms_unmapped_or_missing_keys}, not_found=${metrics.norms_not_found_or_ambiguous}, errors=${metrics.errors})`);
    }

    const currentIds = norm.official_identifiers && typeof norm.official_identifiers === "object"
      ? norm.official_identifiers
      : {};

    if (
      norm.validation_status === "official_metadata_linked" &&
      currentIds.urn_lexml &&
      currentIds.senado?.source_id
    ) {
      metrics.norms_skipped_idempotent++;
      details.push({ slug: norm.canonical_slug, status: "skipped_idempotent", urn: currentIds.urn_lexml, sourceId: currentIds.senado.source_id });
      continue;
    }

    const senadoTipo = mapSpeciesToSenadoTipo(norm.species);
    if (!senadoTipo || !norm.number || !norm.year) {
      metrics.norms_unmapped_or_missing_keys++;
      details.push({ slug: norm.canonical_slug, status: "audit_unmapped", species: norm.species });
      if (!opts.dryRun) {
        await withDbRetry(() =>
          supabase.from("legal_audit_items").insert({
            run_id: runId,
            category: "official_metadata_sync",
            severity: "warning",
            details: {
              canonical_slug: norm.canonical_slug,
              reason: "unmapped_species_or_missing_number_year",
              species: norm.species,
              number: norm.number,
              year: norm.year,
            },
          })
        );
      }
      continue;
    }

    const res = await querySenado(senadoTipo, norm.number, norm.year);
    if (!res.ok) {
      if (res.reason === "http_error") metrics.errors++;
      else metrics.norms_not_found_or_ambiguous++;
      details.push({ slug: norm.canonical_slug, status: res.reason, error: res.error });
      if (!opts.dryRun) {
        await withDbRetry(() =>
          supabase.from("legal_audit_items").insert({
            run_id: runId,
            category: "official_metadata_sync",
            severity: res.reason === "http_error" ? "error" : "warning",
            details: {
              canonical_slug: norm.canonical_slug,
              reason: res.reason,
              error: res.error,
              list_url: res.listUrl,
            },
          })
        );
      }
      continue;
    }

    const alreadySynced =
      currentIds.urn_lexml === res.urnLexml &&
      currentIds.senado?.source_id === res.sourceId &&
      norm.validation_status === "official_metadata_linked";

    if (alreadySynced) {
      metrics.norms_skipped_idempotent++;
      details.push({ slug: norm.canonical_slug, status: "skipped_idempotent", urn: res.urnLexml, sourceId: res.sourceId });
      continue;
    }

    const updatedIdentifiers = {
      ...currentIds,
      urn_lexml: res.urnLexml,
      senado: {
        source_code: SOURCE_RECORD.code,
        source_id: res.sourceId,
        norma_nome: res.normaNome,
        url_documento: res.urlDocumento,
        data_assinatura: res.dataAssinaturaIso,
        publicacoes_dou: res.publicacoes,
        queried_at: res.queriedAt,
      },
    };

    const updatePayload = {
      official_identifiers: updatedIdentifiers,
      validation_status: "official_metadata_linked",
      updated_at: new Date().toISOString(),
    };
    if (!norm.ementa && res.ementa) {
      updatePayload.ementa = res.ementa;
    }
    if (!norm.publication_date && res.publicationDateIso) {
      updatePayload.publication_date = res.publicationDateIso;
    }

    if (!opts.dryRun) {
      const { error: updErr } = await withDbRetry(() =>
        supabase
          .from("legal_norms")
          .update(updatePayload)
          .eq("id", norm.id)
      );
      if (updErr) {
        metrics.errors++;
        details.push({ slug: norm.canonical_slug, status: "update_error", error: updErr.message });
        continue;
      }
    }

    metrics.norms_enriched++;
    details.push({
      slug: norm.canonical_slug,
      status: opts.dryRun ? "would_enrich" : "enriched",
      urn: res.urnLexml,
      sourceId: res.sourceId,
      publicationDate: updatePayload.publication_date ?? norm.publication_date,
    });
  }

  const durationMs = Date.now() - startedAt;
  if (!opts.dryRun && runId) {
    await supabase
      .from("ingestion_runs")
      .update({
        status: metrics.errors > 0 ? "partial" : "completed",
        finished_at: new Date().toISOString(),
        metrics: { ...metrics, duration_ms: durationMs },
      })
      .eq("id", runId);
  }

  console.log(JSON.stringify({ runId, durationMs, metrics, details: norms.length <= 50 ? details : undefined }, null, 2));
}

main().catch((err) => {
  console.error("ERRO FATAL:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
