/**
 * Ferrofluid Hero: a whole hero section (a bar with its links, a stepped headline, a line under it, two links, a foot
 * line with the scene's controls) over a still picture of a black magnetic fluid tangled with a clear silver one. The
 * black fluid's spikes rise and fall as a field rolls along it, and lean towards the pointer like iron filings towards
 * a magnet; the clear fluid ignores the magnet and ripples on. A click sends a pulse through the spikes.
 * A free three.js example from Devault: https://devault.design/threejs-examples/ferrofluid
 * Free to use in your own and your clients' projects.
 *
 *   import { createFerrofluid } from "./ferrofluid.js";
 *   const hero = createFerrofluid(document.getElementById("hero"), { company: "Acme" });
 *   hero.set({ field: false }); // switch the field off: the spikes settle
 *   hero.pulse();               // send a pulse out from the middle of the black fluid
 *   hero.dispose();             // remove it and free the GPU memory
 *
 * The container sets the size (a hero is usually 100vh tall); the picture fills it, the headline sits over its upper
 * left and the rest along the bottom. Needs three.js r186: npm install three@0.186.1. Lodeline is a made-up company:
 * every word here is an option to replace with your own. For the look in the pictures, load the fonts Newsreader and
 * JetBrains Mono on the page; without them the system's serif and monospace stand in.
 *
 * How it moves: one picture and one map made from it, both loaded from devault.design by default. The map's red and
 * green say which way each spike of the black fluid points, measured from the picture (along its outline and its
 * gloss) and scaled by how far that part may move: nothing in the body, more out along each spike, a little past its
 * tip. Every pixel there is read from a little further back along that direction, so a spike grows out along itself
 * while the space around it holds still; near the pointer the direction bends towards it. The map's blue is the clear
 * fluid, read along a travelling wave instead. At time 0 it is the photograph. A picture of your own needs its own map
 * and its own `mass`.
 */
import * as THREE from "three";

export const defaults = {
  /** The company's name, in the bar. */
  company: "Lodeline",
  /** The bar's links, separated by commas. */
  links: "Solvers, Research, Careers",
  /** The headline. Each new line (a line break) steps in a little further than the one above. */
  headline: "Solvers that\nlearned the\nphysics.",
  /** A word of the headline set in italics in the accent colour; empty for none. */
  accentWord: "learned",
  /** The line under the headline. */
  sub: "Lodeline trains neural operators on the simulations you already run, then answers new questions about fields, flows and heat without a full solver run for each one.",
  /** The main link, under the words. */
  primary: "Explore the solvers",
  /** The second link, beside it. */
  secondary: "Talk to an engineer",
  /** A short line along the foot; empty for none. */
  proof: "Magnetics · fluids · heat · trained on your own simulations",
  /** A line up the left edge, about the picture; empty for none. */
  caption: "Field study 09 · two fluids, one magnet",
  /** The page behind it. */
  background: "#080b0f",
  /** The words' colour. */
  ink: "#efe9de",
  /** The headline's accent word, the links' numbers and the focus ring. */
  accentColor: "#b8c6ff",
  /** The field is on: the spikes stand up and a wave rolls along them. Off, they settle. */
  field: true,
  /** How far the spikes rise. 0 holds them as in the picture. */
  spikes: 1,
  /** How much the clear fluid ripples. 0 holds it still. */
  flow: 1,
  /** Time for everything at once. 0 holds it still. */
  speed: 1,
  /** Film grain over the picture, 0 for none. */
  grain: 0.02,
  /** The pointer is a magnet the spikes lean towards, and a click sends a pulse through them. */
  followPointer: true,
  /** The scroll's push into the fluid, 0 to 1, for a page to drive as the hero scrolls away. */
  progress: 0,
  /** The headline's level: 2 when the page already has its h1. */
  headingLevel: 1,
  /** Where the main link goes. */
  primaryLink: "#",
  /** Where the second link goes. */
  secondaryLink: "#",
  /** The headline's typeface. */
  displayFont: "'Newsreader', 'Source Serif 4', 'Iowan Old Style', Georgia, serif",
  /** The name's, the line's and the links' typeface. */
  textFont: "'Newsreader', 'Source Serif 4', 'Iowan Old Style', Georgia, serif",
  /** The small labels' typeface: the links' numbers, the foot line and the caption. */
  monoFont: "'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
  /** The picture: an address it can be loaded from (another site's must allow it, with CORS). */
  image: "https://devault.design/images/threejs-examples/pictures/ferrofluid.webp",
  /** The picture's map: red and green the way each spike of the black fluid points and how far it may move, blue the clear fluid. */
  map: "https://devault.design/images/threejs-examples/pictures/ferrofluid-map.webp",
  /**
   * The black fluid, measured for the default picture: [centre across, centre down (each 0 to 1), its long axis
   * across, and down]. A wave rolls along the axis, and the scroll pushes in on the centre.
   */
  mass: [0.4485, 0.5738, 0.938, -0.346],
  /** The way the clear fluid flows, across and down, for the default picture. */
  flowAxis: [0.87, -0.49],
};

