export type OfficialSourceCode =
  | 'senado_dados_abertos'
  | 'camara_dados_abertos'
  | 'lexml_sru'
  | 'planalto_portal'
  | 'dou_inlabs';

export interface OfficialSourceRecord {
  code: OfficialSourceCode;
  name: string;
  base_url: string;
  active: boolean;
}

export interface OfficialNormQuery {
  tipo: string;
  numero: string;
  ano: number;
}

export interface OfficialPublicationRef {
  id: string;
  tipo: string;
  fonte: string;
  data: string | null;
  urlPubOficial: string | null;
  mime: string | null;
}

export interface OfficialNormMetadata {
  sourceCode: OfficialSourceCode;
  sourceId: string;
  tipo: string;
  numero: string;
  ano: number;
  normaNome: string;
  ementa: string | null;
  dataAssinatura: string | null;
  urnLexml: string | null;
  urlDocumento: string | null;
  publicacoes: OfficialPublicationRef[];
}

export interface OfficialSourceFetchResult {
  ok: boolean;
  sourceCode: OfficialSourceCode;
  queriedAt: string;
  requestUrls: string[];
  httpStatus: number | null;
  durationMs: number;
  data: OfficialNormMetadata | null;
  error: string | null;
}

export interface OfficialSourceAdapter {
  readonly source: OfficialSourceRecord;
  readonly minIntervalMs: number;
  fetchNormMetadata(query: OfficialNormQuery): Promise<OfficialSourceFetchResult>;
}
