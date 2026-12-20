import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";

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

const CATEGORIES = [
  { slug: "constituicao-atos", name: "Constituição e atos constitucionais", description: "Constituição Federal, ADCT e Emendas Constitucionais.", display_order: 1 },
  { slug: "codigo", name: "Código", description: "Códigos normativos estruturantes.", display_order: 2 },
  { slug: "estatuto", name: "Estatuto", description: "Estatutos jurídicos e marcos protetivos.", display_order: 3 },
  { slug: "consolidacao", name: "Consolidação", description: "Consolidações legislativas.", display_order: 4 },
  { slug: "lei-estruturante", name: "Lei estruturante", description: "Leis gerais e estruturantes de uma área.", display_order: 5 },
  { slug: "lei-especial", name: "Lei especial", description: "Leis especiais e temáticas.", display_order: 6 },
  { slug: "regulamentos-outros", name: "Regulamentos e outros atos", description: "Decretos regulamentares, portarias, resoluções e atos infralegais.", display_order: 7 },
];

const AREAS = [
  { slug: "direito-constitucional", name: "Direito Constitucional", display_order: 1, is_featured_home: true },
  { slug: "direito-civil", name: "Direito Civil", display_order: 2, is_featured_home: true },
  { slug: "direito-processual-civil", name: "Direito Processual Civil", display_order: 3, is_featured_home: true },
  { slug: "direito-penal", name: "Direito Penal", display_order: 4, is_featured_home: true },
  { slug: "direito-processual-penal", name: "Direito Processual Penal", display_order: 5, is_featured_home: true },
  { slug: "direito-administrativo", name: "Direito Administrativo", display_order: 6, is_featured_home: true },
  { slug: "direito-tributario", name: "Direito Tributário", display_order: 7, is_featured_home: true },
  { slug: "direito-do-trabalho", name: "Direito do Trabalho", display_order: 8, is_featured_home: true },
  { slug: "direito-empresarial", name: "Direito Empresarial", display_order: 9, is_featured_home: false },
  { slug: "direito-do-consumidor", name: "Direito do Consumidor", display_order: 10, is_featured_home: false },
  { slug: "direito-previdenciario", name: "Direito Previdenciário", display_order: 11, is_featured_home: false },
  { slug: "direito-ambiental", name: "Direito Ambiental", display_order: 12, is_featured_home: false },
  { slug: "direito-eleitoral", name: "Direito Eleitoral", display_order: 13, is_featured_home: false },
  { slug: "direito-internacional", name: "Direito Internacional", display_order: 14, is_featured_home: false },
  { slug: "direitos-humanos", name: "Direitos Humanos", display_order: 15, is_featured_home: true },
  { slug: "direito-digital", name: "Direito Digital", display_order: 16, is_featured_home: false },
];

const SUBAREAS = [
  { slug: "familia", name: "Família", parentSlug: "direito-civil", display_order: 1 },
  { slug: "execucao-penal", name: "Execução Penal", parentSlug: "direito-penal", display_order: 1 },
  { slug: "legislacao-penal-especial", name: "Legislação Penal Especial", parentSlug: "direito-penal", display_order: 2 },
  { slug: "processo-do-trabalho", name: "Processo do Trabalho", parentSlug: "direito-do-trabalho", display_order: 1 },
  { slug: "crianca-e-adolescente", name: "Criança e Adolescente", parentSlug: "direitos-humanos", display_order: 1 },
  { slug: "pessoa-idosa", name: "Pessoa Idosa", parentSlug: "direitos-humanos", display_order: 2 },
  { slug: "pessoa-com-deficiencia", name: "Pessoa com Deficiência", parentSlug: "direitos-humanos", display_order: 3 },
];

