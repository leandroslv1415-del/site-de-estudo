import { describe, expect, it } from "vitest";
import {
  getDirectionalRelationLabel,
  mapNormRelations,
} from "@/lib/vade-mecum/relations";
import type { CatalogNormItem } from "@/lib/vade-mecum/queries";

function makeNorm(id: string, slug: string): CatalogNormItem {
  return {
    id,
    canonical_slug: slug,
    species: "Lei",
    number: "1",
    year: 2020,
    title: slug,
    popular_name: null,
    ementa: null,
    publication_date: null,
    validation_status: "official_metadata_linked",
    official_identifiers: {},
  };
}

describe("getDirectionalRelationLabel", () => {
  it("traduz corretamente direções jurídicas e didáticas", () => {
    expect(getDirectionalRelationLabel("regulates", true)).toBe("Regulamenta");
    expect(getDirectionalRelationLabel("regulates", false)).toBe(
      "Regulamentada por",
    );
    expect(getDirectionalRelationLabel("amends", true)).toBe("Altera");
    expect(getDirectionalRelationLabel("amends", false)).toBe("Alterada por");
    expect(getDirectionalRelationLabel("related_to", true)).toBe(
      "Relacionada a",
    );
    expect(getDirectionalRelationLabel("related_to", false)).toBe(
      "Relacionada a",
    );
  });
});

describe("mapNormRelations", () => {
  it("prioriza relações jurídicas antes das didáticas e resolve o outro lado", () => {
    const map = new Map<string, CatalogNormItem>([
      ["n2", makeNorm("n2", "decreto-9830-2019")],
      ["n3", makeNorm("n3", "lei-10406-2002")],
    ]);
    const result = mapNormRelations(
      [
        {
          id: "r1",
          source_norm_id: "n1",
          target_norm_id: "n3",
          relation_type: "related_to",
          nature: "didactic",
          priority: 1,
          evidence: null,
        },
        {
          id: "r2",
          source_norm_id: "n2",
          target_norm_id: "n1",
          relation_type: "regulates",
          nature: "legal",
          priority: 10,
          evidence: "Ementa oficial",
        },
      ],
      "n1",
      map,
    );

    expect(result).toHaveLength(2);
    expect(result[0].nature).toBe("legal");
    expect(result[0].label).toBe("Regulamentada por");
    expect(result[0].norm.canonical_slug).toBe("decreto-9830-2019");
    expect(result[1].nature).toBe("didactic");
    expect(result[1].label).toBe("Relacionada a");
  });
});
