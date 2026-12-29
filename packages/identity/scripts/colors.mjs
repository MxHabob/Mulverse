import { readFileSync, writeFileSync } from "node:fs";
import { strict as assert } from "node:assert";
import Color from "colorjs.io";

const root = new URL("../../../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const check = process.argv.includes("--check");
function update(path, transform) {
  const original = read(path);
  const result = transform(original);
  if (original === result) return;
  if (check)
    throw new Error(`Stale ${path}. Run bun run colors in packages/identity.`);
  writeFileSync(new URL(path, root), result);
}

// Only $value is authored. All other color representations are derived.
const source = "brand/tokens/mulverse.tokens.json";
const document = JSON.parse(read(source));
const colors = Object.assign({}, ...Object.values(document.color));
const primitives = {
  black: "voidBlack",
  paper: "nordicPaper",
  slate950: "obsidianSlate",
  slate800: "graphiteGrid",
  slate400: "mistAsh",
  slate200: "frostStone",
  cobalt500: "singularityCobalt",
  ember500: "horizonEmber",
  violet500: "nebulaViolet",
  emerald500: "verifiedEmerald",
  amber500: "cautionAmber",
  crimson500: "criticalCrimson",
  cyan500: "telemetryCyan",
};
const roles = {
  primary: "singularityCobalt",
  secondary: "obsidianSlate",
  background: "voidBlack",
  paper: "nordicPaper",
  neutral: "frostStone",
  grid: "graphiteGrid",
  text: "voidBlack",
  "accent-ember": "horizonEmber",
  "accent-violet": "nebulaViolet",
  success: "verifiedEmerald",
  warning: "cautionAmber",
};
const rgb = (hex) => new Color(hex).srgb.map((x) => Math.round(x * 255));
const round = (x) => Number((x ?? 0).toFixed(5));
function convert(hex) {
  const color = new Color(hex);
  const [h, s, l] = color.hsl;
  const [lightness, chroma, hue] = color.oklch;
  const oklch = `oklch(${round(lightness)} ${round(chroma)} ${round(hue)})`;
  assert.deepEqual(rgb(oklch), rgb(hex), hex);
  return {
    rgb: `rgb(${rgb(hex).join(", ")})`,
    hsl: `hsl(${Math.round(h) || 0}, ${Math.round(s)}%, ${Math.round(l)}%)`,
    oklch,
  };
}
for (const entry of Object.values(colors))
  Object.assign(entry, convert(entry.$value));
update(source, (text) =>
  text.replace(/"\$value": "(#[A-F0-9]{6})"[^}]+/g, (block, hex) =>
    block.replace(
      /"(rgb|hsl|oklch)": "[^"]+"/g,
      (_, key) => `"${key}": "${convert(hex)[key]}"`,
    ),
  ),
);

const identity = "packages/identity/src/";
update(identity + "tokens.ts", (text) =>
  text.replace(
    /(\w+): \{ hex: "(#\w+)", oklch: "[^"]+" \}/g,
    (_, key, fallback) => {
      const hex = primitives[key] ? colors[primitives[key]].$value : fallback;
      return `${key}: { hex: "${hex}", oklch: "${convert(hex).oklch}" }`;
    },
  ),
);
update(identity + "tokens.json", (text) => {
  const json = JSON.parse(text);
  for (const key of Object.keys(json.primitive)) {
    json.primitive[key] = colors[primitives[key] ?? key].oklch;
  }
  return JSON.stringify(json, null, 2) + "\n";
});
update(identity + "styles/master.css", (text) =>
  text.replace(/--brand-([\w-]+): [^;]+;/g, (line, key) =>
    roles[key]
      ? `--brand-${key}: ${colors[roles[key]].$value.toLowerCase()};`
      : line,
  ),
);
update("brand/tokens/tokens.ts", (text) =>
  text.replace(/(\w+): \{\s+hex: [^}]+\}/g, (_, name) => {
    const { $value, rgb, hsl, oklch } = colors[name];
    return `${name}: {\n      hex: "${$value}",\n      rgb: "${rgb}",\n      hsl: "${hsl}",\n      oklch: "${oklch}",\n    }`;
  }),
);
const cssColors = {
  success: "verifiedEmerald",
  warning: "cautionAmber",
  error: "criticalCrimson",
  info: "telemetryCyan",
};
for (const key of Object.keys(colors)) {
  cssColors[key.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())] = key;
}
update("brand/tokens/mulverse-tokens.css", (text) =>
  text.replace(/--mv-([\w-]+?): (?:#\w+|oklch\([^)]+\));/g, (line, key) => {
    const color = colors[cssColors[key.replace(/-oklch$/, "")]];
    if (!color) return line;
    return `--mv-${key}: ${key.endsWith("-oklch") ? color.oklch : color.$value.toLowerCase()};`;
  }),
);

