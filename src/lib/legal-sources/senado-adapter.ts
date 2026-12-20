import type {
  OfficialNormMetadata,
  OfficialNormQuery,
  OfficialPublicationRef,
  OfficialSourceAdapter,
  OfficialSourceFetchResult,
  OfficialSourceRecord,
} from '@/lib/legal-sources/types';

interface SenadoListaDocumentoItem {
  id?: string;
  tipo?: string;
  numero?: string;
  normaNome?: string;
  ementa?: string;
  dataassinatura?: string;
  anoassinatura?: string;
}

interface SenadoDetalhePublicacao {
  id?: string;
  tipo?: string;
  fonte?: string;
  data?: string;
  urlPubOficial?: string;
  mime?: string;
}

interface SenadoDetalheDocumento {
  id?: string;
  identificacao?: {
    tipo?: string;
    numero?: string;
    normaNome?: string;
    dataassinatura?: string;
    urlDocumento?: string;
  };
  publicacoes?: {
    publicacao?: SenadoDetalhePublicacao[] | SenadoDetalhePublicacao;
  };
}

function normalizeTipoForSenado(tipo: string): string {
  const upper = tipo.trim().toUpperCase();
  if (upper === 'DECRETO-LEI' || upper === 'DECRETO_LEI' || upper === 'DEL') {
    return 'DEL';
  }
  if (upper === 'DECRETO' || upper === 'DEC') {
    return 'DEC';
  }
  if (upper === 'LEI' || upper === 'LEI ORDINARIA') {
    return 'LEI';
  }
  if (upper === 'LEI COMPLEMENTAR' || upper === 'LCP') {
    return 'LCP';
  }
  return upper;
}

function extractUrnFromUrl(urlDocumento: string | undefined): string | null {
  if (!urlDocumento) return null;
  try {
    const parsed = new URL(urlDocumento);
    return parsed.searchParams.get('urn');
  } catch {
    return null;
  }
}

export class SenadoDadosAbertosAdapter implements OfficialSourceAdapter {
  readonly source: OfficialSourceRecord = {
    code: 'senado_dados_abertos',
    name: 'Dados Abertos do Senado Federal',
    base_url: 'https://legis.senado.leg.br/dadosabertos',
    active: true,
  };

  readonly minIntervalMs = 150;
  private lastRequestAt = 0;

  private async throttle(): Promise<void> {
    const elapsed = Date.now() - this.lastRequestAt;
    if (elapsed < this.minIntervalMs) {
      await new Promise((resolve) => setTimeout(resolve, this.minIntervalMs - elapsed));
    }
    this.lastRequestAt = Date.now();
  }

  async fetchNormMetadata(query: OfficialNormQuery): Promise<OfficialSourceFetchResult> {
    const startedAt = Date.now();
    const queriedAt = new Date().toISOString();
    const requestUrls: string[] = [];

    const tipo = normalizeTipoForSenado(query.tipo);
    const listUrl = `${this.source.base_url}/legislacao/lista.json?tipo=${encodeURIComponent(tipo)}&numero=${encodeURIComponent(query.numero)}&ano=${encodeURIComponent(String(query.ano))}`;
    requestUrls.push(listUrl);

    try {
      await this.throttle();
      const listRes = await fetch(listUrl, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(12000),
      });

      if (!listRes.ok) {
        return {
          ok: false,
          sourceCode: this.source.code,
          queriedAt,
          requestUrls,
          httpStatus: listRes.status,
          durationMs: Date.now() - startedAt,
          data: null,
          error: `HTTP ${listRes.status} ao consultar listagem do Senado`,
        };
      }

      const listJson = (await listRes.json()) as {
        ListaDocumento?: {
          documentos?: {
            documento?: SenadoListaDocumentoItem[] | SenadoListaDocumentoItem;
          };
        };
      };

      const rawDocs = listJson.ListaDocumento?.documentos?.documento;
      const docs = Array.isArray(rawDocs) ? rawDocs : rawDocs ? [rawDocs] : [];
      const firstDoc = docs[0];

      if (!firstDoc?.id) {
        return {
          ok: false,
          sourceCode: this.source.code,
          queriedAt,
          requestUrls,
          httpStatus: listRes.status,
          durationMs: Date.now() - startedAt,
          data: null,
          error: 'Norma não encontrada na listagem do Senado',
        };
      }

      const detailUrl = `${this.source.base_url}/legislacao/${encodeURIComponent(firstDoc.id)}.json`;
      requestUrls.push(detailUrl);

      await this.throttle();
      const detailRes = await fetch(detailUrl, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(12000),
      });

      if (!detailRes.ok) {
        return {
          ok: false,
          sourceCode: this.source.code,
          queriedAt,
          requestUrls,
          httpStatus: detailRes.status,
          durationMs: Date.now() - startedAt,
          data: null,
          error: `HTTP ${detailRes.status} ao consultar detalhamento ${firstDoc.id}`,
        };
      }

      const detailJson = (await detailRes.json()) as {
        DetalheDocumento?: {
          documentos?: {
            documento?: SenadoDetalheDocumento[] | SenadoDetalheDocumento;
          };
        };
      };

      const rawDetail = detailJson.DetalheDocumento?.documentos?.documento;
      const detailDoc = Array.isArray(rawDetail) ? rawDetail[0] : rawDetail;
      const rawPubs = detailDoc?.publicacoes?.publicacao;
      const pubsArray = Array.isArray(rawPubs) ? rawPubs : rawPubs ? [rawPubs] : [];

      const publicacoes: OfficialPublicationRef[] = pubsArray.map((pub) => ({
        id: String(pub.id ?? ''),
        tipo: String(pub.tipo ?? ''),
        fonte: String(pub.fonte ?? ''),
        data: pub.data ?? null,
        urlPubOficial: pub.urlPubOficial ?? null,
        mime: pub.mime ?? null,
      }));

      const urlDocumento = detailDoc?.identificacao?.urlDocumento ?? null;
      const metadata: OfficialNormMetadata = {
        sourceCode: this.source.code,
        sourceId: String(firstDoc.id),
        tipo: detailDoc?.identificacao?.tipo ?? firstDoc.tipo ?? tipo,
        numero: detailDoc?.identificacao?.numero ?? firstDoc.numero ?? query.numero,
        ano: query.ano,
        normaNome: detailDoc?.identificacao?.normaNome ?? firstDoc.normaNome ?? '',
        ementa: firstDoc.ementa ?? null,
        dataAssinatura: detailDoc?.identificacao?.dataassinatura ?? firstDoc.dataassinatura ?? null,
        urnLexml: extractUrnFromUrl(urlDocumento ?? undefined),
        urlDocumento,
        publicacoes,
      };

      return {
        ok: true,
        sourceCode: this.source.code,
        queriedAt,
        requestUrls,
        httpStatus: detailRes.status,
        durationMs: Date.now() - startedAt,
        data: metadata,
        error: null,
      };
    } catch (error) {
      return {
        ok: false,
        sourceCode: this.source.code,
        queriedAt,
        requestUrls,
        httpStatus: null,
        durationMs: Date.now() - startedAt,
        data: null,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
