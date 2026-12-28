// Dibuja las imágenes del README con la skin única del portfolio: el encabezado, el menú y
// una placa por proyecto. Toma el pez, la letra y las capturas de la carpeta de la web.
// Uso, con las dos carpetas una al lado de la otra: node scripts/draw.mjs
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const web = resolve(import.meta.dirname, "../../sofiadeane.github.io");
const assets = resolve(import.meta.dirname, "../assets");
const require = createRequire(`${web}/package.json`);
const { chromium } = require("@playwright/test");
const sharp = require("sharp");
const { binary } = await import(pathToFileURL(`${web}/src/data/binary.ts`));

const GREEN = "#7dff29";
const themes = {
  light: { air: "#fff", ink: "#000", seal: "#000", onSeal: "#fff", line: "none" }, // la superficie
  dark: { air: "#000", ink: "#fff", seal: GREEN, onSeal: "#000", line: GREEN }, // bajo el agua
};

const headline = {
  wide: ["DATA, SOFTWARE AND DESIGN", "SO THAT COMPLEX THINGS", "BECOME SIMPLE."],
  narrow: ["DATA, SOFTWARE", "AND DESIGN", "SO THAT COMPLEX", "THINGS", "BECOME SIMPLE."],
};
const who = {
  wide: [
    "Information Systems Engineering student (UTN)",
    "Full-stack developer with a foundation in data and UX",
  ],
  narrow: [
    "Information Systems Engineering",
    "student (UTN) · Full-stack developer",
    "with a foundation in data and UX",
  ],
};

// Cada medida del encabezado, para la computadora y para el celular.
const layouts = {
  wide: {
    width: 1200, height: 790, margin: 48,
    name: { size: 30, y: 62 }, title: { size: 58, y: 140, step: 66 },
    who: { size: 25, y: 326, step: 35 },
    fish: { width: 560, x: 190, y: 392 }, seal: { radius: 84, x: 900, y: 535 },
    water: 664, search: { size: 28, y: 742, lines: ["Looking for an internship or first job"] },
  },
  narrow: {
    width: 640, height: 940, margin: 28,
    name: { size: 34, y: 60 }, title: { size: 51, y: 134, step: 58 },
    who: { size: 26, y: 422, step: 37 },
    fish: { width: 415, x: 22, y: 556 }, seal: { radius: 78, x: 549, y: 692 },
    water: 788, search: { size: 30, y: 862, lines: ["Looking for an internship", "or first job"] },
  },
};

const menu = [
  { id: "portfolio", label: "Portfolio", icon: "M4 11 12 4l8 7v9h-5v-6H9v6H4z" },
  {
    id: "projects", label: "Projects",
    icon: "M5 8h4.2a2.4 2.4 0 1 1 3.6 0H17v4.2a2.4 2.4 0 1 1 0 3.6V20H5v-4.2a2.4 2.4 0 1 0 0-3.6z",
  },
  { id: "dashboard", label: "Dashboard", icon: "M4 4v16h16M8.5 16.5v-4M12.75 16.5v-9M17 16.5V11" },
  { id: "linkedin", label: "LinkedIn", icon: "M4 4h16v16H4zM8 11v5.5M8 7.2v1.6M12 16.5V11M12 14a2.2 2.2 0 0 1 4.4 0v2.5" },
  { id: "email", label: "Email", icon: "M3.5 5.5h17v13h-17zM3.5 6.5 12 13l8.5-6.5" },
];

// Las placas. Sin captura, llevan el código binario de la web.
const plates = [
  { id: "donatrack", name: "DonaTrack", area: "Back end, data and design", image: "donatrack" },
  { id: "codigo-a-voluntad", name: "Código a Voluntad", area: "Full stack", image: "codigo-a-voluntad-portada" },
  { id: "dashboard", name: "GitHub dashboard", area: "Data and full stack", image: "dashboard" },
  { id: "red-por-la-infancia", name: "Red por la Infancia", area: "UX/UI", image: "red-por-la-infancia-despues" },
  { id: "bike-shop", name: "Bike shop", area: "SQL and data", image: "gestion-bicicleteria" },
  { id: "r2d2", name: "R2D2", area: "Operating system in C", image: "r2d2" },
  { id: "calculus", name: "Calculus II guide", area: "Interactive notes", image: "am2-portada" },
  { id: "utn-ba-helper", name: "UTN.BA Helper", area: "Open source", image: "utn-ba-helper-despues" },
  { id: "student-tracking", name: "Student tracking", area: "Data" },
  { id: "micswitch", name: "MicSwitch", area: "macOS app" },
  { id: "compiler", name: "Micro compiler", area: "Compiler in C" },
  { id: "shopping-cart", name: "Shopping cart", area: "Domain model in Java" },
];

const base64 = async (path) => (await readFile(`${web}/${path}`)).toString("base64");
const font = await base64("node_modules/@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2");
const face = `@font-face { font-family: Unbounded; font-weight: 200 900; src: url(data:font/woff2;base64,${font}); }`;
const fish = (await readFile(`${web}/public/fish.svg`, "utf8")).replace(/<\/?svg[^>]*>/g, "");