// Matriz das 50 normas (todas com curation_status = 'in_review')
const CURATED_NORMS = [
  {
    slug: "constituicao-federal-1988",
    friendly_name: "Constituição Federal",
    short_code: "CF",
    category: "constituicao-atos",
    areas: [{ slug: "direito-constitucional", primary: true, relevance: "essential", base: true, order: 1 }],
    aliases: [
      { text: "CF/88", type: "acronym" },
      { text: "Constituição da República", type: "alternative_term" },
    ],
  },
  {
    slug: "adct-1988",
    friendly_name: "Ato das Disposições Constitucionais Transitórias",
    short_code: "ADCT",
    category: "constituicao-atos",
    areas: [{ slug: "direito-constitucional", primary: true, relevance: "essential", base: false, order: 2 }],
    aliases: [{ text: "Disposições Transitórias", type: "alternative_term" }],
  },
  {
    slug: "lei-10406-2002",
    friendly_name: "Código Civil",
    short_code: "CC",
    category: "codigo",
    areas: [
      { slug: "direito-civil", primary: true, relevance: "essential", base: true, order: 1 },
      { slug: "direito-empresarial", primary: false, relevance: "important", base: false, order: 10 },
      { slug: "direito-do-consumidor", primary: false, relevance: "complementary", base: false, order: 20 },
    ],
    aliases: [
      { text: "CC/02", type: "acronym" },
      { text: "Novo Código Civil", type: "popular_name" },
    ],
  },
  {
    slug: "lei-13105-2015",
    friendly_name: "Código de Processo Civil",
    short_code: "CPC",
    category: "codigo",
    areas: [
      { slug: "direito-processual-civil", primary: true, relevance: "essential", base: true, order: 1 },
      { slug: "direito-do-trabalho", primary: false, relevance: "complementary", base: false, order: 20 },
    ],
    aliases: [
      { text: "CPC/15", type: "acronym" },
      { text: "Novo CPC", type: "popular_name" },
    ],
  },
  {
    slug: "decreto-lei-2848-1940",
    friendly_name: "Código Penal",
    short_code: "CP",
    category: "codigo",
    areas: [{ slug: "direito-penal", primary: true, relevance: "essential", base: true, order: 1 }],
    aliases: [{ text: "CP/40", type: "acronym" }],
  },
  {
    slug: "decreto-lei-3689-1941",
    friendly_name: "Código de Processo Penal",
    short_code: "CPP",
    category: "codigo",
    areas: [{ slug: "direito-processual-penal", primary: true, relevance: "essential", base: true, order: 1 }],
    aliases: [{ text: "CPP/41", type: "acronym" }],
  },
  {
    slug: "decreto-lei-5452-1943",
    friendly_name: "Consolidação das Leis do Trabalho",
    short_code: "CLT",
    category: "consolidacao",
    areas: [
      { slug: "direito-do-trabalho", primary: true, relevance: "essential", base: true, order: 1 },
      { slug: "processo-do-trabalho", primary: false, relevance: "essential", base: true, order: 1 },
    ],
    aliases: [],
  },
  {
    slug: "lei-5172-1966",
    friendly_name: "Código Tributário Nacional",
    short_code: "CTN",
    category: "codigo",
    areas: [{ slug: "direito-tributario", primary: true, relevance: "essential", base: true, order: 1 }],
    aliases: [],
  },
  {
    slug: "lei-8078-1990",
    friendly_name: "Código de Defesa do Consumidor",
    short_code: "CDC",
    category: "codigo",
    areas: [
      { slug: "direito-do-consumidor", primary: true, relevance: "essential", base: true, order: 1 },
      { slug: "direito-civil", primary: false, relevance: "important", base: false, order: 10 },
    ],
    aliases: [],
  },
  {
    slug: "decreto-lei-4657-1942",
    friendly_name: "Lei de Introdução às Normas do Direito Brasileiro",
    short_code: "LINDB",
    category: "lei-estruturante",
    areas: [
      { slug: "direito-civil", primary: true, relevance: "essential", base: true, order: 2 },
      { slug: "direito-administrativo", primary: false, relevance: "essential", base: false, order: 5 },
      { slug: "direito-constitucional", primary: false, relevance: "important", base: false, order: 15 },
    ],
    aliases: [
      { text: "LICC", type: "historical_name" },
      { text: "Lei de Introdução", type: "popular_name" },
    ],
  },
  {
    slug: "lei-9503-1997",
    friendly_name: "Código de Trânsito Brasileiro",
    short_code: "CTB",
    category: "codigo",
    areas: [
      { slug: "direito-administrativo", primary: true, relevance: "important", base: false, order: 12 },
      { slug: "direito-penal", primary: false, relevance: "complementary", base: false, order: 25 },
    ],
    aliases: [{ text: "Código de Trânsito", type: "popular_name" }],
  },
  {
    slug: "lei-4737-1965",
    friendly_name: "Código Eleitoral",
    short_code: null,
    category: "codigo",
    areas: [{ slug: "direito-eleitoral", primary: true, relevance: "essential", base: true, order: 1 }],
    aliases: [],
  },
  {
    slug: "lei-12651-2012",
    friendly_name: "Código Florestal",
    short_code: null,
    category: "codigo",
    areas: [{ slug: "direito-ambiental", primary: true, relevance: "essential", base: true, order: 1 }],
    aliases: [{ text: "Novo Código Florestal", type: "popular_name" }],
  },
  {
    slug: "lei-8069-1990",
    friendly_name: "Estatuto da Criança e do Adolescente",
    short_code: "ECA",
    category: "estatuto",
    areas: [
      { slug: "direitos-humanos", primary: true, relevance: "essential", base: true, order: 1 },
      { slug: "crianca-e-adolescente", primary: false, relevance: "essential", base: true, order: 1 },
      { slug: "direito-civil", primary: false, relevance: "important", base: false, order: 12 },
      { slug: "direito-penal", primary: false, relevance: "complementary", base: false, order: 22 },
    ],
    aliases: [
      { text: "Estatuto da Criança", type: "popular_name" },
      { text: "Estatuto Criança Adolescente", type: "alternative_term" },
    ],
  },
  {
    slug: "lei-10741-2003",
    friendly_name: "Estatuto da Pessoa Idosa",
    short_code: null,
    category: "estatuto",
    areas: [
      { slug: "direitos-humanos", primary: true, relevance: "essential", base: false, order: 3 },
      { slug: "pessoa-idosa", primary: false, relevance: "essential", base: true, order: 1 },
      { slug: "direito-civil", primary: false, relevance: "important", base: false, order: 14 },
    ],
    aliases: [{ text: "Estatuto do Idoso", type: "historical_name" }],
  },
  {
    slug: "lei-13146-2015",
    friendly_name: "Estatuto da Pessoa com Deficiência",
    short_code: "LBI",
    category: "estatuto",
    areas: [
      { slug: "direitos-humanos", primary: true, relevance: "essential", base: false, order: 4 },
      { slug: "pessoa-com-deficiencia", primary: false, relevance: "essential", base: true, order: 1 },
      { slug: "direito-civil", primary: false, relevance: "important", base: false, order: 15 },
    ],
    aliases: [{ text: "Lei Brasileira de Inclusão", type: "popular_name" }],
  },
  {
    slug: "lei-8906-1994",
    friendly_name: "Estatuto da Advocacia e da OAB",
    short_code: null,
    category: "estatuto",
    areas: [
      { slug: "direito-administrativo", primary: true, relevance: "important", base: false, order: 14 },
      { slug: "direito-constitucional", primary: false, relevance: "complementary", base: false, order: 25 },
    ],
    aliases: [{ text: "Estatuto da OAB", type: "popular_name" }],
  },
  {
    slug: "lei-10257-2001",
    friendly_name: "Estatuto da Cidade",
    short_code: null,
    category: "estatuto",
    areas: [
      { slug: "direito-administrativo", primary: true, relevance: "important", base: false, order: 15 },
      { slug: "direito-ambiental", primary: false, relevance: "important", base: false, order: 12 },
    ],
    aliases: [],
  },
  {
    slug: "lei-10826-2003",
    friendly_name: "Estatuto do Desarmamento",
    short_code: null,
    category: "estatuto",
    areas: [
      { slug: "direito-penal", primary: true, relevance: "essential", base: false, order: 8 },
      { slug: "legislacao-penal-especial", primary: false, relevance: "essential", base: false, order: 4 },
      { slug: "direito-administrativo", primary: false, relevance: "complementary", base: false, order: 28 },
    ],
    aliases: [],
  },
  {
    slug: "lei-12288-2010",
    friendly_name: "Estatuto da Igualdade Racial",
    short_code: null,
    category: "estatuto",
    areas: [{ slug: "direitos-humanos", primary: true, relevance: "important", base: false, order: 10 }],
    aliases: [],
  },
  {
    slug: "lei-12852-2013",
    friendly_name: "Estatuto da Juventude",
    short_code: null,
    category: "estatuto",
    areas: [{ slug: "direitos-humanos", primary: true, relevance: "complementary", base: false, order: 20 }],
    aliases: [],
  },
  {
    slug: "lei-11340-2006",
    friendly_name: "Lei Maria da Penha",
    short_code: null,
    category: "lei-especial",
    areas: [
      { slug: "direitos-humanos", primary: true, relevance: "essential", base: false, order: 2 },
      { slug: "direito-penal", primary: false, relevance: "essential", base: false, order: 4 },
      { slug: "legislacao-penal-especial", primary: false, relevance: "essential", base: false, order: 1 },
      { slug: "direito-processual-penal", primary: false, relevance: "important", base: false, order: 10 },
      { slug: "direito-civil", primary: false, relevance: "important", base: false, order: 16 },
    ],
    aliases: [{ text: "Maria da Penha", type: "popular_name" }],
  },
  {
    slug: "lei-11343-2006",
    friendly_name: "Lei de Drogas",
    short_code: null,
    category: "lei-especial",
    areas: [
      { slug: "direito-penal", primary: true, relevance: "essential", base: false, order: 5 },
      { slug: "legislacao-penal-especial", primary: false, relevance: "essential", base: false, order: 2 },
      { slug: "direito-processual-penal", primary: false, relevance: "important", base: false, order: 11 },
    ],
    aliases: [{ text: "Lei Antidrogas", type: "popular_name" }],
  },
  {
    slug: "lei-8072-1990",
    friendly_name: "Lei dos Crimes Hediondos",
    short_code: null,
    category: "lei-especial",
    areas: [
      { slug: "direito-penal", primary: true, relevance: "essential", base: false, order: 6 },
      { slug: "legislacao-penal-especial", primary: false, relevance: "essential", base: false, order: 3 },
    ],
    aliases: [],
  },
  {
    slug: "lei-7210-1984",
    friendly_name: "Lei de Execução Penal",
    short_code: "LEP",
    category: "lei-estruturante",
    areas: [
      { slug: "direito-penal", primary: true, relevance: "essential", base: false, order: 3 },
      { slug: "execucao-penal", primary: false, relevance: "essential", base: true, order: 1 },
      { slug: "direito-processual-penal", primary: false, relevance: "essential", base: false, order: 3 },
    ],
    aliases: [],
  },
  {
    slug: "lei-12850-2013",
    friendly_name: "Lei das Organizações Criminosas",
    short_code: null,
    category: "lei-especial",
    areas: [
      { slug: "direito-penal", primary: true, relevance: "essential", base: false, order: 7 },
      { slug: "legislacao-penal-especial", primary: false, relevance: "essential", base: false, order: 5 },
      { slug: "direito-processual-penal", primary: false, relevance: "important", base: false, order: 12 },
    ],
    aliases: [],
  },
  {
    slug: "lei-9784-1999",
    friendly_name: "Lei do Processo Administrativo Federal",
    short_code: null,
    category: "lei-estruturante",
    areas: [{ slug: "direito-administrativo", primary: true, relevance: "essential", base: true, order: 1 }],
    aliases: [],
  },
  {
    slug: "lei-14133-2021",
    friendly_name: "Nova Lei de Licitações e Contratos",
    short_code: null,
    category: "lei-estruturante",
    areas: [{ slug: "direito-administrativo", primary: true, relevance: "essential", base: true, order: 2 }],
    aliases: [{ text: "Lei de Licitações", type: "popular_name" }],
  },
  {
    slug: "lei-8429-1992",
    friendly_name: "Lei de Improbidade Administrativa",
    short_code: "LIA",
    category: "lei-estruturante",
    areas: [{ slug: "direito-administrativo", primary: true, relevance: "essential", base: false, order: 3 }],
    aliases: [],
  },
  {
    slug: "lei-8112-1990",
    friendly_name: "Regime Jurídico dos Servidores Públicos da União",
    short_code: null,
    category: "lei-estruturante",
    areas: [{ slug: "direito-administrativo", primary: true, relevance: "essential", base: false, order: 4 }],
    aliases: [{ text: "Estatuto dos Servidores Federais", type: "popular_name" }],
  },
  {
    slug: "lei-13709-2018",
    friendly_name: "Lei Geral de Proteção de Dados Pessoais",
    short_code: "LGPD",
    category: "lei-estruturante",
    areas: [
      { slug: "direito-digital", primary: true, relevance: "essential", base: true, order: 1 },
      { slug: "direito-civil", primary: false, relevance: "important", base: false, order: 13 },
      { slug: "direito-empresarial", primary: false, relevance: "important", base: false, order: 12 },
      { slug: "direito-administrativo", primary: false, relevance: "important", base: false, order: 13 },
    ],
    aliases: [],
  },
  {
    slug: "lei-12965-2014",
    friendly_name: "Marco Civil da Internet",
    short_code: null,
    category: "lei-estruturante",
    areas: [
      { slug: "direito-digital", primary: true, relevance: "essential", base: true, order: 2 },
      { slug: "direito-civil", primary: false, relevance: "complementary", base: false, order: 22 },
    ],
    aliases: [{ text: "Marco Civil", type: "popular_name" }],
  },
  {
    slug: "lei-8245-1991",
    friendly_name: "Lei do Inquilinato",
    short_code: null,
    category: "lei-especial",
    areas: [
      { slug: "direito-civil", primary: true, relevance: "essential", base: false, order: 4 },
      { slug: "direito-processual-civil", primary: false, relevance: "complementary", base: false, order: 20 },
    ],
    aliases: [],
  },
  {
    slug: "lei-11101-2005",
    friendly_name: "Lei de Recuperação Judicial e Falência",
    short_code: null,
    category: "lei-estruturante",
    areas: [{ slug: "direito-empresarial", primary: true, relevance: "essential", base: true, order: 1 }],
    aliases: [{ text: "Lei de Falências", type: "popular_name" }],
  },
  {
    slug: "lei-6404-1976",
    friendly_name: "Lei das Sociedades por Ações",
    short_code: "LSA",
    category: "lei-estruturante",
    areas: [{ slug: "direito-empresarial", primary: true, relevance: "essential", base: true, order: 2 }],
    aliases: [{ text: "Lei das S.A.", type: "popular_name" }],
  },
  {
    slug: "lei-9307-1996",
    friendly_name: "Lei de Arbitragem",
    short_code: null,
    category: "lei-especial",
    areas: [
      { slug: "direito-processual-civil", primary: true, relevance: "important", base: false, order: 10 },
      { slug: "direito-civil", primary: false, relevance: "complementary", base: false, order: 24 },
      { slug: "direito-empresarial", primary: false, relevance: "complementary", base: false, order: 20 },
    ],
    aliases: [],
  },
  {
    slug: "lei-9099-1995",
    friendly_name: "Lei dos Juizados Especiais",
    short_code: null,
    category: "lei-estruturante",
    areas: [
      { slug: "direito-processual-civil", primary: true, relevance: "essential", base: false, order: 2 },
      { slug: "direito-processual-penal", primary: false, relevance: "essential", base: false, order: 2 },
    ],
    aliases: [],
  },
  {
    slug: "lei-12016-2009",
    friendly_name: "Lei do Mandado de Segurança",
    short_code: null,
    category: "lei-especial",
    areas: [
      { slug: "direito-constitucional", primary: true, relevance: "essential", base: false, order: 3 },
      { slug: "direito-processual-civil", primary: false, relevance: "important", base: false, order: 12 },
      { slug: "direito-administrativo", primary: false, relevance: "important", base: false, order: 16 },
    ],
    aliases: [],
  },
  {
    slug: "lei-4717-1965",
    friendly_name: "Lei da Ação Popular",
    short_code: null,
    category: "lei-especial",
    areas: [
      { slug: "direito-constitucional", primary: true, relevance: "important", base: false, order: 10 },
      { slug: "direito-administrativo", primary: false, relevance: "important", base: false, order: 17 },
    ],
    aliases: [],
  },
  {
    slug: "lei-7347-1985",
    friendly_name: "Lei da Ação Civil Pública",
    short_code: "LACP",
    category: "lei-estruturante",
    areas: [
      { slug: "direito-processual-civil", primary: true, relevance: "essential", base: false, order: 3 },
      { slug: "direito-do-consumidor", primary: false, relevance: "important", base: false, order: 10 },
      { slug: "direito-ambiental", primary: false, relevance: "important", base: false, order: 10 },
    ],
    aliases: [],
  },
  {
    slug: "lei-8212-1991",
    friendly_name: "Lei de Custeio da Seguridade Social",
    short_code: null,
    category: "lei-estruturante",
    areas: [
      { slug: "direito-previdenciario", primary: true, relevance: "essential", base: true, order: 1 },
      { slug: "direito-tributario", primary: false, relevance: "complementary", base: false, order: 20 },
    ],
    aliases: [],
  },
  {
    slug: "lei-8213-1991",
    friendly_name: "Lei de Benefícios da Previdência Social",
    short_code: null,
    category: "lei-estruturante",
    areas: [{ slug: "direito-previdenciario", primary: true, relevance: "essential", base: true, order: 2 }],
    aliases: [],
  },
  {
    slug: "lei-9504-1997",
    friendly_name: "Lei das Eleições",
    short_code: null,
    category: "lei-estruturante",
    areas: [{ slug: "direito-eleitoral", primary: true, relevance: "essential", base: true, order: 2 }],
    aliases: [],
  },
  {
    slug: "lei-6938-1981",
    friendly_name: "Política Nacional do Meio Ambiente",
    short_code: "PNMA",
    category: "lei-estruturante",
    areas: [{ slug: "direito-ambiental", primary: true, relevance: "essential", base: true, order: 2 }],
    aliases: [],
  },
  {
    slug: "lei-9605-1998",
    friendly_name: "Lei de Crimes Ambientais",
    short_code: null,
    category: "lei-especial",
    areas: [
      { slug: "direito-ambiental", primary: true, relevance: "essential", base: false, order: 3 },
      { slug: "direito-penal", primary: false, relevance: "important", base: false, order: 15 },
      { slug: "legislacao-penal-especial", primary: false, relevance: "important", base: false, order: 10 },
    ],
    aliases: [],
  },
  {
    slug: "lei-12846-2013",
    friendly_name: "Lei Anticorrupção",
    short_code: null,
    category: "lei-especial",
    areas: [
      { slug: "direito-administrativo", primary: true, relevance: "important", base: false, order: 18 },
      { slug: "direito-empresarial", primary: false, relevance: "important", base: false, order: 14 },
    ],
    aliases: [],
  },
  {
    slug: "lei-6830-1980",
    friendly_name: "Lei de Execução Fiscal",
    short_code: null,
    category: "lei-especial",
    areas: [
      { slug: "direito-tributario", primary: true, relevance: "essential", base: false, order: 2 },
      { slug: "direito-processual-civil", primary: false, relevance: "important", base: false, order: 14 },
    ],
    aliases: [],
  },
  {
    slug: "lei-complementar-101-2000",
    friendly_name: "Lei de Responsabilidade Fiscal",
    short_code: "LRF",
    category: "lei-estruturante",
    areas: [
      { slug: "direito-tributario", primary: true, relevance: "essential", base: false, order: 3 },
      { slug: "direito-administrativo", primary: false, relevance: "important", base: false, order: 19 },
    ],
    aliases: [],
  },
  {
    slug: "lei-4320-1964",
    friendly_name: "Lei de Normas Gerais de Direito Financeiro",
    short_code: null,
    category: "lei-estruturante",
    areas: [
      { slug: "direito-tributario", primary: true, relevance: "important", base: false, order: 10 },
      { slug: "direito-administrativo", primary: false, relevance: "complementary", base: false, order: 29 },
    ],
    aliases: [],
  },
  {
    slug: "decreto-9830-2019",
    friendly_name: "Decreto Regulamentador da LINDB",
    short_code: null,
    category: "regulamentos-outros",
    areas: [
      { slug: "direito-administrativo", primary: true, relevance: "complementary", base: false, order: 25 },
      { slug: "direito-civil", primary: false, relevance: "complementary", base: false, order: 26 },
    ],
    aliases: [],
  },
];