/** The moment drawn when the visitor prefers reduced motion: the field's wave cresting along the top spikes. */
const STILL_AT = 7.4;
/** Below this width (CSS pixels) the bar folds into a menu and the words move to the bottom. */
const NARROW = 760;
/** The most pixels drawn: the picture is 1376 wide, so more only costs time. */
const MOST_PIXELS = 2.4e6;
/** Seconds the motion takes to grow from the still photograph at the start. */
const WAKE = 2.4;
/** How far a spike reaches, in picture heights (a picture 768 tall: about 23 pixels); the map keeps it from folding. */
const REACH = 0.03;

/* ------------------------------------------------------------------ The fluid: shaders ---------------------------- */

const quadVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fluidFrag = /* glsl */ `
  uniform sampler2D uTex;
  uniform sampler2D uMap;
  uniform vec4 uRect;        // the picture on the canvas: centre (xy) and size (zw), in canvas UV
  uniform float uAspect;     // the picture's width over its height
  uniform float uTime;
  uniform float uRise;       // how far the spikes rise now: the option, grown in from the still photograph
  uniform float uField;      // 1 with the field on, 0 off, eased between
  uniform vec4 uMass;        // the black fluid's centre (picture UV, y up) and its long axis (y up)
  uniform vec3 uMagnet;      // the pointer's magnet: where (picture UV, y up) and how strong
  uniform vec4 uPulse;       // a pulse: where it started, how far it has run (picture heights), how strong
  uniform float uFlow;
  uniform vec2 uFlowAxis;    // y up
  uniform vec3 uGround;
  uniform float uGrain;
  uniform vec2 uResolution;
  varying vec2 vUv;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec2 up = (vUv - uRect.xy) / uRect.zw + 0.5;   // this pixel in the picture, y up
    vec2 k = vec2(uAspect, 1.0);                    // picture UV to picture heights
    vec4 m = texture2D(uMap, up);
    vec2 rel = (up - uMass.xy) * k;

    // The map's red and green are the way each spike points (y up), scaled by how much of a spike this is; its blue is
    // the clear fluid. Where the clear fluid lies over the black, the black holds still.
    vec2 along2 = m.rg * 2.0 - 1.0;
    float spike = length(along2);
    vec2 outward = along2 / max(spike, 1e-3);
    spike *= 1.0 - m.b;

    // The field rolls along the fluid's long axis: the spikes rise where it crests. Off, they sink back a little.
    float along = dot(rel, uMass.zw);
    float crest = 0.5 + 0.5 * sin(uTime * 1.05 - along * 6.5);
    float lift = uRise * mix(-0.35, 0.35 + 0.65 * crest, uField);

    // The pointer's magnet: the spikes near it reach for it. A spike bends only towards a magnet in front of it; one
    // behind it (over the body) only lifts it a little, or the spike would fold back on itself.
    vec2 toMagnet = (uMagnet.xy - up) * k;
    float near = length(toMagnet);
    float pull = uMagnet.z * exp(-near * near / 0.04);
    vec2 toward = toMagnet / max(near, 1e-3);
    float facing = max(dot(outward, toward), 0.0);
    vec2 dir = normalize(mix(outward, toward, min(1.0, pull * 1.6) * 0.7 * facing) + vec2(1e-5));

    // A pulse runs out as a ring and lifts every spike it passes.
    float run = length((up - uPulse.xy) * k) - uPulse.z;
    float ring = uPulse.w * exp(-run * run / 0.02);

    // All three together ease towards the most a spike can grow before the picture would fold over itself.
    float push = lift + 0.9 * pull * (0.35 + 0.65 * facing) + 0.9 * ring;
    float reach = ${REACH} * 1.15 * tanh(push / 1.15) * spike;
    vec2 shift = dir * reach;

    // The clear fluid: a travelling wave across its flow, each point riding a small loop as water does.
    vec2 across = vec2(-uFlowAxis.y, uFlowAxis.x);
    float s = dot(rel, uFlowAxis);
    float c = dot(rel, across);
    float a1 = s * 24.0 - uTime * 1.5 + c * 8.0;
    float a2 = s * 43.0 - uTime * 2.2 - c * 5.0 + 1.3;
    float wave = sin(a1) + 0.45 * sin(a2);
    float swell = cos(a1) + 0.45 * cos(a2);
    shift += (across * wave + uFlowAxis * 0.6 * swell) * 0.0042 * uFlow * m.b;

    vec3 col = texture2D(uTex, clamp(up - shift / k, 0.0, 1.0)).rgb;
    // The light catches each swell of the clear fluid a little.
    col *= 1.0 + 0.05 * uFlow * m.b * swell;
    col += (hash12(vUv * uResolution + fract(uTime) * 173.0) - 0.5) * uGrain * (0.08 + col);

    // Outside the picture (only when a page asks for more than it covers), the page's ground.
    vec2 inside = step(vec2(0.0), up) * step(up, vec2(1.0));
    gl_FragColor = vec4(mix(uGround, max(col, 0.0), inside.x * inside.y), 1.0);
    #include <colorspace_fragment>
  }
`;

