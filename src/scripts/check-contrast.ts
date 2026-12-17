import {readFileSync} from "node:fs";
import {join} from "node:path";

type Theme = "light" | "dark";
type Pair = [foreground: string, background: string, minimum: number];

// WCAG 1.4.3 needs 4.5:1 for body text, 1.4.11 needs 3:1 for control boundaries and focus rings.
const pairs: Pair[] = [
  ...["background", "card", "popover", "muted", "accent"].map(
    (surface): Pair => ["foreground", surface, 4.5],
  ),
  ...["background", "card", "popover", "muted", "accent"].map(
    (surface): Pair => ["muted-foreground", surface, 4.5],
  ),
  ...["background", "card", "popover"].map((surface): Pair => ["input", surface, 3]),
  ...["background", "card", "popover"].map((surface): Pair => ["ring", surface, 3]),
  ["primary-foreground", "primary", 4.5],
  ["secondary-foreground", "secondary", 4.5],
  ["accent-foreground", "accent", 4.5],
  ...["destructive", "success", "warning"].flatMap((tone): Pair[] => [
    [tone, "background", 4.5],
    [tone, "card", 4.5],
    [tone, "popover", 4.5],
    [tone, "muted", 4.5],
    [`${tone}-foreground`, tone, 4.5],
  ]),
];

function readTokens(css: string, selector: string) {
  const block = new RegExp(`${selector.replace(".", "\\.")}\\s*{([^}]*)}`).exec(css)?.[1];

  if (!block) throw new Error(`No ${selector} block in globals.css`);

  return new Map(
    [...block.matchAll(/--([\w-]+):\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%;/g)].map(
      ([, name, h, s, l]) => [name, [Number(h), Number(s) / 100, Number(l) / 100]] as const,
    ),
  );
}

function luminance([h, s, l]: readonly [number, number, number]) {
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const value = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));

    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };

  return 0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4);
}

function ratio(a: number, b: number) {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");
const themes: Record<Theme, ReturnType<typeof readTokens>> = {
  light: readTokens(css, ":root"),
  dark: readTokens(css, ".dark"),
};
let failures = 0;

for (const [theme, tokens] of Object.entries(themes)) {
  console.log(`\n${theme}`);
  for (const [foreground, background, minimum] of pairs) {
    const fg = tokens.get(foreground);
    const bg = tokens.get(background);

    if (!fg || !bg) throw new Error(`Missing --${fg ? background : foreground} in ${theme}`);
    const value = ratio(luminance(fg), luminance(bg));
    const pass = value >= minimum;

    if (!pass) failures++;
    console.log(
      `${pass ? "pass" : "FAIL"}  ${value.toFixed(2).padStart(5)}:1 (min ${minimum})  ${foreground} on ${background}`,
    );
  }
  const elevation = ratio(luminance(tokens.get("popover")!), luminance(tokens.get("background")!));

  console.log(`info  ${elevation.toFixed(2).padStart(5)}:1  popover against background`);
}

if (failures) {
  console.error(`\n${failures} token pairs fail WCAG contrast`);
  process.exit(1);
}