const HOME_HIGHLIGHTS = [
  "constituicao-federal-1988",
  "lei-10406-2002",
  "lei-13105-2015",
  "decreto-lei-2848-1940",
  "decreto-lei-3689-1941",
  "decreto-lei-5452-1943",
  "lei-5172-1966",
  "lei-8078-1990",
  "decreto-lei-4657-1942",
  "lei-9503-1997",
];

const RELATIONS = [
  {
    source: "decreto-9830-2019",
    target: "decreto-lei-4657-1942",
    type: "regulates",
    nature: "legal",
    evidence: "Ementa oficial: 'Regulamenta o disposto nos art. 20 ao art. 30 do Decreto-Lei nº 4.657, de 4 de setembro de 1942'.",
    justification: "Regulamentação direta dos dispositivos da LINDB sobre segurança jurídica e decisão administrativa.",
  },
  { source: "constituicao-federal-1988", target: "adct-1988", type: "related_to", nature: "didactic", evidence: null, justification: "Disposições constitucionais transitórias vinculadas ao texto constitucional." },
  { source: "decreto-lei-2848-1940", target: "lei-11343-2006", type: "related_to", nature: "didactic", evidence: null, justification: "Legislação penal especial associada ao Código Penal." },
  { source: "decreto-lei-2848-1940", target: "lei-8072-1990", type: "related_to", nature: "didactic", evidence: null, justification: "Define crimes hediondos e equiparados em complemento ao Código Penal." },
  { source: "decreto-lei-2848-1940", target: "lei-11340-2006", type: "related_to", nature: "didactic", evidence: null, justification: "Norma penal especial protetiva relacionada ao Código Penal." },
  { source: "decreto-lei-2848-1940", target: "lei-7210-1984", type: "related_to", nature: "didactic", evidence: null, justification: "Execução das penas previstas no Código Penal." },
  { source: "decreto-lei-2848-1940", target: "lei-12850-2013", type: "related_to", nature: "didactic", evidence: null, justification: "Legislação penal especial sobre organizações criminosas." },
  { source: "lei-10406-2002", target: "decreto-lei-4657-1942", type: "related_to", nature: "didactic", evidence: null, justification: "Norma de introdução e aplicação do direito privado e público." },
  { source: "lei-10406-2002", target: "lei-8245-1991", type: "related_to", nature: "didactic", evidence: null, justification: "Regime especial das locações urbanas em complemento ao Código Civil." },
  { source: "lei-10406-2002", target: "lei-11101-2005", type: "related_to", nature: "didactic", evidence: null, justification: "Regime falimentar e de recuperação empresarial associado ao Direito de Empresa do CC." },
];