/**
 * How the picture sits on the canvas: where the black fluid's centre goes across it (a share of its width), where the
 * picture's top edge goes (a share of its height, negative above it), and the least it is scaled (picture heights per
 * canvas height). The spikes' tips stay in view along the top; the headline takes the dark space left of them.
 */
function placeOf(width) {
  return width < NARROW ? { x: 0.5, top: -0.01, scale: 1 } : { x: 0.55, top: -0.02, scale: 1.05 };
}

/* ------------------------------------------------------------------ The section: markup and style ---------------- */

let sections = 0;

const ICONS = {
  pause: "M4.5 2.5v11M11.5 2.5v11",
  play: "M4.5 2.5v11l9-5.5Z",
};
const SVG = "http://www.w3.org/2000/svg";

function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function svgElement(name, attributes) {
  const el = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, String(value));
  return el;
}

function icon(name) {
  const svg = svgElement("svg", { viewBox: "0 0 16 16", "aria-hidden": "true" });
  svg.append(svgElement("path", { d: ICONS[name] }));
  return svg;
}

/** The mark beside the name: a pole with two field lines bowing out of it, drawn in the words' colour. */
function mark() {
  const svg = svgElement("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" });
  svg.append(
    svgElement("path", { d: "M12 3c-6 3-6 15 0 18M12 3c6 3 6 15 0 18" }),
    svgElement("path", { d: "M12 3c-11 2-11 16 0 18M12 3c11 2 11 16 0 18", class: "outer" }),
    svgElement("circle", { cx: 12, cy: 12, r: 2.2, class: "pole" }),
  );
  return svg;
}

