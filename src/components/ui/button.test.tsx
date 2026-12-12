import { it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Button, IconButton } from "@/components/ui/button";
it("prevents repeated activation while loading", () => {
  const html = renderToStaticMarkup(<Button loading>Salvando</Button>);
  expect(html).toContain('aria-busy="true"');
  expect(html).toContain("disabled=");
  expect(html).toContain("Salvando");
});
it("exposes an accessible name and toggle state", () => {
  const html = renderToStaticMarkup(<IconButton label="Grifos" aria-pressed />);
  expect(html).toContain('aria-label="Grifos"');
  expect(html).toContain('aria-pressed="true"');
});