async function fetchAllNorms(supabase) {
  const all = [];
  let from = 0;
  const pageSize = 1000;
  while (true) {
    const { data, error } = await supabase
      .from("legal_norms")
      .select("id, canonical_slug, title, ementa, species, number, year")
      .order("canonical_slug", { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) throw new Error(`Erro ao ler legal_norms: ${error.message}`);
    if (!data?.length) break;
    all.push(...data);
    if (data.length < pageSize) break;
    from += pageSize;
  }
  return all;
}

async function main() {
  const { url, secretKey } = loadEnvLocal();
  const supabase = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Categorias didáticas
  const { error: catErr } = await supabase
    .from("legal_didactic_categories")
    .upsert(CATEGORIES, { onConflict: "slug" });
  if (catErr) throw new Error(`Erro em legal_didactic_categories: ${catErr.message}`);

  const { data: catRows } = await supabase.from("legal_didactic_categories").select("id, slug");
  const catBySlug = new Map((catRows || []).map((r) => [r.slug, r.id]));

  // 2. Áreas principais + subáreas
  const { error: areaErr } = await supabase
    .from("legal_areas")
    .upsert(AREAS.map((a) => ({ ...a, parent_id: null })), { onConflict: "slug" });
  if (areaErr) throw new Error(`Erro em legal_areas (principais): ${areaErr.message}`);

  const { data: parentAreaRows } = await supabase.from("legal_areas").select("id, slug").is("parent_id", null);
  const areaBySlug = new Map((parentAreaRows || []).map((r) => [r.slug, r.id]));

  const subareaPayloads = SUBAREAS.map((s) => {
    const parentId = areaBySlug.get(s.parentSlug);
    if (!parentId) throw new Error(`Área pai não encontrada para subárea ${s.slug}: ${s.parentSlug}`);
    return {
      slug: s.slug,
      name: s.name,
      parent_id: parentId,
      display_order: s.display_order,
      is_active: true,
      is_featured_home: false,
    };
  });

  const { error: subErr } = await supabase.from("legal_areas").upsert(subareaPayloads, { onConflict: "slug" });
  if (subErr) throw new Error(`Erro em legal_areas (subáreas): ${subErr.message}`);

  const { data: allAreaRows } = await supabase.from("legal_areas").select("id, slug");
  for (const r of allAreaRows || []) areaBySlug.set(r.slug, r.id);

  // 3. Carregar todas as normas existentes
  const allNorms = await fetchAllNorms(supabase);
  const normBySlug = new Map(allNorms.map((n) => [n.canonical_slug, n]));

  for (const c of CURATED_NORMS) {
    if (!normBySlug.has(c.slug)) {
      throw new Error(`Norma obrigatória da carga inicial não encontrada no Supabase: ${c.slug}`);
    }
  }

  // 4. Garantir linha em legal_norm_editorial para todas as 1.428 normas (sem sobrescrever curadoria existente)
  const { data: existingEditorial } = await supabase
    .from("legal_norm_editorial")
    .select("norm_id");
  const existingSet = new Set((existingEditorial || []).map((r) => r.norm_id));

  const missingEditorial = allNorms
    .filter((n) => !existingSet.has(n.id))
    .map((n) => ({
      norm_id: n.id,
      curation_status: "pending",
      curation_origin: "initial_seed",
    }));

  for (let i = 0; i < missingEditorial.length; i += 200) {
    const batch = missingEditorial.slice(i, i + 200);
    const { error } = await supabase
      .from("legal_norm_editorial")
      .upsert(batch, { onConflict: "norm_id", ignoreDuplicates: true });
    if (error) throw new Error(`Erro ao inserir pendentes em legal_norm_editorial: ${error.message}`);
  }

  // 5. Carga curada das 50 normas (sempre em in_review, sem promover reviewed existente)
  for (const item of CURATED_NORMS) {
    const norm = normBySlug.get(item.slug);
    const categoryId = catBySlug.get(item.category);
    if (!categoryId) throw new Error(`Categoria não encontrada: ${item.category}`);

    const { data: currentEd } = await supabase
      .from("legal_norm_editorial")
      .select("curation_status")
      .eq("norm_id", norm.id)
      .maybeSingle();

    const targetStatus = currentEd?.curation_status === "reviewed" ? "reviewed" : "in_review";

    const { error: edErr } = await supabase.from("legal_norm_editorial").upsert(
      {
        norm_id: norm.id,
        friendly_name: item.friendly_name,
        short_code: item.short_code,
        didactic_category_id: categoryId,
        curation_status: targetStatus,
        curation_origin: "curadoria_inicial_p0_p2",
      },
      { onConflict: "norm_id" }
    );
    if (edErr) throw new Error(`Erro editorial em ${item.slug}: ${edErr.message}`);

    // Áreas
    for (const a of item.areas) {
      const areaId = areaBySlug.get(a.slug);
      if (!areaId) throw new Error(`Área não encontrada: ${a.slug}`);
      const { error: naErr } = await supabase.from("legal_norm_areas").upsert(
        {
          norm_id: norm.id,
          area_id: areaId,
          is_primary: a.primary,
          relevance: a.relevance,
          is_base_norm: a.base,
          editorial_order: a.order,
          curation_status: "in_review",
          curation_origin: "curadoria_inicial_p0_p2",
        },
        { onConflict: "norm_id,area_id", ignoreDuplicates: true }
      );
      if (naErr) throw new Error(`Erro norm_area em ${item.slug}/${a.slug}: ${naErr.message}`);
    }

    // Aliases (normalized_text gerado pelo trigger)
    for (const al of item.aliases) {
      const { data: existingAl } = await supabase
        .from("legal_norm_aliases")
        .select("id")
        .eq("norm_id", norm.id)
        .eq("alias_text", al.text)
        .maybeSingle();
      if (!existingAl) {
        const { error: alErr } = await supabase.from("legal_norm_aliases").insert({
          norm_id: norm.id,
          alias_text: al.text,
          alias_type: al.type,
          curation_status: "in_review",
          curation_origin: "curadoria_inicial_p0_p2",
        });
        if (alErr && !alErr.message.includes("duplicate")) {
          throw new Error(`Erro alias em ${item.slug} (${al.text}): ${alErr.message}`);
        }
      }
    }
  }

  // 6. Destaques globais (10 itens em in_review)
  for (let i = 0; i < HOME_HIGHLIGHTS.length; i++) {
    const slug = HOME_HIGHLIGHTS[i];
    const norm = normBySlug.get(slug);
    const { error: hlErr } = await supabase.from("legal_editorial_highlights").upsert(
      {
        context_code: "home_vade_mecum",
        norm_id: norm.id,
        position: i + 1,
        is_active: true,
        curation_status: "in_review",
        justification: "Destaque inicial global da Home do Vade Mecum.",
      },
      { onConflict: "context_code,norm_id", ignoreDuplicates: true }
    );
    if (hlErr) throw new Error(`Erro destaque em ${slug}: ${hlErr.message}`);
  }

  // 7. Relações (respeitando source < target para related_to)
  for (const rel of RELATIONS) {
    const sNorm = normBySlug.get(rel.source);
    const tNorm = normBySlug.get(rel.target);
    if (!sNorm || !tNorm) throw new Error(`Norma não encontrada em relação ${rel.source} -> ${rel.target}`);

    let sourceId = sNorm.id;
    let targetId = tNorm.id;
    if (rel.type === "related_to" && sourceId > targetId) {
      [sourceId, targetId] = [targetId, sourceId];
    }

    const { error: relErr } = await supabase.from("legal_norm_relations").upsert(
      {
        source_norm_id: sourceId,
        target_norm_id: targetId,
        relation_type: rel.type,
        nature: rel.nature,
        evidence: rel.evidence,
        justification: rel.justification,
        curation_status: "in_review",
      },
      { onConflict: "source_norm_id,target_norm_id,relation_type", ignoreDuplicates: true }
    );
    if (relErr) throw new Error(`Erro relação ${rel.source} -> ${rel.target}: ${relErr.message}`);
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        normsTotal: allNorms.length,
        editorialCreatedPending: missingEditorial.length,
        curatedInReview: CURATED_NORMS.length,
        highlights: HOME_HIGHLIGHTS.length,
        relations: RELATIONS.length,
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
