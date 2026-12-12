import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TemporaryHome } from "./temporary-home";

describe("TemporaryHome", () => {
  it("renders the provisional title and development notice", () => {
    const html = renderToStaticMarkup(<TemporaryHome />);

    expect(html).toContain("<main");
    expect(html).toContain("<h1");
    expect(html).toContain("Ambiente de estudos");
    expect(html).toContain("Este ambiente está em desenvolvimento.");
    expect(html).not.toContain("Hello world");
  });
});