function styles(id) {
  const s = `.${id}`;
  const bg = (share) => `color-mix(in srgb, var(--bg) ${share}%, transparent)`;
  return `
${s} { position: relative; width: 100%; height: 100%; overflow: hidden; container-type: size; color: var(--ink); background: var(--bg);
  font-family: var(--text); --gutter: clamp(20px, 2.9cqw, 48px); --bar: 72px; --foot: 64px;
  --ink-2: color-mix(in srgb, var(--ink) 82%, transparent); --line: color-mix(in srgb, var(--ink) 22%, transparent); -webkit-font-smoothing: antialiased; }
${s} *, ${s} *::before, ${s} *::after { box-sizing: border-box; }
${s} :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
${s} .scene { position: absolute; inset: 0; }
${s} .scene canvas { display: block; width: 100%; height: 100%; touch-action: pan-y; cursor: crosshair; }
${s} .shade { position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(ellipse 52cqw 46cqh at 18% 30%, ${bg(84)}, ${bg(58)} 50%, transparent 78%),
    linear-gradient(0deg, ${bg(92)} 0%, ${bg(74)} 16%, ${bg(26)} 30%, transparent 40%),
    linear-gradient(180deg, ${bg(80)}, ${bg(30)} 9%, transparent 16%); }
${s} .bar { position: absolute; z-index: 3; inset: 0 0 auto; height: var(--bar); display: flex; align-items: stretch; justify-content: space-between;
  padding-left: var(--gutter); }
${s} .brand { display: inline-flex; align-items: center; gap: 12px; min-height: 44px; color: inherit; text-decoration: none;
  font: 500 14px/1 var(--text); letter-spacing: 0.2em; text-transform: uppercase; }
${s} .brand svg { width: 24px; height: 24px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.3; }
${s} .brand svg .outer { opacity: 0.45; }
${s} .brand svg .pole { fill: var(--accent); stroke: none; }
${s} .links { display: flex; }
${s} .links a, ${s} .menu a { display: inline-flex; align-items: center; gap: 10px; color: var(--ink); text-decoration: none; font: 400 15px/1 var(--text); }
${s} .links a { padding: 0 26px; border-left: 1px solid var(--line); }
${s} .links a:last-child { padding-right: var(--gutter); }
${s} .links a:hover .label, ${s} .menu a:hover .label { text-decoration: underline; text-underline-offset: 5px; }
${s} .num { font: 400 11px/1 var(--mono); color: var(--accent); letter-spacing: 0.04em; }
${s} .menu-button { display: none; align-self: center; min-height: 44px; margin-right: var(--gutter); padding: 0 18px; border-radius: 999px;
  border: 1px solid var(--line); background: ${bg(70)}; color: var(--ink); font: 400 15px/1 var(--text); cursor: pointer; }
${s} .menu { position: absolute; top: calc(var(--bar) - 4px); left: 12px; right: 12px; display: grid; padding: 6px 18px; border: 1px solid var(--line);
  border-radius: 14px; background: var(--bg); box-shadow: 0 18px 40px rgb(0 0 0 / 0.5); }
${s} .menu[hidden] { display: none; }
${s} .menu a { min-height: 48px; border-bottom: 1px solid var(--line); }
${s} .menu a:last-child { border-bottom: 0; }
${s} .content { position: absolute; z-index: 2; inset: var(--bar) 0 var(--foot); display: flex; flex-direction: column; justify-content: space-between;
  padding: clamp(24px, 9cqh, 120px) var(--gutter) clamp(18px, 3.4cqh, 36px); pointer-events: none; }
${s} .content > * { pointer-events: auto; }
${s} .headline { margin: 0; align-self: flex-start; font: 300 clamp(36px, 5.4cqw, 84px)/1.02 var(--display); letter-spacing: -0.028em; }
${s} .line { display: block; padding-left: calc(var(--i) * 0.5em); }
${s} .accent { font-style: italic; font-weight: 400; color: var(--accent); }
${s} .lower { display: flex; align-items: flex-end; justify-content: space-between; gap: 40px; }
${s} .sub { margin: 0; max-width: 29em; font: 400 clamp(15px, 1.18cqw, 18px)/1.6 var(--text); color: var(--ink-2); text-wrap: pretty; }
${s} .actions { display: flex; flex-wrap: wrap; gap: 6px 30px; justify-content: flex-end; }
${s} .actions a { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; color: var(--ink); text-decoration: underline;
  text-decoration-color: color-mix(in srgb, var(--ink) 40%, transparent); text-decoration-thickness: 1px; text-underline-offset: 7px;
  font: 400 clamp(16px, 1.25cqw, 19px)/1 var(--text); }
${s} .actions a:hover { text-decoration-color: var(--accent); }
${s} .actions .secondary { color: var(--ink-2); }
${s} .arrow { font-family: var(--mono); font-size: 0.8em; }
${s} .caption { position: absolute; z-index: 2; left: calc(var(--gutter) * 0.3); top: calc(var(--bar) + 26px); margin: 0; writing-mode: vertical-rl;
  transform: rotate(180deg); font: italic 400 13px/1 var(--display); color: var(--ink-2); letter-spacing: 0.02em; pointer-events: none; }
${s} .caption:empty { display: none; }
${s} .foot { position: absolute; z-index: 3; inset: auto 0 0; height: var(--foot); display: flex; align-items: center; justify-content: space-between;
  gap: 20px; padding-inline: var(--gutter); border-top: 1px solid var(--line); }
${s} .proof { margin: 0; font: 400 12px/1.5 var(--mono); color: var(--ink-2); letter-spacing: 0.02em; }
${s} .proof:empty { visibility: hidden; }
${s} .controls { display: flex; align-items: center; gap: 10px; margin-left: auto; }
${s} .hint { margin-right: 8px; font: 400 12px/1.4 var(--mono); color: var(--ink-2); }
${s} .field { display: inline-flex; align-items: center; gap: 10px; min-height: 44px; padding: 0 16px 0 12px; border-radius: 999px;
  border: 1px solid var(--line); background: ${bg(60)}; color: var(--ink); font: 400 15px/1 var(--text); cursor: pointer; }
${s} .field:hover { border-color: var(--accent); }
${s} .switch { position: relative; width: 30px; height: 18px; border-radius: 999px; border: 1px solid var(--ink-2); flex: none; }
${s} .switch::after { content: ""; position: absolute; top: 3px; left: 3px; width: 10px; height: 10px; border-radius: 50%; background: var(--ink-2);
  transition: transform 0.2s ease, background-color 0.2s ease; }
${s} .field[aria-pressed="true"] .switch::after { transform: translateX(12px); background: var(--accent); }
${s} .round { width: 44px; height: 44px; display: grid; place-items: center; padding: 0; cursor: pointer; border-radius: 999px;
  border: 1px solid var(--line); background: ${bg(60)}; color: var(--ink); }
${s} .round svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
${s} .round[aria-pressed="true"] svg path { fill: currentColor; }
/* A container query styles what is inside the section, never the section itself: the sizes are set on its children. */
@container (max-width: ${NARROW}px) {
  ${s} > * { --bar: 60px; --foot: 108px; }
  ${s} .shade { background: linear-gradient(0deg, ${bg(96)} 0%, ${bg(90)} 48%, ${bg(58)} 60%, transparent 72%),
    linear-gradient(180deg, ${bg(86)}, ${bg(40)} 9%, transparent 16%); }
  ${s} .links, ${s} .caption, ${s} .hint { display: none; }
  ${s} .menu-button { display: inline-flex; align-items: center; }
  ${s} .content { justify-content: flex-end; gap: 16px; padding-top: 0; padding-bottom: 14px; }
  ${s} .headline { font-size: clamp(30px, 8.8cqw, 48px); line-height: 1.04; }
  ${s} .line { padding-left: calc(var(--i) * 0.42em); }
  ${s} .lower { flex-direction: column; align-items: flex-start; gap: 6px; }
  ${s} .sub { font-size: 15px; line-height: 1.5; }
  ${s} .actions { justify-content: flex-start; gap: 0 26px; }
  ${s} .foot { flex-direction: column; align-items: stretch; justify-content: center; gap: 10px; padding-block: 0 14px; }
  ${s} .controls { margin-left: 0; }
  ${s} .field { margin-right: auto; }
}
/* Where the foot gets crowded, the hint goes first. */
@container (max-width: 1120px) { ${s} .hint { display: none; } }
/* A phone too short for the proof line leaves it out rather than crowd the words. */
@container (max-width: ${NARROW}px) and (max-height: 640px) { ${s} > * { --foot: 68px; } ${s} .proof { display: none; } }
@media (prefers-reduced-motion: reduce) { ${s} .switch::after { transition: none; } }
`;
}

