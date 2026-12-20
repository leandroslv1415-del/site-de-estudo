import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(".env.local");
  const raw = fs.readFileSync(envPath, "utf8").replace(/^\uFEFF/, "");
  const parsed = parseEnv(raw);
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || parsed.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const secretKey = (process.env.SUPABASE_SECRET_KEY || parsed.SUPABASE_SECRET_KEY || "").trim();
  if (!url || !secretKey) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SECRET_KEY ausente.");
  }
  return { url, secretKey };
}

async function main() {
  const { url, secretKey } = loadEnvLocal();
  const supabase = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const now = new Date().toISOString();

  // Ajuste editorial pontual identificado na auditoria: evitar título popular artificial em decreto-9830-2019
  const { data: dec9830 } = await supabase
    .from("legal_norms")
    .select("id")
    .eq("canonical_slug", "decreto-9830-2019")
    .single();

  if (dec9830?.id) {
    const { error: adjErr } = await supabase
      .from("legal_norm_editorial")
      .update({
        friendly_name: "Decreto nº 9.830/2019 (Regulamento da LINDB)",
        justification: "Ajustado na auditoria da Fase 4 para refletir a denominação oficial.",
      })
      .eq("norm_id", dec9830.id);
    if (adjErr) throw new Error(`Erro ao ajustar decreto-9830-2019: ${adjErr.message}`);
  }

  // Promover registros in_review auditados para reviewed
  const { data: edData, error: edErr } = await supabase
    .from("legal_norm_editorial")
    .update({
      curation_status: "reviewed",
      reviewed_at: now,
      reviewed_by: "editorial_audit_fase4",
    })
    .eq("curation_status", "in_review")
    .select("norm_id");
  if (edErr) throw new Error(`Erro ao promover legal_norm_editorial: ${edErr.message}`);

  const { data: naData, error: naErr } = await supabase
    .from("legal_norm_areas")
    .update({
      curation_status: "reviewed",
      reviewed_at: now,
      reviewed_by: "editorial_audit_fase4",
    })
    .eq("curation_status", "in_review")
    .select("id");
  if (naErr) throw new Error(`Erro ao promover legal_norm_areas: ${naErr.message}`);

  const { data: alData, error: alErr } = await supabase
    .from("legal_norm_aliases")
    .update({ curation_status: "reviewed" })
    .eq("curation_status", "in_review")
    .select("id");
  if (alErr) throw new Error(`Erro ao promover legal_norm_aliases: ${alErr.message}`);

  const { data: relData, error: relErr } = await supabase
    .from("legal_norm_relations")
    .update({ curation_status: "reviewed" })
    .eq("curation_status", "in_review")
    .select("id");
  if (relErr) throw new Error(`Erro ao promover legal_norm_relations: ${relErr.message}`);

  const { data: hlData, error: hlErr } = await supabase
    .from("legal_editorial_highlights")
    .update({ curation_status: "reviewed" })
    .eq("curation_status", "in_review")
    .select("id");
  if (hlErr) throw new Error(`Erro ao promover legal_editorial_highlights: ${hlErr.message}`);

  console.log(
    JSON.stringify(
      {
        ok: true,
        promoted: {
          editorial: edData?.length ?? 0,
          normAreas: naData?.length ?? 0,
          aliases: alData?.length ?? 0,
          relations: relData?.length ?? 0,
          highlights: hlData?.length ?? 0,
        },
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error("ERRO FATAL:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
