import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";

const DEFAULT_ACERVO_DIR = path.resolve("data/acervo-legislativo");

async function withRetry(fn, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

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
    acervoDir: DEFAULT_ACERVO_DIR,
    dryRun: false,
    limit: null,
    occurrences: null,
    batchSize: 200,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--dry-run") opts.dryRun = true;
    else if (arg === "--limit") opts.limit = Number(argv[++i]);
    else if (arg === "--occurrences") opts.occurrences = argv[++i].split(",").map((s) => s.trim()).filter(Boolean);
    else if (arg === "--batch-size") opts.batchSize = Number(argv[++i]);
    else if (arg === "--acervo-dir") opts.acervoDir = path.resolve(argv[++i]);
  }
  return opts;
}

async function main() {
  const startedAt = Date.now();
  const opts = parseArgs(process.argv.slice(2));
  const catalogPath = path.join(opts.acervoDir, "catalogo.json");
  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));

  let selected = catalog;
  if (opts.occurrences?.length) {
    const wanted = new Set(opts.occurrences);
    selected = catalog.filter((item) => wanted.has(item.occurrence_id));
  } else if (opts.limit && opts.limit > 0) {
    selected = catalog.slice(0, opts.limit);
  }

  const metrics = {
    dry_run: opts.dryRun,
    occurrences_read: selected.length,
    norms_upserted: 0,
    occurrences_upserted: 0,
    devices_read: 0,
    devices_upserted: 0,
    versions_inserted: 0,
    versions_skipped: 0,
    failed: 0,
  };

  if (opts.dryRun) {
    for (const item of selected) {
      const devPath = path.join(opts.acervoDir, "normas", item.occurrence_id, "dispositivos.json");
      const devData = JSON.parse(fs.readFileSync(devPath, "utf8"));
      metrics.devices_read += devData.devices.length;
    }
    console.log(JSON.stringify({ ...metrics, elapsed_ms: Date.now() - startedAt }, null, 2));
    return;
  }

  const { url, secretKey } = loadEnvLocal();
  const supabase = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: runRow, error: runErr } = await supabase
    .from("ingestion_runs")
    .insert({ run_type: "initial_import", status: "running", metrics })
    .select("id")
    .single();
  if (runErr) throw new Error(`Falha ao iniciar ingestion_runs: ${runErr.message}`);

  try {
    for (const item of selected) {
      const devPath = path.join(opts.acervoDir, "normas", item.occurrence_id, "dispositivos.json");
      const devData = JSON.parse(fs.readFileSync(devPath, "utf8"));
      const devices = devData.devices || [];
      metrics.devices_read += devices.length;

      const { data: normRow, error: normErr } = await supabase
        .from("legal_norms")
        .upsert(
          {
            canonical_slug: item.norm_id,
            species: item.species || "Ato normativo",
            number: item.number ?? null,
            year: item.year ?? null,
            jurisdiction: item.jurisdiction || "desconhecida",
            authority: item.authority ?? null,
            title: item.title || item.norm_id,
            validation_status: item.validation_status || "unverified_against_official_sources",
          },
          { onConflict: "canonical_slug" }
        )
        .select("id")
        .single();
      if (normErr) throw new Error(`Norma ${item.norm_id}: ${normErr.message}`);
      metrics.norms_upserted += 1;

      const { data: occRow, error: occErr } = await supabase
        .from("legal_norm_occurrences")
        .upsert(
          {
            norm_id: normRow.id,
            occurrence_id: item.occurrence_id,
            provisional_norm_id: item.norm_id,
            source_sha256: item.source_sha256 || "",
            start_page: item.start_page,
            end_page: item.end_page,
            identification_status: item.identification_status || "candidate",
            extraction_completeness: item.extraction_completeness || "unconfirmed",
            validation_status: item.validation_status || "unverified_against_official_sources",
            fragments_count: item.fragments_count ?? 0,
            devices_count: devices.length,
          },
          { onConflict: "occurrence_id" }
        )
        .select("id")
        .single();
      if (occErr) throw new Error(`Ocorrência ${item.occurrence_id}: ${occErr.message}`);
      metrics.occurrences_upserted += 1;

      const idMap = new Map();
      for (let i = 0; i < devices.length; i += opts.batchSize) {
        const chunk = devices.slice(i, i + opts.batchSize);
        const payload = chunk.map((d) => ({
          occurrence_id: occRow.id,
          source_device_id: d.id,
          parent_id: d.parent_id ? (idMap.get(d.parent_id) ?? null) : null,
          device_type: d.type,
          label: d.label,
          device_order: d.order,
        }));
        const { data: upsertedDevs, error: devErr } = await supabase
          .from("legal_devices")
          .upsert(payload, { onConflict: "occurrence_id,source_device_id" })
          .select("id, source_device_id");
        if (devErr) throw new Error(`Dispositivos ${item.occurrence_id}: ${devErr.message}`);
        for (const row of upsertedDevs) {
          idMap.set(row.source_device_id, row.id);
        }
        metrics.devices_upserted += upsertedDevs.length;

        const devIds = upsertedDevs.map((r) => r.id);
        const { data: existingVers, error: verReadErr } = await supabase
          .from("legal_device_versions")
          .select("device_id, text_content")
          .in("device_id", devIds)
          .eq("version_kind", "source_unverified");
        if (verReadErr) throw new Error(`Versões ${item.occurrence_id}: ${verReadErr.message}`);

        const existingSet = new Set(existingVers.map((v) => `${v.device_id}::${v.text_content}`));
        const newVersions = [];
        for (const d of chunk) {
          const uuid = idMap.get(d.id);
          const key = `${uuid}::${d.text}`;
          if (existingSet.has(key)) {
            metrics.versions_skipped += 1;
          } else {
            newVersions.push({
              device_id: uuid,
              version_kind: "source_unverified",
              text_content: d.text,
              source_legal_state: d.source_legal_state || "nao_indicado",
              validation_status: d.validation_status || "unverified_against_official_sources",
              is_current: false,
            });
          }
        }
        if (newVersions.length > 0) {
          const { error: verInsErr } = await supabase.from("legal_device_versions").insert(newVersions);
          if (verInsErr) throw new Error(`Inserir versões ${item.occurrence_id}: ${verInsErr.message}`);
          metrics.versions_inserted += newVersions.length;
        }
      }
    }

    await supabase
      .from("ingestion_runs")
      .update({ status: "completed", finished_at: new Date().toISOString(), metrics })
      .eq("id", runRow.id);

    console.log(JSON.stringify({ run_id: runRow.id, ...metrics, elapsed_ms: Date.now() - startedAt }, null, 2));
  } catch (err) {
    metrics.failed += 1;
    await supabase
      .from("ingestion_runs")
      .update({ status: "failed", finished_at: new Date().toISOString(), metrics })
      .eq("id", runRow.id);
    throw err;
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