/** Builds the section in the container: the picture's layer, the shade over it, the bar, the words and the foot. */
function buildSection(container) {
  sections += 1;
  const id = `dv-ferro-hero-${sections}`;
  const root = element("div", id);
  const style = element("style");
  style.textContent = styles(id);
  const scene = element("div", "scene");
  const shade = element("div", "shade");
  shade.setAttribute("aria-hidden", "true");

  const bar = element("header", "bar");
  const brand = element("a", "brand");
  const name = element("span");
  brand.append(mark(), name);
  const links = element("nav", "links");
  links.setAttribute("aria-label", "Main");
  const menuButton = element("button", "menu-button", "Menu");
  menuButton.type = "button";
  menuButton.setAttribute("aria-expanded", "false");
  const menu = element("nav", "menu");
  menu.id = `${id}-menu`;
  menu.hidden = true;
  menu.setAttribute("aria-label", "Main, folded");
  menuButton.setAttribute("aria-controls", menu.id);
  bar.append(brand, links, menuButton, menu);

  const content = element("div", "content");
  const lower = element("div", "lower");
  const sub = element("p", "sub");
  const actions = element("div", "actions");
  const primary = element("a", "primary");
  const secondary = element("a", "secondary");
  actions.append(primary, secondary);
  lower.append(sub, actions);
  const caption = element("p", "caption");
  caption.setAttribute("aria-hidden", "true");

  const foot = element("div", "foot");
  const proof = element("p", "proof");
  const controls = element("div", "controls");
  const hint = element("span", "hint", "The black fluid follows your pointer · click to pulse");
  hint.setAttribute("aria-hidden", "true");
  const field = element("button", "field");
  field.type = "button";
  const knob = element("span", "switch");
  knob.setAttribute("aria-hidden", "true");
  field.append(knob, "Magnetic field");
  const pause = element("button", "round");
  pause.type = "button";
  pause.setAttribute("aria-label", "Pause the animation");
  pause.setAttribute("aria-pressed", "false");
  pause.append(icon("pause"));
  controls.append(hint, field, pause);
  foot.append(proof, controls);

  root.append(style, scene, shade, bar, content, caption, foot);
  container.append(root);
  return { root, scene, name, brand, links, menuButton, menu, content, lower, sub, primary, secondary, caption, proof, field, pause, heading: null };
}

/** A link with its arrow, the arrow left out of what a screen reader says. */
function linkWords(a, words, arrow) {
  const tail = element("span", "arrow", arrow);
  tail.setAttribute("aria-hidden", "true");
  a.replaceChildren(document.createTextNode(`${words} `), tail);
}

/** The headline's lines, each stepped in further than the last, with the accent word picked out where it first comes. */
function headlineLines(heading, text, accentWord) {
  const lines = String(text).split("\n").map((line) => line.trim()).filter(Boolean);
  let accented = !accentWord;
  const made = lines.map((line, i) => {
    const el = element("span", "line");
    el.style.setProperty("--i", String(i));
    const at = accented ? -1 : line.indexOf(accentWord);
    if (at < 0) {
      el.textContent = line;
    } else {
      accented = true;
      el.append(line.slice(0, at), element("em", "accent", accentWord), line.slice(at + accentWord.length));
    }
    return el;
  });
  heading.replaceChildren(...made);
}

