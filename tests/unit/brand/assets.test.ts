import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  APP_ICON_ASSET_PATHS,
  APP_ICON_NAMES,
  APP_ICON_PATHS,
} from "@/components/icons/icon-registry";
import {
  BRAND_ASSETS,
  ILLUSTRATION_ASSETS,
  PATTERN_ASSETS,
} from "@/lib/assets";

function readPublicAsset(webPath: string): string {
  const fullPath = path.join(process.cwd(), "public", webPath.replace(/^\//, ""));
  expect(existsSync(fullPath), `Missing SVG asset: ${webPath}`).toBe(true);
  return readFileSync(fullPath, "utf8");
}

function assertSafeSvg(svg: string, label: string) {
  expect(svg, `${label} must declare <svg>`).toContain("<svg");
  expect(svg, `${label} must declare viewBox`).toMatch(/viewBox="[^"]+"/);
  expect(svg, `${label} must not embed <script>`).not.toMatch(/<script/i);
  expect(svg, `${label} must not embed base64 images`).not.toMatch(
    /data:image\//i
  );
  expect(svg, `${label} must not reference external http URLs in href`).not.toMatch(
    /(?:xlink:)?href="https?:/i
  );
}

describe("RequestFlow SVG brand, icon, illustration, and pattern assets", () => {
  it("keeps all brand assets valid and safe", () => {
    for (const [key, webPath] of Object.entries(BRAND_ASSETS)) {
      const svg = readPublicAsset(webPath);
      assertSafeSvg(svg, `BRAND_ASSETS.${key}`);
    }
    expect(existsSync(path.join(process.cwd(), "src/app/icon.svg"))).toBe(true);
  });

  it("keeps every registered custom icon present with a 24x24 viewBox", () => {
    expect(APP_ICON_NAMES.length).toBeGreaterThanOrEqual(20);
    for (const name of APP_ICON_NAMES) {
      expect(APP_ICON_PATHS[name].length).toBeGreaterThan(0);
      const svg = readPublicAsset(APP_ICON_ASSET_PATHS[name]);
      assertSafeSvg(svg, `APP_ICON.${name}`);
      expect(svg).toContain('viewBox="0 0 24 24"');
    }
  });

  it("keeps all illustration assets valid and safe", () => {
    for (const [key, webPath] of Object.entries(ILLUSTRATION_ASSETS)) {
      const svg = readPublicAsset(webPath);
      assertSafeSvg(svg, `ILLUSTRATION_ASSETS.${key}`);
    }
  });

  it("keeps all background pattern assets valid and safe", () => {
    for (const [key, webPath] of Object.entries(PATTERN_ASSETS)) {
      const svg = readPublicAsset(webPath);
      assertSafeSvg(svg, `PATTERN_ASSETS.${key}`);
    }
  });
});
