import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const BASE_URL = 'https://legis.senado.leg.br/dadosabertos';
const MIN_INTERVAL_MS = 150;
let lastRequestAt = 0;

async function throttle() {
  const elapsed = Date.now() - lastRequestAt;
  if (elapsed < MIN_INTERVAL_MS) {
    await new Promise((r) => setTimeout(r, MIN_INTERVAL_MS - elapsed));
  }
  lastRequestAt = Date.now();
}

function extractUrn(urlDocumento) {
  if (!urlDocumento) return null;
  try {
    return new URL(urlDocumento).searchParams.get('urn');
  } catch {
    return null;
  }
}

async function querySenadoNorm({ label, tipo, numero, ano }) {
  const startedAt = Date.now();
  const queriedAt = new Date().toISOString();
  const listUrl = `${BASE_URL}/legislacao/lista.json?tipo=${encodeURIComponent(tipo)}&numero=${encodeURIComponent(numero)}&ano=${encodeURIComponent(String(ano))}`;

  await throttle();
  const listRes = await fetch(listUrl, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(12000) });
  if (!listRes.ok) {
    return { label, ok: false, status: listRes.status, error: `List HTTP ${listRes.status}`, queriedAt, durationMs: Date.now() - startedAt };
  }
  const listJson = await listRes.json();
  const rawDocs = listJson?.ListaDocumento?.documentos?.documento;
  const docs = Array.isArray(rawDocs) ? rawDocs : rawDocs ? [rawDocs] : [];
  const first = docs[0];
  if (!first?.id) {
    return { label, ok: false, status: listRes.status, error: 'Não encontrada na listagem', queriedAt, durationMs: Date.now() - startedAt };
  }

  const detailUrl = `${BASE_URL}/legislacao/${encodeURIComponent(first.id)}.json`;
  await throttle();
  const detailRes = await fetch(detailUrl, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(12000) });
  if (!detailRes.ok) {
    return { label, ok: false, status: detailRes.status, error: `Detail HTTP ${detailRes.status}`, queriedAt, durationMs: Date.now() - startedAt };
  }
  const detailJson = await detailRes.json();
  const rawDetail = detailJson?.DetalheDocumento?.documentos?.documento;
  const detailDoc = Array.isArray(rawDetail) ? rawDetail[0] : rawDetail;
  const rawPubs = detailDoc?.publicacoes?.publicacao;
  const pubs = Array.isArray(rawPubs) ? rawPubs : rawPubs ? [rawPubs] : [];
  const urlDocumento = detailDoc?.identificacao?.urlDocumento ?? null;

  return {
    label,
    ok: true,
    status: detailRes.status,
    queriedAt,
    durationMs: Date.now() - startedAt,
    sourceId: String(first.id),
    normaNome: detailDoc?.identificacao?.normaNome ?? first.normaNome ?? null,
    dataAssinatura: detailDoc?.identificacao?.dataassinatura ?? first.dataassinatura ?? null,
    urnLexml: extractUrn(urlDocumento),
    urlDocumento,
    publicacoesCount: pubs.length,
    listUrl,
    detailUrl,
  };
}

const targets = [
  { label: 'LINDB (Decreto-Lei 4.657/1942)', tipo: 'DEL', numero: '4657', ano: 1942 },
  { label: 'CDC (Lei 8.078/1990)', tipo: 'LEI', numero: '8078', ano: 1990 },
  { label: 'Decreto 9.830/2019', tipo: 'DEC', numero: '9830', ano: 2019 },
];

const results = [];
for (const t of targets) {
  results.push(await querySenadoNorm(t));
}

const outPath = resolve('scripts/legal-sources/poc_senado_result.json');
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify({ executedAt: new Date().toISOString(), results }, null, 2));

console.log(JSON.stringify(results, null, 2));