// Keep the guide and the visual swatches independent of JSON property order.
const swatches = Object.values(primitives).map((key) => colors[key]);
assert.equal(swatches.length, Object.keys(colors).length);
update("brand/master/MASTER-IDENTITY.md", (text) => {
  let index = 0;
  const guide = text.replace(
    /\x60#\w{6}\x60 \| .*?\x60oklch\([^)]+\)\x60/g,
    () => {
      const { $value, rgb, hsl, oklch } = swatches[index++];
      return [$value, rgb, hsl, oklch]
        .map((value) => "`" + value + "`")
        .join(" | ");
    },
  );
  assert.equal(index, swatches.length);
  const pairs = [
    ["#FFFFFF", colors.voidBlack.$value],
    [colors.voidBlack.$value, colors.nordicPaper.$value],
    [colors.mistAsh.$value, colors.voidBlack.$value],
    ["#FFFFFF", colors.singularityCobalt.$value],
  ];
  const ratios = pairs.map(([fg, bg]) => {
    const ratio = new Color(fg).contrast(bg, "WCAG21");
    assert.ok(ratio >= 4.5, `${fg} on ${bg}: ${ratio}`);
    return `- \`${fg}\` on \`${bg}\`: **${ratio.toFixed(2)}:1** (WCAG ${ratio >= 7 ? "AAA" : "AA"})`;
  });
  assert.match(guide, /### Contrast & Accessibility\n(?:- .*\n){4}/);
  return guide.replace(
    /### Contrast & Accessibility\n(?:- .*\n)+/,
    "### Contrast & Accessibility\n" + ratios.join("\n") + "\n",
  );
});
for (const file of [
  "brand/scripts/build-master-assets.mjs",
  "brand/master/colors/mulverse-color-palette.svg",
]) {
  let index = 0;
  update(file, (text) => {
    let fillIndex = 0;
    const board = text.replace(
      /<rect x="\d+" y="(?:180|384|568)" [^>]*fill="#[\dA-F]{6}"/g,
      (line) => line.replace(/#[\dA-F]{6}/, swatches[fillIndex++].$value),
    );
    assert.equal(fillIndex, 9, file);
    const result = board.replace(
      /font-size="\d+">#\w{6} · oklch\([^)]+\)/g,
      () => {
        const entry = swatches[index++];
        return `font-size="9">${entry.$value} · ${entry.oklch}`;
      },
    );
    assert.equal(index, 9, file);
    return result;
  });
}
// Status messages are rendered on both light and dark surfaces.
const semantic = read(identity + "styles/semantic.css");
for (const name of ["verified", "signal"]) {
  const values = [
    ...semantic.matchAll(
      new RegExp("--status-" + name + ": (oklch\\([^)]+\\));", "g"),
    ),
  ];
  assert.equal(values.length, 2, name);
  for (const [index, surface] of [
    colors.nordicPaper,
    colors.obsidianSlate,
  ].entries()) {
    const ratio = new Color(values[index][1]).contrast(
      surface.$value,
      "WCAG21",
    );
    assert.ok(ratio >= 4.5, name + " contrast " + ratio);
  }
}