/** Repite algo una vez por renglón. */
const each = (lines, { y, step }, draw) => lines.map((line, i) => draw(line, y + i * step)).join("");

/** La estrella de 18 puntas de components/Seal.astro. */
const star = (radius) =>
  Array.from({ length: 180 }, (_, i) => {
    const angle = (i / 180) * 2 * Math.PI;
    const reach = radius * (0.94 + 0.06 * Math.cos(angle * 18));
    return `${(reach * Math.cos(angle)).toFixed(1)},${(reach * Math.sin(angle)).toFixed(1)}`;
  }).join(" ");

function hero(shape, theme, widthOf) {
  const { width, height, margin, name, title, who: about, fish: swimmer, seal, water, search } = layouts[shape];
  const { air, ink, seal: sealColor, onSeal, line } = themes[theme];
  const last = title.y + (headline[shape].length - 1) * title.step;
  const marked = widthOf("BECOME SIMPLE", 900, title.size, -0.05);
  const wave = Array.from({ length: Math.ceil(width / 300) + 1 }, (_, i) => `Q${i * 300 + 75} -12 ${i * 300 + 150} 0T${i * 300 + 300} 0`).join("");
  const code = `${binary} `.repeat(3);
  const letters = Math.ceil(width / 9.6) + 72; // lo que entra, más lo que se corre

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">
<style>
${face}
text { font-family: Unbounded, Arial, sans-serif; fill: ${ink}; }
.code { font: 700 16px ui-monospace, Menlo, Consolas, monospace; fill: ${GREEN}; }
#s, #m, #eye { fill: ${ink}; }
#tail { transform-origin: 50px 45px; }
@media (prefers-reduced-motion: no-preference) {
  .swim { animation: swim 5s ease-in-out infinite alternate; }
  #tail { animation: wag 0.9s ease-in-out infinite alternate; }
  .bubble { animation: float 3.5s ease-in-out infinite alternate; }
  .waves { animation: roll 9s linear infinite; }
  .code { animation: drift 40s linear infinite alternate; }
}
@keyframes swim { from { transform: translate(-8px, 5px) rotate(-1.2deg); } to { transform: translate(14px, -5px) rotate(1.2deg); } }
@keyframes wag { from { transform: scaleX(1); } to { transform: scaleX(0.72); } }
@keyframes float { from { transform: translateY(5px) rotate(-4deg); } to { transform: translateY(-7px) rotate(5deg); } }
@keyframes roll { to { transform: translateX(-300px); } }
@keyframes drift { to { transform: translateX(-600px); } }
</style>
<rect width="${width}" height="${height}" fill="${air}"/>
<text x="${margin}" y="${name.y}" font-size="${name.size}" font-weight="800">Sofía María Deane</text>
<rect x="${margin - 6}" y="${last - title.size * 0.8}" width="${marked + 10}" height="${title.size * 0.9}" fill="${GREEN}"/>
${each(headline[shape], title, (text, y) => {
  const [mark, rest] = y === last ? ["BECOME SIMPLE", "."] : ["", text];
  return `<text x="${margin}" y="${y}" font-size="${title.size}" font-weight="900" letter-spacing="-0.05em"><tspan fill="#000">${mark}</tspan>${rest}</text>\n`;
})}${each(who[shape], about, (text, y) => `<text x="${margin}" y="${y}" font-size="${about.size}" font-weight="500">${text}</text>\n`)}
<g transform="translate(${swimmer.x} ${swimmer.y}) scale(${swimmer.width / 180.49})"><g class="swim" style="transform-origin: 90px 39px">${fish}</g></g>
<g transform="translate(${seal.x} ${seal.y})"><g class="bubble">
<polygon points="${star(seal.radius)}" fill="${sealColor}"/>
<text text-anchor="middle" font-size="${seal.radius * 0.27}" font-weight="800" letter-spacing="-0.04em" style="fill: ${onSeal}"><tspan x="0" y="-3">See my</tspan><tspan x="0" y="${seal.radius * 0.29}">portfolio</tspan></text>
</g></g>
<g transform="translate(0 ${water})">
<path class="waves" d="M0 0${wave}V${height}H0Z" fill="#000" stroke="${line}" stroke-width="3"/>
${Array.from({ length: Math.floor((height - water) / 26) }, (_, i) => `<text class="code" x="${-i * 37}" y="${38 + i * 26}" opacity="${(0.22 + i * 0.09).toFixed(2)}">${code.slice(i * 9, i * 9 + letters)}</text>`).join("\n")}
</g>
${each(search.lines, { y: search.y, step: search.size * 1.45 }, (text, y) => {
  const wide = widthOf(text, 800, search.size, -0.03);
  return `<rect x="${margin}" y="${y - search.size * 1.08}" width="${wide + 24}" height="${search.size * 1.5}" fill="${GREEN}"/>
<text x="${margin + 12}" y="${y}" font-size="${search.size}" font-weight="800" letter-spacing="-0.03em" style="fill: #000">${text}</text>\n`;
})}</svg>
`;
}

/** Una parte del menú. Las cinco juntas forman una barra con las puntas redondas. Entre una y
 *  otra queda un aire: pegadas, según el ancho de la pantalla, se veía una línea finita. */
const slice = ({ label, icon }, index, { width, height, size, drawing }) => {
  const [end, middle] = [`${height / 2}px`, `${height / 9}px`];
  const left = index === 0 ? end : middle;
  const right = index === menu.length - 1 ? end : middle;
  return `<style>${face}
  body { margin: 0; }
  .slice { width: ${width}px; padding: 0 ${width / 80}px; box-sizing: border-box; }
  .slice div { display: grid; height: ${height}px; border-radius: ${left} ${right} ${right} ${left}; background: ${GREEN};
    align-content: center; justify-items: center; gap: ${size * 0.35}px; font: 800 ${size}px/1.2 Unbounded; letter-spacing: -0.03em; }
  svg { width: ${drawing}px; fill: none; stroke: #000; stroke-width: 2.4; }
  </style><div class="slice"><div><svg viewBox="0 0 24 24"><path d="${icon}"/></svg>${label}</div></div>`;
};
const slices = {
  wide: { width: 240, height: 112, size: 23, drawing: 42 },
  narrow: { width: 140, height: 124, size: 19, drawing: 46 },
};

const plate = async ({ name, area, image }) => `<style>${face}
  * { box-sizing: border-box; margin: 0; }
  .plate { width: 600px; background: #000; color: #fff; font-family: Unbounded; }
  .picture { height: ${image ? 300 : 119}px; border: 6px solid ${GREEN}; overflow: hidden; }
  img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: left top; }
  .code { padding: 8px 12px; color: ${GREEN}; font: 700 21px/1.45 Menlo, monospace; opacity: 0.75; word-break: break-all; }
  .label { display: grid; justify-items: start; padding: 20px 22px 24px; gap: 12px; }
  h3 { font-size: 46px; font-weight: 900; letter-spacing: -0.05em; line-height: 1.05; text-transform: uppercase; text-wrap: balance; }
  p { padding: 3px 9px; background: ${GREEN}; color: #000; font-size: 25px; font-weight: 700; }
  </style>
  <div class="plate"><div class="picture">${image ? `<img src="data:image/png;base64,${await base64(`src/assets/projects/${image}.png`)}">` : `<div class="code">${`${binary} `.repeat(2)}</div>`}</div>
  <div class="label"><h3>${name}</h3><p>${area}</p></div></div>`;

/** En el celular la columna es angosta: va solo el nombre, bien grande. */
const narrowPlate = async (item) => `${await plate(item)}<style>
  .plate { width: 240px; }
  .picture { height: ${item.image ? 130 : 62}px; border-width: 4px; }
  .code { padding: 4px 8px; font-size: 14px; }
  .label { padding: 12px 10px 14px; }
  h3 { font-size: 26px; }
  p { display: none; }
  </style>`;

await mkdir(assets, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ deviceScaleFactor: 1.5 });

/** Fotografía un pedazo de HTML y lo guarda en WebP. */
async function shoot(html, selector, file) {
  await page.setContent(html);
  await page.evaluate(() => Promise.all([...document.fonts].map((one) => one.load())));
  const png = await page.locator(selector).screenshot({ omitBackground: true });
  await sharp(png).webp({ quality: 86 }).toFile(`${assets}/${file}.webp`);
}

for (const [shape, size] of Object.entries(slices))
  for (const [index, item] of menu.entries())
    await shoot(slice(item, index, size), ".slice", `menu-${item.id}-${shape}`);

await page.setViewportSize({ width: 600, height: 500 });
for (const item of plates) {
  await shoot(await plate(item), ".plate", `project-${item.id}-wide`);
  await shoot(await narrowPlate(item), ".plate", `project-${item.id}-narrow`);
}

// Los anchos de los textos hacen falta para el resaltador.
await page.setContent(`<style>${face}</style>`);
await page.evaluate(() => Promise.all([...document.fonts].map((one) => one.load())));
const texts = [["BECOME SIMPLE", 900], ...["wide", "narrow"].flatMap((shape) => layouts[shape].search.lines.map((line) => [line, 800]))];
const widths = await page.evaluate((all) => {
  const pen = document.createElement("canvas").getContext("2d");
  return Object.fromEntries(all.map(([text, weight]) => {
    pen.font = `${weight} 100px Unbounded`;
    return [text, pen.measureText(text).width / 100];
  }));
}, texts);
const widthOf = (text, _weight, size, spacing) => (widths[text] + text.length * spacing) * size;

// En el celular va siempre bajo el agua, que se ve bien con el tema claro y con el oscuro.
for (const [shape, theme] of [["wide", "light"], ["wide", "dark"], ["narrow", "dark"]])
  await writeFile(`${assets}/hero-${shape}-${theme}.svg`, hero(shape, theme, widthOf));

await browser.close();
