export const codes = [
  [
    "CF",
    "Constituição Federal",
    "constituicao-federal-1988",
    "constituição",
    "cf/88",
  ],
  ["CC", "Código Civil", "lei-10406-2002"],
  ["CPC", "Código de Processo Civil", "lei-13105-2015", "processo civil"],
  ["CDC", "Código de Defesa do Consumidor", "lei-8078-1990", "consumidor"],
  [
    "LINDB",
    "Lei de Introdução às Normas do Direito Brasileiro",
    "decreto-lei-4657-1942",
    "lei de introdução",
  ],
  ["CP", "Código Penal", "decreto-lei-2848-1940"],
  [
    "CPP",
    "Código de Processo Penal",
    "decreto-lei-3689-1941",
    "processo penal",
  ],
  ["CLT", "Consolidação das Leis do Trabalho", "decreto-lei-5452-1943"],
  ["CTN", "Código Tributário Nacional", "lei-5172-1966"],
  ["CTB", "Código de Trânsito Brasileiro", "lei-9503-1997"],
] as const;

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}
export function resolveCode(value: string) {
  const term = normalize(value);
  return codes.find(([short, name, , ...aliases]) =>
    [short, name, ...aliases].some((alias) => normalize(alias) === term),
  )?.[2];
}