/** Puts the options' words, links and colours into the section. */
function fill(section, o) {
  const { root, name, brand, links, menu, content, lower, sub, primary, secondary, caption, proof } = section;
  root.style.setProperty("--bg", o.background);
  root.style.setProperty("--ink", o.ink);
  root.style.setProperty("--accent", o.accentColor);
  root.style.setProperty("--display", o.displayFont);
  root.style.setProperty("--text", o.textFont);
  root.style.setProperty("--mono", o.monoFont);
  name.textContent = o.company;
  brand.href = "#";
  const names = String(o.links).split(",").map((n) => n.trim()).filter(Boolean);
  const link = (label, i) => {
    const a = element("a");
    a.href = "#";
    a.append(element("span", "num", String(i + 1).padStart(2, "0")), element("span", "label", label));
    a.firstChild.setAttribute("aria-hidden", "true");
    return a;
  };
  links.replaceChildren(...names.map((label, i) => link(label, i)));
  const menuPrimary = element("a", "", o.primary);
  menuPrimary.href = o.primaryLink;
  menu.replaceChildren(...names.map((label, i) => link(label, i)), menuPrimary);

  // The heading is remade when its level changes; its words are set every time.
  const level = Math.min(6, Math.max(1, Math.round(o.headingLevel)));
  if (section.heading?.tagName !== `H${level}`) section.heading = element(`h${level}`, "headline");
  headlineLines(section.heading, o.headline, o.accentWord);
  sub.textContent = o.sub;
  linkWords(primary, o.primary, "(→)");
  primary.href = o.primaryLink;
  linkWords(secondary, o.secondary, "(↗)");
  secondary.href = o.secondaryLink;
  secondary.hidden = !o.secondary;
  caption.textContent = o.caption;
  proof.textContent = o.proof;
  content.replaceChildren(section.heading, lower);
}

/* ------------------------------------------------------------------ Together ------------------------------------- */

/**
 * At most the pixels the screen shows, with a quarter to spare: a section shrunk into a small box (a preview card,
 * scaled with a CSS transform) draws far fewer than its own layout's size, and at full size this changes nothing.
 */
function shownRatio(el, width) {
  const shown = el.getBoundingClientRect().width;
  if (shown <= 0 || width <= 0) return 2;
  return Math.max(0.2, ((globalThis.devicePixelRatio || 1) * shown * 1.25) / width);
}

