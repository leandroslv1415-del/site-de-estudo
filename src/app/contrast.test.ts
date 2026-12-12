import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const css = readFileSync("src/app/globals.css", "utf8");
function luminance(hex: string) {
  const linear = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

it.each(["light", "dark"])(
  "maintains essential contrast in %s mode",
  (mode) => {
    const colors = new Map(
      Array.from(
        css.matchAll(/--([a-z-]+): light-dark\((#\w{6}), (#\w{6})\)/g),
        (match) => [match[1], luminance(match[mode === "light" ? 2 : 3])],
      ),
    );
    function check(fg: string, bg: string, threshold = 4.5) {
      const a = colors.get(fg),
        b = colors.get(bg);
      if (a === undefined || b === undefined)
        throw new Error("Missing token " + fg + " or " + bg);
      expect(
        (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
        fg + " on " + bg,
      ).toBeGreaterThanOrEqual(threshold);
    }
    for (const bg of ["background", "surface", "sky"]) {
      check("foreground", bg);
      check("muted-foreground", bg);
      check("primary", bg);
      check("ring", bg, 3);
    }
    for (const bg of ["highlight", "mint", "lavender"]) check("foreground", bg);
    check("primary-foreground", "primary");
    check("primary", "selected");
    check("input", "surface", 3);
    for (const fg of ["success", "warning", "information", "destructive"])
      check(fg, "surface");
  },
);
