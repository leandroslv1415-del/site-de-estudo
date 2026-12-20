import type { CatalogNormItem } from "@/lib/vade-mecum/queries";

export interface RawNormRelationRow {
  id: string;
  source_norm_id: string;
  target_norm_id: string;
  relation_type: "related_to" | "specializes" | "regulates" | "amends";
  nature: "didactic" | "legal";
  priority: number;
  evidence: string | null;
}

export interface NormRelationItem {
  id: string;
  relationType: RawNormRelationRow["relation_type"];
  nature: RawNormRelationRow["nature"];
  label: string;
  priority: number;
  evidence: string | null;
  norm: CatalogNormItem;
}

export function getDirectionalRelationLabel(
  relationType: RawNormRelationRow["relation_type"],
  isSource: boolean,
): string {
  switch (relationType) {
    case "related_to":
      return "Relacionada a";
    case "specializes":
      return isSource ? "Especializa" : "Complementada por";
    case "regulates":
      return isSource ? "Regulamenta" : "Regulamentada por";
    case "amends":
      return isSource ? "Altera" : "Alterada por";
  }
}

export function mapNormRelations(
  rows: RawNormRelationRow[],
  currentNormId: string,
  normsById: Map<string, CatalogNormItem>,
): NormRelationItem[] {
  return rows
    .map((row): NormRelationItem | null => {
      const isSource = row.source_norm_id === currentNormId;
      const otherId = isSource ? row.target_norm_id : row.source_norm_id;
      const otherNorm = normsById.get(otherId);
      if (!otherNorm) return null;

      return {
        id: row.id,
        relationType: row.relation_type,
        nature: row.nature,
        label: getDirectionalRelationLabel(row.relation_type, isSource),
        priority: row.priority,
        evidence: row.evidence,
        norm: otherNorm,
      };
    })
    .filter((item): item is NormRelationItem => item !== null)
    .sort((a, b) => {
      if (a.nature !== b.nature) return a.nature === "legal" ? -1 : 1;
      return a.priority - b.priority;
    });
}