export function createFerrofluid(container, options = {}) {
  let o = { ...defaults, ...options };
  const reduced = globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const section = buildSection(container);
  fill(section, o);

  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance", stencil: false, depth: false });
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  section.scene.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    uTex: { value: null }, uMap: { value: null }, uRect: { value: new THREE.Vector4(0.5, 0.5, 1, 1) }, uAspect: { value: 1376 / 768 },
    uTime: { value: STILL_AT }, uRise: { value: 0 }, uField: { value: 1 },
    uMass: { value: new THREE.Vector4() }, uMagnet: { value: new THREE.Vector3(0.5, 0.5, 0) }, uPulse: { value: new THREE.Vector4(0.5, 0.5, 0, 0) },
    uFlow: { value: 0 }, uFlowAxis: { value: new THREE.Vector2(1, 0) }, uGround: { value: new THREE.Color() }, uGrain: { value: 0.02 },
    uResolution: { value: new THREE.Vector2(1, 1) },
  };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: quadVert, fragmentShader: fluidFrag, uniforms, depthTest: false, depthWrite: false }));
  quad.frustumCulled = false;
  scene.add(quad);

  const view = { width: 1, height: 1, rect: { cx: 0.5, cy: 0.5, w: 1, h: 1 } };
  // The pointer's magnet: where it is wanted and where it is (picture UV, y up), and its strength.
  const magnet = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, power: 0, want: 0 };
  // A pulse keeps its own clock, so one sent while the hero is paused still runs out.
  const pulse = { x: 0.5, y: 0.5, age: 100 };
  const field = { on: Boolean(o.field), amount: o.field ? 1 : 0 };
  // Held still (reduced motion), it shows its chosen moment; moving, it starts from the photograph.
  let elapsed = reduced ? STILL_AT : 0;
  let playing = !reduced;
  let disposed = false;
  let onScreen = true;
  let loaded = false;
  let frame = 0;
  let last = 0;

  /** The picture covering the canvas as `placeOf` asks, then grown about the fluid's centre by the scroll. */
  function layout() {
    const { width, height } = view;
    const across = width / height;
    const iw = uniforms.uAspect.value;
    const focus = { x: o.mass[0], y: o.mass[1] };
    const place = placeOf(width);
    // Picture heights per canvas height, at least enough to cover it; then its edges, kept from uncovering the canvas.
    const scale = Math.max(place.scale, 1, across / iw);
    const w = (scale * iw) / across;
    const left = Math.min(0, Math.max(1 - w, place.x - focus.x * w));
    const top = Math.min(0, Math.max(1 - scale, place.top));
    // The scroll grows it about the fluid's centre (from the top, in canvas shares).
    const pull = o.progress * o.progress * (3 - 2 * o.progress);
    const grow = 1 + 0.6 * pull;
    const at = { x: left + focus.x * w, y: top + focus.y * scale };
    const gw = w * grow;
    const gh = scale * grow;
    // Canvas UV runs up the canvas.
    view.rect = { cx: at.x + (0.5 - focus.x) * gw, cy: 1 - (at.y + (0.5 - focus.y) * gh), w: gw, h: gh };
    uniforms.uRect.value.set(view.rect.cx, view.rect.cy, view.rect.w, view.rect.h);
  }

  function applyOptions() {
    const [mx, my, ax, ay] = o.mass;
    const axis = Math.hypot(ax, ay) || 1;
    uniforms.uMass.value.set(mx, 1 - my, ax / axis, -ay / axis);
    const [fx, fy] = o.flowAxis;
    const flowAxis = Math.hypot(fx, fy) || 1;
    uniforms.uFlowAxis.value.set(fx / flowAxis, -fy / flowAxis);
    uniforms.uGround.value.set(o.background);
    uniforms.uGrain.value = o.grain;
    renderer.setClearColor(new THREE.Color(o.background), 1);
    if (Boolean(o.field) !== field.on) setField(Boolean(o.field));
    layout();
  }

  /** A point on the canvas (client pixels) in the picture's UV, y up. */
  function pictureAt(clientX, clientY) {
    const box = canvas.getBoundingClientRect();
    const { rect } = view;
    return {
      x: ((clientX - box.left) / box.width - rect.cx) / rect.w + 0.5,
      y: (1 - (clientY - box.top) / box.height - rect.cy) / rect.h + 0.5,
    };
  }

  function update(dt) {
    // Everything grows in from the still photograph over the first seconds of the hero's own time.
    const woken = Math.min(1, elapsed / WAKE);
    const grow = woken * woken * (3 - 2 * woken);
    field.amount += ((field.on ? 1 : 0) - field.amount) * (1 - Math.exp(-dt * 1.6));
    const near = 1 - Math.exp(-dt * 5);
    magnet.x += (magnet.tx - magnet.x) * near;
    magnet.y += (magnet.ty - magnet.y) * near;
    magnet.power += (magnet.want - magnet.power) * (1 - Math.exp(-dt * 3));
    pulse.age += dt;
    uniforms.uPulse.value.set(pulse.x, pulse.y, pulse.age * 0.55, pulse.age < 4 ? Math.exp(-pulse.age * 1.3) : 0);
    uniforms.uMagnet.value.set(magnet.x, magnet.y, magnet.power * grow);
    uniforms.uField.value = field.amount;
    uniforms.uRise.value = o.spikes * grow;
    uniforms.uFlow.value = o.flow * grow;
    uniforms.uTime.value = elapsed;
  }

  function draw(dt = 0) {
    if (!loaded) return;
    update(dt);
    renderer.render(scene, camera);
  }

  /** Something still settles while time is held: the magnet, the field or a pulse. */
  function settling() {
    const target = field.on ? 1 : 0;
    return Math.abs(target - field.amount) > 0.002 || Math.abs(magnet.want - magnet.power) > 0.002 ||
      Math.hypot(magnet.tx - magnet.x, magnet.ty - magnet.y) > 0.0005 || pulse.age < 4;
  }

  function tick(now) {
    frame = 0;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    if (playing) elapsed += dt * o.speed;
    draw(dt);
    if (onScreen && (playing || settling())) frame = requestAnimationFrame(tick);
  }

  function wake() {
    if (frame || !onScreen) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  }

  /** Switches the field on (the spikes stand and the wave rolls) or off (they settle). */
  function setField(on) {
    field.on = on;
    section.field.setAttribute("aria-pressed", String(on));
    wake();
  }

  /** Sends a pulse out through the spikes, from a point of the picture (UV, y up) or from the fluid's middle. */
  function sendPulse(at) {
    pulse.x = at ? at.x : o.mass[0];
    pulse.y = at ? at.y : 1 - o.mass[1];
    pulse.age = 0;
    wake();
  }

  function onMove(event) {
    if (!o.followPointer) return;
    if (event.pointerType !== "mouse" && event.buttons === 0) return;
    const at = pictureAt(event.clientX, event.clientY);
    magnet.tx = at.x;
    magnet.ty = at.y;
    // The magnet appears where the pointer comes in, rather than sweeping across from where it last was.
    if (magnet.power < 0.02) {
      magnet.x = at.x;
      magnet.y = at.y;
    }
    magnet.want = 1;
    wake();
  }
  function onLeave() {
    magnet.want = 0;
    wake();
  }
  function onDown(event) {
    if (!o.followPointer || event.button !== 0) return;
    onMove(event);
    sendPulse(pictureAt(event.clientX, event.clientY));
  }
  function onUp(event) {
    if (event.pointerType !== "mouse") onLeave();
  }
  function onPause() {
    playing = !playing;
    const paused = !playing;
    section.pause.setAttribute("aria-pressed", String(paused));
    section.pause.setAttribute("aria-label", paused ? "Play the animation" : "Pause the animation");
    section.pause.replaceChildren(icon(paused ? "play" : "pause"));
    if (playing) wake();
  }
  function onField() {
    setField(!field.on);
  }
  function onMenu() {
    const open = section.menuButton.getAttribute("aria-expanded") !== "true";
    section.menuButton.setAttribute("aria-expanded", String(open));
    section.menu.hidden = !open;
    if (open) section.menu.querySelector("a")?.focus();
  }
  function onKey(event) {
    if (event.key !== "Escape" || section.menu.hidden) return;
    section.menu.hidden = true;
    section.menuButton.setAttribute("aria-expanded", "false");
    section.menuButton.focus();
  }
  section.root.addEventListener("pointermove", onMove, { passive: true });
  section.root.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  section.field.addEventListener("click", onField);
  section.pause.addEventListener("click", onPause);
  section.menuButton.addEventListener("click", onMenu);
  section.root.addEventListener("keydown", onKey);
  section.field.setAttribute("aria-pressed", String(field.on));
  if (reduced) {
    section.pause.setAttribute("aria-pressed", "true");
    section.pause.setAttribute("aria-label", "Play the animation");
    section.pause.replaceChildren(icon("play"));
  }

  function resize() {
    const width = section.root.clientWidth;
    const height = section.root.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2, Math.sqrt(MOST_PIXELS / (width * height)), shownRatio(section.root, width)));
    renderer.setSize(width, height, false);
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    uniforms.uResolution.value.set(size.x, size.y);
    view.width = width;
    view.height = height;
    layout();
    if (!frame) draw();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(section.root);
  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen && playing) wake();
    if (!onScreen) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  visibility.observe(section.root);

  // The words arrive gently (opacity only), never holding back the links.
  if (!reduced) {
    for (const [i, el] of [section.heading, section.sub].entries()) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: i * 160, easing: "ease-out", fill: "backwards" });
    }
  }

  applyOptions();
  resize();

  /** Loads one texture, or says it could not. */
  function load(url, colorSpace) {
    return new Promise((resolve) => {
      new THREE.TextureLoader().load(
        url,
        (texture) => {
          texture.colorSpace = colorSpace;
          texture.wrapS = THREE.ClampToEdgeWrapping;
          texture.wrapT = THREE.ClampToEdgeWrapping;
          resolve(texture);
        },
        undefined,
        () => {
          console.error(`Ferrofluid Hero: could not load the picture at ${url}`);
          resolve(null);
        },
      );
    });
  }

  const ready = Promise.all([load(o.image, THREE.SRGBColorSpace), load(o.map, THREE.NoColorSpace)]).then(([picture, map]) => {
    if (disposed || !picture || !map) {
      picture?.dispose();
      map?.dispose();
      return;
    }
    picture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    uniforms.uTex.value = picture;
    uniforms.uMap.value = map;
    uniforms.uAspect.value = picture.image.width / picture.image.height;
    loaded = true;
    layout();
    draw();
    if (playing) wake();
  });

  return {
    /** Settles once the picture and its map have loaded and the first frame is drawn (or they could not be loaded). */
    ready,
    /** Sends a pulse out through the spikes from the black fluid's middle, as a click does where it lands. */
    pulse() {
      sendPulse(null);
    },
    /** Change options while it runs (the picture and the map are read once, when it starts). */
    set(next) {
      o = { ...o, ...next };
      fill(section, o);
      applyOptions();
      if (!frame) draw();
    },
    play() {
      if (!playing) onPause();
    },
    pause() {
      if (playing) onPause();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibility.disconnect();
      section.root.removeEventListener("pointermove", onMove);
      section.root.removeEventListener("pointerleave", onLeave);
      section.root.removeEventListener("keydown", onKey);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      uniforms.uTex.value?.dispose();
      uniforms.uMap.value?.dispose();
      quad.geometry.dispose();
      quad.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      section.root.remove();
    },
  };
}