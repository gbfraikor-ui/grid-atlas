// Grid Atlas front end. Styling and UI only: every fact comes from site/data/<region>/.

const REGION = "nova";
const DATA = `data/${REGION}`;

// --- themes ------------------------------------------------------------------
// Three looks for the same data. Each sets the basemap (a Protomaps style plus color overrides), its icon set,
// and every data color on the map; style.css sets the page colors per theme. Chosen with theme= in the address.
const THEMES = {
  paper: {
    label: "Paper", flavor: "light", sprite: "light",
    basemap: { background: "#EFE9DC", earth: "#EFE9DC", water: "#C9D6DA", buildings: "#DCD3C1", park_a: "#E3E0CC", park_b: "#D6D7BC",
      wood_a: "#E3E0CC", wood_b: "#D6D7BC", scrub_a: "#E6E2D0", scrub_b: "#D9D8C2", school: "#E8E1D2", hospital: "#E8E1D2", industrial: "#E5DECF" },
    accent: "#B5452B", heat: [[0, "rgba(181,69,43,0)"], [0.2, "rgba(181,69,43,0.25)"], [0.5, "rgba(181,69,43,0.55)"], [0.8, "#B5452B"], [1, "#7A2A18"]],
    proposed: "#C99A3B", siting: "#8C8070", substationRing: "#5B8DB8",
    voltage: ["#1F3A5F", "#2F6690", "#5B8DB8", "#8FB3D1"], noVoltage: "#A89A82", substation: "#2F6690",
    inForce: { not_allowed: "#9E3B3B", approval_only: "#D4A24C", by_right_limited: "#6E9A5B", unclear: "#8A8E99", not_researched: "#EFE9DC" },
    stage: { adopted: "#A8553F", proposed: "#D4A24C", withdrawn: "#8A8E99", not_researched: "#EFE9DC" },
    use: { Residential: "#D4A017", Education: "#3F8F6B", Commercial: "#7B6FA8", Industrial: "#B7793F", Government: "#5E7FA3",
      Assembly: "#A65E6E", Agriculture: "#8A9A4B", "Utility and Misc": "#A89A82", Unclassified: "#BDB3A1" },
    countyFill: [0.13, 0.24],  // county shading opacity [resting, hover]; light paper shows tints strongly
    county: "#7A6B52", glow: "#C9B99A", halo: "#FBF8F1", close: "#2B2418", stroke: "#FBF8F1",
  },
  clear: {
    label: "Clear", flavor: "light", sprite: "light",
    basemap: { background: "#F2F3F4", earth: "#F2F3F4", water: "#D6E2EA", buildings: "#E1E3E6", park_a: "#E7EBE6", park_b: "#DCE3DA",
      wood_a: "#E7EBE6", wood_b: "#DCE3DA", scrub_a: "#EAEDE8", scrub_b: "#DFE5DD", school: "#ECEDEE", hospital: "#ECEDEE", industrial: "#E8E9EB" },
    accent: "#C2185B", heat: [[0, "rgba(194,24,91,0)"], [0.2, "rgba(194,24,91,0.22)"], [0.5, "rgba(194,24,91,0.5)"], [0.8, "#C2185B"], [1, "#7D0F3A"]],
    proposed: "#E08E0B", siting: "#9AA0A8", substationRing: "#5AA0D8",
    voltage: ["#0D3B66", "#1F6FB2", "#5AA0D8", "#9CC5E8"], noVoltage: "#9AA0A8", substation: "#1F6FB2",
    inForce: { not_allowed: "#D64545", approval_only: "#F0B23E", by_right_limited: "#5DAA68", unclear: "#9AA0A8", not_researched: "#F2F3F4" },
    stage: { adopted: "#D9634F", proposed: "#F0B23E", withdrawn: "#9AA0A8", not_researched: "#F2F3F4" },
    use: { Residential: "#F2A900", Education: "#2E9E6A", Commercial: "#7C6BD6", Industrial: "#D9822B", Government: "#4C84C4",
      Assembly: "#D45D79", Agriculture: "#7FA33A", "Utility and Misc": "#9AA0A8", Unclassified: "#C3C7CC" },
    countyFill: [0.11, 0.22],
    county: "#5F6670", glow: "#B9C3CF", halo: "#FFFFFF", close: "#1B1F24", stroke: "#FFFFFF",
  },
  night: {
    label: "Night grid", flavor: "dark", sprite: "dark", basemap: {},
    accent: "#FF7A59", heat: [[0, "rgba(255,122,89,0)"], [0.2, "rgba(255,122,89,0.35)"], [0.5, "#FF7A59"], [0.8, "#FFB8A3"], [1, "#FFF3EF"]],
    proposed: "#E8B04A", siting: "#C9D6EA", substationRing: "#9FB3D1",
    voltage: ["#FFFFFF", "#4FD8FF", "#3D8BFF", "#8F7BFF"], noVoltage: "#8A93A3", substation: "#D8DEE9",
    inForce: { not_allowed: "#D9534F", approval_only: "#E8A94A", by_right_limited: "#6DBB7A", unclear: "#5B6B88", not_researched: "#1C222D" },
    stage: { adopted: "#E8735A", proposed: "#E8B04A", withdrawn: "#5B6B88", not_researched: "#1C222D" },
    use: { Residential: "#FFD166", Education: "#6EE7A7", Commercial: "#B8A6FF", Industrial: "#F4A261", Government: "#A3C4F3",
      Assembly: "#F28482", Agriculture: "#A7C957", "Utility and Misc": "#ADB5BD", Unclassified: "#6C757D" },
    countyFill: [0.28, 0.45],
    county: "#C9D6EA", glow: "#8AB4F8", halo: "#0B0E14", close: "#FFFFFF", stroke: "#0B0E14",
  },
};
const DEFAULT_THEME = "paper";
const THEME_NAME = THEMES[new URLSearchParams(location.hash.slice(1)).get("theme")] ? new URLSearchParams(location.hash.slice(1)).get("theme") : DEFAULT_THEME;
const THEME = THEMES[THEME_NAME];
document.documentElement.dataset.theme = THEME_NAME;  // style.css reads this for the page colors

// Fill color for each county, by the stage of its most recent policy row.
const STAGE_COLORS = {
  adopted: THEME.stage.adopted,
  effective: THEME.stage.adopted,
  proposed: THEME.stage.proposed,
  withdrawn: THEME.stage.withdrawn,
  failed: THEME.stage.withdrawn,
  rescinded: THEME.stage.withdrawn,
  voided: THEME.stage.withdrawn,
  not_researched: THEME.stage.not_researched,
};
const STAGE_LABELS = {
  adopted: "Latest action adopted / in effect",
  proposed: "Latest action proposed",
  withdrawn: "Latest action withdrawn, failed, rescinded, or voided",
  not_researched: "Not yet researched",
};

// Fill color by the rules a new data center applicant faces today (policy/<region>_in_force.csv).
const IN_FORCE = {
  not_allowed: { label: "Not allowed in any zoning district", color: THEME.inForce.not_allowed },
  approval_only: { label: "Board approval required for every new one", color: THEME.inForce.approval_only },
  by_right_limited: { label: "By right in limited areas", color: THEME.inForce.by_right_limited },
  unclear: { label: "Rules adopted, category unclear", color: THEME.inForce.unclear },
  not_researched: { label: "Not yet researched", color: THEME.inForce.not_researched },
};

// What each policy does to data center development (hand-coded in policy/<region>.csv, see policy/README.md).
const DIRECTIONS = {
  tightens: { label: "Tightens", color: THEME.inForce.not_allowed },
  loosens: { label: "Loosens", color: THEME.inForce.by_right_limited },
  neutral: { label: "Neutral", color: THEME.inForce.unclear },
  unclear: { label: "Unclear", color: THEME.inForce.unclear },
};

// The two ways to shade counties. Each names the county property it reads and its legend entries.
const VIEWS = {
  in_force: {
    label: "Rules in force",
    property: "in_force",
    colors: Object.fromEntries(Object.entries(IN_FORCE).map(([key, c]) => [key, c.color])),
    legend: Object.values(IN_FORCE).map((c) => [c.color, c.label]),
  },
  latest: {
    label: "Latest action",
    property: "latest_stage",
    colors: STAGE_COLORS,
    legend: Object.entries(STAGE_LABELS).map(([stage, label]) => [STAGE_COLORS[stage], label]),
  },
};
// Share links: the part of the address after # holds map=zoom/lat/lng (kept up to date by MapLibre),
// view= (county shading), and off= (layers turned off), so a link reopens the same view.
function hashParams() {
  return new URLSearchParams(location.hash.slice(1));
}
function setHashParam(key, value) {
  const params = hashParams();
  if (value) params.set(key, value);
  else params.delete(key);
  // Written by hand, not params.toString(), so the slashes in map=zoom/lat/lng stay readable to MapLibre.
  history.replaceState(null, "", `#${[...params].map(([k, v]) => `${k}=${v}`).join("&")}`);
}

let view = VIEWS[hashParams().get("view")] ? hashParams().get("view") : "in_force";
let mapRef = null;
let regionRef = null;  // region.json, kept for the slider  // set once the map exists, so the view switch can recolor it

function fillColor() {
  const v = VIEWS[view];
  return ["match", ["get", v.property], ...Object.entries(v.colors).flat(), THEME.inForce.unclear];
}

// Light enough to see the basemap through. Counties with no research get no fill at all.
function fillOpacity() {
  const hover = ["boolean", ["feature-state", "hover"], false];
  const [rest, hovered] = THEME.countyFill;
  return ["case", ["==", ["get", VIEWS[view].property], "not_researched"], ["case", hover, 0.12, 0], hover, hovered, rest];
}

// Color, line width, and circle size by highest voltage, lowest class first. "from" is the bottom of each class in kV.
const VOLTAGE_CLASSES = [
  { from: 500, label: "500 kV", color: THEME.voltage[0], width: 2.6, radius: 6 },
  { from: 230, label: "230 kV up to 500 kV", color: THEME.voltage[1], width: 1.9, radius: 4.5 },
  { from: 115, label: "115 kV up to 230 kV", color: THEME.voltage[2], width: 1.4, radius: 3.5 },
  { from: 0, label: "Under 115 kV", color: THEME.voltage[3], width: 1.1, radius: 3 },
].reverse();
const NO_VOLTAGE = { label: "No voltage tag in OSM", color: THEME.noVoltage, width: 1, radius: 3 };

// Data center buildings: real outlines at every zoom. With Glow on, a soft heat map under them shows where
// footprint concentrates when zoomed out, fading by DATA_CENTER_ZOOM.
const DATA_CENTER_COLOR = THEME.accent;
const DATA_CENTER_ZOOM = 12;
// Heat map colors from low to high density: clear, through the theme's data center color, to its extreme.
const HEAT_STOPS = THEME.heat;
const HEAT_COLORS = ["interpolate", ["linear"], ["heatmap-density"], ...HEAT_STOPS.flat()];

// Rule-distance rings: drawn at every zoom, labeled from RING_LABEL_ZOOM. Nearer rings draw stronger.
const RING_LABEL_ZOOM = 13;
const SUBSTATION_RING_COLOR = THEME.substationRing;
// One look per kind of rule distance (regions/<region>.yaml), so adopted, proposed, and siting read apart.
const RING_KINDS = {
  adopted: { label: "Adopted setback", color: THEME.accent, dash: [1, 0], width: 1.8 },
  proposed: { label: "Proposed, not adopted", color: THEME.proposed, dash: [4, 3], width: 1.4 },
  siting: { label: "Siting distance, not a buffer", color: THEME.siting, dash: [1, 3], width: 1.2 },
};
const RING_OPACITY = ["interpolate", ["linear"], ["get", "distance_ft"], 200, 0.95, 750, 0.75, 5280, 0.5];
let ringsData = null;  // rings.geojson, loaded in main() when built; the legend lists its distances

// Buildings near data centers (FEMA use classes), real outlines at every zoom. Homes and schools get the
// warmest, most distinct colors since they are what setbacks protect.
const USE_COLORS = THEME.use;
// Closer buildings draw more solid; inside the innermost ring they also get a strong outline (THEME.close).
const BUILDING_OPACITY = ["match", ["get", "ring_ft"], 200, 0.9, 500, 0.65, 0.4];
const useKey = (use) => `use_${use.toLowerCase().replace(/\W+/g, "_")}`;  // for off= in share links

// "750 ft" or "1 mile": distances of a mile or more read better in miles.
function distanceText(feet) {
  return feet >= 5280 ? `${+(feet / 5280).toFixed(2)} mile${feet === 5280 ? "" : "s"}` : `${feet} ft`;
}

// --- small helpers ---------------------------------------------------------

// Data file addresses carry the build time from region.json (?v=...), so a new deploy changes every
// address and browsers fetch fresh data instead of a cached copy (GitHub Pages lets them cache 10 minutes).
let dataVersion = "";
function dataUrl(file) {
  return `${DATA}/${file}?v=${dataVersion}`;
}

async function loadJSON(path, options = {}) {
  const response = await fetch(path, options);
  if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
  return response.json();
}

// Build an element. Text always goes in via textContent, never as HTML.
function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  for (const child of children) node.append(child);
  return node;
}

function stageBadge(stage) {
  const badge = el("span", { className: "stage", textContent: stage });
  badge.style.setProperty("--badge", STAGE_COLORS[stage] || STAGE_COLORS.withdrawn);
  return badge;
}

function policyRow(row) {
  const source = row.source_url
    ? el("a", { href: row.source_url, target: "_blank", rel: "noopener", textContent: row.source_title || "source" })
    : "no source";
  const node = el("div", { className: "policy-row" }, [
    row.town ? el("div", { className: "town", textContent: `Town of ${row.town}` }) : "",
    el("div", { className: "meta" }, [stageBadge(row.stage), ` ${row.date} · ${row.action.replaceAll("_", " ")}`]),
    el("p", { textContent: row.summary }),
    row.direction ? directionLine(row) : "",
    el("p", { className: "meta" }, [source, ` (${row.source_type}, checked ${row.as_of})`]),
    row.notes ? el("details", {}, [el("summary", { textContent: "Notes" }), row.notes]) : "",
  ]);
  node.dataset.key = policyKey(row);
  return node;
}

function directionLine(row) {
  const d = DIRECTIONS[row.direction] || DIRECTIONS.unclear;
  const badge = el("span", { className: "stage", textContent: d.label });
  badge.style.setProperty("--badge", d.color);
  return el("p", { className: "meta direction" }, [badge, ` ${row.direction_note}`]);
}

// One policy row = one stage of one policy on one date.
const policyKey = (row) => `${row.policy_id}|${row.stage}|${row.date}`;

// --- sidebar sections ------------------------------------------------------

// A short line drawn like the ring on the map: solid, dashed, or dotted in the ring's color.
function ringSwatch(kind) {
  const swatch = el("span", { className: "swatch-ring" });
  const style = kind.dash[1] === 0 ? "solid" : kind.dash[0] > 1 ? "dashed" : "dotted";
  swatch.style.borderTop = `2px ${style} ${kind.color}`;
  return swatch;
}

function legendRow(color, label, className = "swatch") {
  const swatch = el("span", { className });
  swatch.style.background = color;
  return el("div", { className: "legend-row" }, [swatch, label]);
}

// Two radio buttons that switch the county shading between views.
function viewSwitch(region) {
  return el("div", { className: "view-switch" }, Object.entries(VIEWS).map(([key, v]) => {
    const radio = el("input", { type: "radio", name: "view", value: key, checked: key === view });
    radio.addEventListener("change", () => {
      view = key;
      setHashParam("view", key);
      if (mapRef) {
        mapRef.setPaintProperty("counties-fill", "fill-color", fillColor());
        mapRef.setPaintProperty("counties-fill", "fill-opacity", fillOpacity());
      }
      renderLegend(region);
    });
    return el("label", {}, [radio, v.label]);
  }));
}

// The map key (floating on the map) holds colors only; what they mean and where they come from goes to the
// Method tab. Both are rebuilt here, since the key changes with the county shading view.
function renderLegend(region) {
  const key = [el("h2", { textContent: "County shading" }), viewSwitch(region), ...VIEWS[view].legend.map(([color, label]) => legendRow(color, label))];
  const notes = [el("h2", { textContent: "County shading" }),
    el("p", { textContent: "Rules in force: our reading of what a new data center applicant faces today, citing the policy rows it rests on. Latest action: the stage of each county's most recent policy row." })];

  const lines = region.layers.transmission;
  if (lines.status === "built") {
    key.push(
      el("h2", { textContent: `Transmission, ${lines.min_kv} kV and up` }),
      ...[...VOLTAGE_CLASSES].reverse().map((c) => legendRow(c.color, c.label, "swatch-line")),
      legendRow(NO_VOLTAGE.color, NO_VOLTAGE.label, "swatch-line"),
    );
    if (region.layers.substations.status === "built") key.push(legendRow(THEME.substation, "Substation site, by highest voltage"));
    notes.push(el("h2", { textContent: "Transmission lines and substations" }), el("p", { textContent: lines.note }));
  }

  const dcs = region.layers.data_centers;
  if (dcs.status === "built") {
    key.push(
      el("h2", { textContent: "Data centers" }),
      legendRow(DATA_CENTER_COLOR, "Data center building (OSM)"),
      legendRow(`linear-gradient(to right, ${HEAT_STOPS.slice(1).map(([, c]) => c).join(", ")})`, "Glow: where footprint concentrates", "swatch-heat"),
    );
    notes.push(el("h2", { textContent: "Data centers" }), el("p", { textContent: dcs.note }));
  }

  const buildings = region.layers.buildings;
  if (buildings?.status === "built") {
    key.push(el("p", { className: "hint", textContent: `Nearby buildings: colored by use (Layers tab), brighter when closer; white outline inside 200 ft.` }));
    notes.push(el("h2", { textContent: `Buildings within ${buildings.within_ft} ft of data centers` }),
      el("p", { textContent: "Colored by FEMA use class. Brighter means closer: solid with a white outline inside 200 ft, fainter out to 750 ft. Click a building for its distance." }),
      el("p", { textContent: buildings.note }));
  }

  if (ringsData) {
    const dcRings = ringsData.features.map((f) => f.properties).filter((p) => p.layer === "data_centers");
    key.push(
      el("h2", { textContent: "Rule-distance rings" }),
      ...dcRings.map((p) => el("div", { className: "legend-row" }, [ringSwatch(RING_KINDS[p.kind]), `${distanceText(p.distance_ft)} · ${p.label}`])),
      el("div", { className: "legend-row" }, [ringSwatch({ color: SUBSTATION_RING_COLOR, dash: [1, 3] }), "Same distances around substations"]),
    );
    notes.push(el("h2", { textContent: "Rule-distance rings" }),
      el("p", { textContent: `${region.layers.rings.note} Measured from OSM outlines of data centers and substations, not from lot lines.` }),
      ...dcRings.map((p) => el("p", { className: "meta", textContent: `${distanceText(p.distance_ft)}, ${p.label}: ${p.basis.replaceAll(";", ", ")}` })));
  }

  if (nearData) notes.push(el("h2", { textContent: "Counts near data centers" }), ...methodNotes());
  document.getElementById("legend").replaceChildren(...key);
  document.getElementById("method").replaceChildren(...notes);
}

// Popup for a clicked power line, with a link to its OSM record so anyone can check it.
function linePopup(line) {
  const voltage = line.voltage_known ? `${line.max_kv} kV` : "No voltage tag in OSM";
  return el("div", { className: "line-popup" }, [
    el("strong", { textContent: line.name || `Power ${line.power}` }),
    el("div", { textContent: voltage }),
    el("div", { textContent: line.operator || "No operator tag in OSM" }),
    el("a", { href: `https://www.openstreetmap.org/way/${line.osm_id}`, target: "_blank", rel: "noopener", textContent: "View in OpenStreetMap" }),
  ]);
}

// Popup for a clicked substation. OSM tags are shown as mapped, so a blank says so.
function substationPopup(sub) {
  const voltage = sub.voltage_known ? `Highest voltage ${sub.max_kv} kV` : "No voltage tag in OSM";
  return el("div", { className: "line-popup" }, [
    el("strong", { textContent: sub.name || "Unnamed substation" }),
    el("div", { textContent: voltage }),
    el("div", { textContent: sub.operator || "No operator tag in OSM" }),
    el("div", { textContent: sub.substation_type ? `OSM type: ${sub.substation_type}` : "No type tag in OSM" }),
    el("a", { href: `https://www.openstreetmap.org/${sub.osm_type}/${sub.osm_id}`, target: "_blank", rel: "noopener", textContent: "View in OpenStreetMap" }),
  ]);
}

// Popup for a clicked data center building.
function buildingPopup(b, source) {
  return el("div", { className: "line-popup" }, [
    el("strong", { textContent: b.primary_use && b.primary_use !== b.use ? `${b.primary_use} (${b.use})` : b.use }),
    el("div", { textContent: `About ${b.distance_ft} ft from the nearest mapped data center` }),
    el("div", { textContent: `Inside the ${b.ring_ft} ft ring` }),
    el("a", { href: source, target: "_blank", rel: "noopener", textContent: "FEMA USA Structures" }),
  ]);
}

function dataCenterPopup(dc) {
  return el("div", { className: "line-popup" }, [
    el("strong", { textContent: dc.name || "Unnamed data center" }),
    el("div", { textContent: dc.operator || "No operator tag in OSM" }),
    dc.footprint_m2 > 0 ? el("div", { textContent: `Footprint about ${Math.round((dc.footprint_m2 * 10.7639) / 1000) * 1000} sq ft (ground area)` }) : "",
    el("a", { href: `https://www.openstreetmap.org/${dc.osm_type}/${dc.osm_id}`, target: "_blank", rel: "noopener", textContent: "View in OpenStreetMap" }),
  ]);
}

// A MapLibre "step" expression: pick a class value by the feature's highest voltage.
function byVoltage(property) {
  const steps = VOLTAGE_CLASSES.slice(1).flatMap((c) => [c.from, c[property]]);
  const noVoltage = ["==", ["get", "voltage_known"], false];
  return ["case", noVoltage, NO_VOLTAGE[property], ["step", ["to-number", ["get", "max_kv"], 0], VOLTAGE_CLASSES[0][property], ...steps]];
}

// The rules-in-force reading for a county and any towns in it, with the policy rows it rests on.
function inForceBlock(entry) {
  const category = IN_FORCE[entry.category] || IN_FORCE.unclear;
  const badge = el("span", { className: "stage", textContent: category.label });
  badge.style.setProperty("--badge", category.color);
  return el("div", { className: "in-force" }, [
    entry.town ? el("div", { className: "town", textContent: `Town of ${entry.town}` }) : "",
    badge,
    el("p", { textContent: entry.summary }),
    el("p", { className: "meta", textContent: `Based on: ${entry.basis.replaceAll(";", ", ")} · as of ${entry.as_of}` }),
    entry.notes ? el("details", {}, [el("summary", { textContent: "Notes" }), entry.notes]) : "",
  ]);
}

// --- near data centers (near.json) -------------------------------------------

let nearData = null;  // near.json, loaded in main() when built

// Counts near mapped data centers for one jurisdiction (geoid) or the whole region (null), one row per distance.
// People come from Census blocks by area share, which overcounts close in, so they show at 1 mile and up only.
function nearTable(geoid) {
  const rows = nearData.counts.filter((r) => r.layer === "data_centers" && (geoid === null || r.geoid === geoid));
  const distances = [...new Set(nearData.counts.map((r) => r.distance_ft))].sort((a, b) => a - b);
  const sum = (ft, key) => rows.filter((r) => r.distance_ft === ft).reduce((total, r) => total + r[key], 0);
  const fmt = (n) => n.toLocaleString("en-US");
  const head = el("tr", {}, ["Distance", "Homes", "Multi-family", "Public schools", "People*"].map((t) => el("th", { textContent: t })));
  const body = distances.map((ft) => el("tr", {}, [
    el("td", { textContent: distanceText(ft) }),
    el("td", { textContent: fmt(sum(ft, "residential_buildings")) }),
    el("td", { textContent: fmt(sum(ft, "multi_family_buildings")) }),
    el("td", { textContent: fmt(sum(ft, "public_schools")) }),
    el("td", { textContent: ft >= 5280 ? `~${fmt(Math.round(sum(ft, "people") / 100) * 100)}` : "—" }),
  ]));
  return el("table", { className: "near-table" }, [el("thead", {}, [head]), el("tbody", {}, body)]);
}

function methodNotes() {
  const m = nearData.methods;
  return [
    el("p", { textContent: `Homes: ${m.residential_buildings}` }),
    el("p", { textContent: `Public schools: ${m.public_schools}` }),
    el("p", { textContent: `People: ${m.people} Shown at 1 mile only.` }),
    el("p", { textContent: m.distances }),
    el("p", { className: "meta" }, ["Sources: ", ...Object.values(nearData.sources).flatMap((s, i) => [i ? " · " : "", el("a", { href: s.url, target: "_blank", rel: "noopener", textContent: s.title })])]),
  ];
}

// The public schools closest to a mapped data center in one jurisdiction, nearest first.
function nearestSchools(geoid, limit = 5) {
  const schools = nearData.schools.filter((s) => s.geoid === geoid && s.data_centers_ft !== null && s.data_centers_ft <= 5280)
    .sort((a, b) => a.data_centers_ft - b.data_centers_ft).slice(0, limit);
  if (!schools.length) return [];
  return [el("p", { className: "meta", textContent: `Closest public schools: ${schools.map((s) => `${s.name} ${Math.round(s.data_centers_ft).toLocaleString("en-US")} ft`).join(" · ")}` })];
}

// --- sidebar tabs ------------------------------------------------------------

// Each tab shows one panel (#tab-<name> in index.html). The open tab is kept in share links as tab=.
const TABS = { place: "Place", rules: "Rules", layers: "Layers", method: "Method" };

function showTab(name) {
  if (!TABS[name]) name = "place";
  for (const key of Object.keys(TABS)) {
    document.getElementById(`tab-${key}`).hidden = key !== name;
    document.getElementById(`tabbtn-${key}`).setAttribute("aria-selected", String(key === name));
  }
  setHashParam("tab", name === "place" ? "" : name);
  document.getElementById("sidebar").scrollTop = 0;
}

function renderTabs() {
  document.getElementById("tabs").replaceChildren(...Object.entries(TABS).map(([key, label]) => {
    const button = el("button", { type: "button", id: `tabbtn-${key}`, className: "tab", textContent: label });
    button.setAttribute("role", "tab");
    button.setAttribute("aria-controls", `tab-${key}`);
    button.addEventListener("click", () => showTab(key));
    return button;
  }));
  showTab(hashParams().get("tab") || "place");
}

// The floating map key opens and closes with its button; it starts closed on phones, where it would cover the map.
function setupMapKey() {
  const key = document.getElementById("map-key");
  const button = document.getElementById("key-toggle");
  const set = (open) => {
    key.classList.toggle("closed", !open);
    button.setAttribute("aria-expanded", String(open));
  };
  set(!matchMedia("(max-width: 700px)").matches);
  button.addEventListener("click", () => set(key.classList.contains("closed")));
}

// Small links at the foot of a place card into the other tabs.
function tabLinks(geoid) {
  const link = (label, tab) => {
    const button = el("button", { type: "button", className: "link-button", textContent: label });
    button.addEventListener("click", () => showTab(tab));
    return button;
  };
  return [el("p", { className: "tab-links" }, [geoid ? link("Policy history", "rules") : "", link("How these are counted", "method")])];
}

// --- story: a guided walk, one layer at a time (story.json from build_story.py) -------------
// Each step lists the layer chips to show (all others hide) and a map view. The text arrives with its
// facts already computed; this code only shows it. story= in the address reopens a step, for figures.

let storyData = null;
let storyStep = -1;  // -1 = closed

function storyVisible(names) {
  for (const [name, toggle] of Object.entries(LAYER_TOGGLES)) {
    const on = names.includes(name);
    for (const id of toggle.ids(mapRef)) if (mapRef.getLayer(id)) mapRef.setLayoutProperty(id, "visibility", on ? "visible" : "none");
  }
}

function showStoryStep(i) {
  const steps = storyData.steps;
  storyStep = Math.max(0, Math.min(steps.length - 1, i));
  const step = steps[storyStep];
  storyVisible(step.layers);
  if (step.view) mapRef.flyTo({ center: step.view.center, zoom: step.view.zoom, duration: 1600 });
  else mapRef.fitBounds(regionRef.bounds, { padding: 40, duration: 1600 });
  setHashParam("story", String(storyStep + 1));

  const back = el("button", { type: "button", className: "story-nav", textContent: "Back", disabled: storyStep === 0 });
  const next = el("button", { type: "button", className: "story-nav story-next", textContent: storyStep === steps.length - 1 ? "Explore the map" : "Next" });
  const close = el("button", { type: "button", className: "story-close", textContent: "×" });
  close.setAttribute("aria-label", "Close the tour");
  back.addEventListener("click", () => showStoryStep(storyStep - 1));
  next.addEventListener("click", () => (storyStep === steps.length - 1 ? closeStory() : showStoryStep(storyStep + 1)));
  close.addEventListener("click", closeStory);
  const dots = el("span", { className: "story-dots" }, steps.map((_, k) => el("span", { className: k === storyStep ? "on" : "" })));
  const cites = step.cites.length
    ? [el("p", { className: "meta story-cites" }, ["Sources: ", ...step.cites.flatMap((c, k) => [k ? " · " : "",
        el("a", { href: c.source_url, target: "_blank", rel: "noopener", textContent: `${c.jurisdiction}: ${c.source_title}` })])])]
    : [];
  const card = document.getElementById("story-card");
  card.hidden = false;
  card.replaceChildren(
    el("div", { className: "story-head" }, [el("span", { className: "meta", textContent: `${storyData.title} · ${storyStep + 1} of ${steps.length}` }), close]),
    el("h3", { className: "story-title", textContent: step.title }),
    el("p", { className: "story-text", textContent: step.text }),
    ...cites,
    el("div", { className: "story-foot" }, [back, dots, next]),
  );
}

function closeStory() {
  storyStep = -1;
  document.getElementById("story-card").hidden = true;
  setHashParam("story", "");
  renderLayers(regionRef, mapRef);  // back to the reader's own layer choices
}

function setupStory() {
  const button = document.getElementById("story-button");
  if (!storyData) return;
  button.hidden = false;
  button.textContent = "Take the tour";
  button.addEventListener("click", () => showStoryStep(0));
  document.addEventListener("keydown", (e) => {
    if (storyStep < 0) return;
    if (e.key === "ArrowRight") showStoryStep(storyStep + 1);
    if (e.key === "ArrowLeft") showStoryStep(storyStep - 1);
    if (e.key === "Escape") closeStory();
  });
  const fromLink = Number(hashParams().get("story"));
  if (fromLink) showStoryStep(fromLink - 1);
}

// --- save image: the current map view as a PNG, for figures ------------------------------
// Re-renders the same view at a higher pixel ratio (sharper, same framing), copies the map canvas, and adds
// a strip with the map's credits underneath, since the OSM, FEMA, and Protomaps licenses require them.
// The map key, tour card, and sidebar are page elements, so they never appear in the image.

async function composeMapImage(scale) {
  const original = mapRef.getPixelRatio();
  mapRef.setPixelRatio(original * scale);
  await new Promise((resolve) => mapRef.once("idle", resolve));
  const map = mapRef.getCanvas();
  const css = getComputedStyle(document.documentElement);
  const unit = original * scale;  // one CSS pixel in image pixels
  const credits = (document.querySelector(".maplibregl-ctrl-attrib-inner")?.textContent || "").replace(/\s+/g, " ").trim();
  const out = document.createElement("canvas");
  const ctx = out.getContext("2d");
  const fontSize = 11 * unit, pad = 8 * unit, lineH = 15 * unit;
  ctx.font = `${fontSize}px ${getComputedStyle(document.body).fontFamily}`;
  // Wrap the credits to the image width.
  const lines = [];
  let line = "";
  for (const word of credits.split(" ")) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > map.width - 2 * pad && line) { lines.push(line); line = word; } else line = test;
  }
  if (line) lines.push(line);
  out.width = map.width;
  out.height = map.height + lines.length * lineH + 2 * pad;
  ctx.drawImage(map, 0, 0);
  ctx.fillStyle = css.getPropertyValue("--panel").trim();
  ctx.fillRect(0, map.height, out.width, out.height - map.height);
  ctx.fillStyle = css.getPropertyValue("--muted").trim();
  ctx.font = `${fontSize}px ${getComputedStyle(document.body).fontFamily}`;
  ctx.textBaseline = "top";
  lines.forEach((text, k) => ctx.fillText(text, pad, map.height + pad + k * lineH));
  mapRef.setPixelRatio(original);
  return out;
}

async function saveMapImage(scale, button) {
  button.disabled = true;
  button.textContent = "Saving…";
  try {
    const image = await composeMapImage(scale);
    const c = mapRef.getCenter();
    const name = `grid-atlas-${THEME_NAME}-z${mapRef.getZoom().toFixed(1)}-${c.lat.toFixed(4)}_${c.lng.toFixed(4)}-${scale}x.png`;
    const blob = await new Promise((resolve) => image.toBlob(resolve, "image/png"));
    const url = URL.createObjectURL(blob);
    el("a", { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } finally {
    button.disabled = false;
    button.textContent = "Save image";
  }
}

// Scale choices plus the button, for the Layers tab.
function saveImageControl() {
  const select = el("select", { className: "save-scale" }, [1, 2, 3].map((s) => el("option", { value: s, textContent: `${s}× resolution`, selected: s === 2 })));
  select.setAttribute("aria-label", "Image resolution");
  const button = el("button", { type: "button", className: "chip", textContent: "Save image" });
  button.addEventListener("click", () => saveMapImage(Number(select.value), button));
  return el("div", { className: "save-image" }, [button, select,
    el("p", { className: "hint", textContent: "Saves the map as it looks now, with its credits; the map key and tour card are left out." })]);
}

// --- place card: the numbers for whatever was clicked (region, county, or data center) ---------

// Rule distances around data centers from rings.geojson: [{ft, kind, label}], nearest first.
function ruleDistances() {
  return ringsData.features.map((f) => f.properties).filter((p) => p.layer === "data_centers")
    .map((p) => ({ ft: p.distance_ft, kind: p.kind, label: p.label })).sort((a, b) => a.ft - b.ft);
}

// Distance ladder: one bar per setback distance (siting distances are too far to compare), colored like its ring.
function ladder(counts) {
  const rows = ruleDistances().filter((d) => d.kind !== "siting");
  const max = Math.max(1, ...rows.map((d) => counts[d.ft] || 0));
  const rowH = 26, labelW = 48, barMax = 150;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `0 0 300 ${rows.length * rowH}`);
  svg.setAttribute("class", "ladder");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `Homes by distance: ${rows.map((d) => `${counts[d.ft] || 0} within ${d.ft} ft`).join(", ")}`);
  const add = (tag, attrs, text) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text !== undefined) node.textContent = text;
    svg.append(node);
  };
  rows.forEach((d, i) => {
    const n = counts[d.ft] || 0, y = i * rowH, w = n ? Math.max(3, (n / max) * barMax) : 0;
    add("text", { x: 0, y: y + 15, class: "ladder-label" }, distanceText(d.ft));
    add("rect", { x: labelW, y: y + 5, width: w, height: 13, rx: 2, fill: RING_KINDS[d.kind].color });
    add("text", { x: labelW + w + 6, y: y + 15, class: "ladder-value" }, n.toLocaleString("en-US"));
  });
  // A one-line key for the bar colors, listing only the kinds shown.
  const kinds = [...new Set(rows.map((d) => d.kind))];
  const key = el("p", { className: "ladder-key" }, kinds.map((k) => {
    const swatch = el("span", { className: "ladder-swatch" });
    swatch.style.background = RING_KINDS[k].color;
    return el("span", {}, [swatch, RING_KINDS[k].label]);
  }));
  return el("div", {}, [svg, key]);
}

function stat(value, label, wide = false) {
  return el("div", { className: `stat${wide ? " stat-wide" : ""}` }, [el("b", { textContent: value }), el("span", { textContent: label })]);
}

// The card's shared frame. `badge` is an optional [text, color] pair.
function placeCard({ title, subtitle, badge, stats, ladderCounts, school, note, more }) {
  const head = [el("span", { className: "place-title", textContent: title })];
  if (badge) {
    const b = el("span", { className: "place-badge", textContent: badge[0] });
    b.style.setProperty("--badge", badge[1]);
    head.push(b);
  }
  document.getElementById("place").replaceChildren(el("div", { className: "place-card" }, [
    el("div", { className: "place-head" }, head),
    subtitle ? el("p", { className: "meta", textContent: subtitle }) : "",
    el("div", { className: "stats" }, stats),
    el("p", { className: "meta", textContent: "Homes (residential buildings) by distance to a mapped data center" }),
    ladder(ladderCounts),
    school ? el("p", { className: "place-school" }, [el("span", { className: "meta", textContent: "Closest public school " }), school]) : "",
    note ? el("p", { className: "hint", textContent: note }) : "",
    ...(more || []),
  ]));
}

const fmt = (n) => Math.round(n).toLocaleString("en-US");

// Region or county card from near.json. geoid null = whole region.
function areaCard(geoid, title, inForceEntry) {
  const dists = ruleDistances();
  const adopted = Math.max(...dists.filter((d) => d.kind === "adopted").map((d) => d.ft));
  const far = Math.max(...dists.map((d) => d.ft));
  const rows = nearData.counts.filter((r) => r.layer === "data_centers" && (geoid === null || r.geoid === geoid));
  const sum = (ft, key) => rows.filter((r) => r.distance_ft === ft).reduce((total, r) => total + r[key], 0);
  const homes = Object.fromEntries(dists.map((d) => [d.ft, sum(d.ft, "residential_buildings")]));
  const schools = nearData.schools.filter((s) => (geoid === null || s.geoid === geoid) && s.data_centers_ft !== null)
    .sort((a, b) => a.data_centers_ft - b.data_centers_ft);
  const category = inForceEntry ? IN_FORCE[inForceEntry.category] || IN_FORCE.unclear : null;
  placeCard({
    title,
    badge: category ? [category.label, category.color] : null,
    subtitle: geoid === null ? "Click a county or a data center to see its numbers." : "",
    stats: [
      stat(fmt(homes[adopted]), `homes within ${distanceText(adopted)}`),
      stat(fmt(sum(far, "public_schools")), `public schools within ${distanceText(far)}`),
      stat(`~${fmt(Math.round(sum(far, "people") / 100) * 100)}`, `people within ${distanceText(far)} (Census 2020)`, true),
    ],
    ladderCounts: homes,
    school: schools.length ? `${schools[0].name} · ${fmt(schools[0].data_centers_ft)} ft` : null,
    note: rows.length ? "" : "No mapped data centers within a mile.",
    more: [...sliderBlock(geoid), el("details", { className: "near-notes" }, [el("summary", { textContent: "All numbers" }), nearTable(geoid), ...(geoid ? nearestSchools(geoid) : [])]), ...tabLinks(geoid)],
  });
}

function dataCenterCard(dc) {
  const dists = ruleDistances();
  const homes = Object.fromEntries(dists.map((d) => [d.ft, dc[`homes_${d.ft}`] || 0]));
  const adopted = Math.max(...dists.filter((d) => d.kind === "adopted").map((d) => d.ft));
  const far = Math.max(...dists.map((d) => d.ft));
  placeCard({
    title: dc.name || "Unnamed data center",
    subtitle: dc.operator || "No operator tag in OSM",
    stats: [
      stat(fmt(homes[adopted]), `homes within ${distanceText(adopted)} of this building`),
      stat(fmt(homes[far]), `homes within ${distanceText(far)}`),
    ],
    ladderCounts: homes,
    school: dc.nearest_school ? `${dc.nearest_school} · ${fmt(dc.nearest_school_ft)} ft` : null,
    note: "Counts homes near this one building. A campus is often several buildings, and a home near two of them counts for each.",
    more: [el("a", { href: `https://www.openstreetmap.org/${dc.osm_type}/${dc.osm_id}`, target: "_blank", rel: "noopener", textContent: "View in OpenStreetMap" }), ...tabLinks(null)],
  });
}

// --- setback slider: "what if the setback were X ft?" ------------------------
// Counts come from the nearby buildings (each knows its distance to the nearest mapped data center) and the
// NCES school points, so they match the tables at 200, 500, and 750 ft. Loaded on first use.

let sliderFt = 0;               // 0 = slider not in use
let sliderBuildings = null;     // buildings.geojson properties, loaded on first use
let sliderRingsLoaded = false;  // rings_steps.geojson added to the map on first use

async function loadSliderData() {
  if (!sliderBuildings) {
    sliderBuildings = (await loadJSON(dataUrl(regionRef.layers.buildings.file))).features.map((f) => f.properties);
  }
  const rings = regionRef.layers.rings;
  if (!sliderRingsLoaded && rings?.steps_file && mapRef) {
    mapRef.addSource("rings-steps", { type: "geojson", data: dataUrl(rings.steps_file) });
    // Above the buildings, under the data center outlines.
    mapRef.addLayer({ id: "slider-ring", type: "line", source: "rings-steps", filter: ["==", ["get", "distance_ft"], -1],
      paint: { "line-color": THEME.accent, "line-width": 2.6 } }, "data-centers-fill");
    sliderRingsLoaded = true;
  }
}

// Highlight buildings inside the slider distance and fade the rest; 0 puts the map back as it was.
function applySlider(ft) {
  sliderFt = ft;
  if (!mapRef?.getLayer("buildings-fill")) return;
  const inside = ["<=", ["get", "distance_ft"], ft];
  mapRef.setPaintProperty("buildings-fill", "fill-opacity", ft ? ["case", inside, 0.95, 0.12] : BUILDING_OPACITY);
  mapRef.setPaintProperty("buildings-line", "line-opacity", ft ? ["case", inside, 1, 0.12] : BUILDING_OPACITY);
  mapRef.setPaintProperty("buildings-line", "line-color", ft ? ["case", inside, THEME.close, ["match", ["get", "use"], ...Object.entries(USE_COLORS).flat(), USE_COLORS.Unclassified]]
    : ["case", ["==", ["get", "ring_ft"], 200], THEME.close, ["match", ["get", "use"], ...Object.entries(USE_COLORS).flat(), USE_COLORS.Unclassified]]);
  if (mapRef.getLayer("slider-ring")) mapRef.setFilter("slider-ring", ["==", ["get", "distance_ft"], ft || -1]);
}

// Counts within `ft` for one county (geoid) or the region (null; region counties only, like the tables).
function sliderCounts(ft, geoid) {
  const inArea = (g) => (geoid === null ? nearData.counts.some((r) => r.geoid === g) : g === geoid);
  const homes = sliderBuildings.filter((b) => b.use === "Residential" && b.distance_ft <= ft && inArea(b.geoid));
  const multi = homes.filter((b) => b.primary_use === "Multi - Family Dwelling").length;
  const schools = nearData.schools.filter((s) => s.data_centers_ft !== null && s.data_centers_ft <= ft && inArea(s.geoid));
  return { homes: homes.length, multi, schools: schools.length };
}

// The slider block in a region or county card.
function sliderBlock(geoid) {
  const rings = regionRef.layers.rings, buildings = regionRef.layers.buildings;
  if (!rings?.steps_file || buildings?.status !== "built") return [];
  const max = buildings.within_ft, step = rings.step_ft;
  const input = el("input", { type: "range", min: 0, max, step, value: sliderFt, className: "setback-range" });
  input.setAttribute("aria-label", "Setback distance in feet");
  const readout = el("p", { className: "setback-readout" });
  const marks = el("div", { className: "setback-marks" }, ruleDistances().filter((d) => d.ft <= max).map((d) => {
    const mark = el("span", { textContent: `${d.ft}` });
    mark.style.left = `${(d.ft / max) * 100}%`;
    mark.style.color = RING_KINDS[d.kind].color;
    mark.title = d.label;
    return mark;
  }));
  const show = () => {
    const ft = Number(input.value);
    if (!ft) {
      readout.replaceChildren("Drag to try any setback distance.");
    } else if (!sliderBuildings) {
      readout.replaceChildren("Loading…");
    } else {
      const c = sliderCounts(ft, geoid);
      readout.replaceChildren(
        el("span", { className: "setback-ft", textContent: `${ft} ft` }), " from a mapped data center: ",
        el("b", { textContent: fmt(c.homes) }), ` homes (${fmt(c.multi)} multi-family), `,
        el("b", { textContent: fmt(c.schools) }), ` public school${c.schools === 1 ? "" : "s"}.`);
    }
    applySlider(ft);
  };
  input.addEventListener("input", async () => {
    show();
    await loadSliderData();
    show();
  });
  show();
  return [el("div", { className: "setback" }, [
    el("p", { className: "meta", textContent: "Try a setback distance" }), input, marks, readout,
  ])];
}

// --- policy timeline: when each jurisdiction acted -------------------------------
// One row per jurisdiction (towns separately), ordered by its first adopted rule; one mark per policy row.
// Mark color = direction (tightens, loosens, other); shape = stage: filled adopted, hollow proposed,
// tick took effect, cross failed or reversed.
// Rows before TIMELINE_START sit at the left edge with their year written beside them.

const TIMELINE_START = "2022-01-01";
const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs = {}, text) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
}

function timelineRows(policy) {
  const groups = new Map();
  for (const row of policy) {
    const who = row.town ? `${row.town} (town)` : row.geoid.length === 2 ? `${row.jurisdiction} (state)` : row.jurisdiction;
    if (!groups.has(who)) groups.set(who, []);
    groups.get(who).push(row);
  }
  const firstAdopted = (rows) => rows.filter((r) => r.stage === "adopted").map((r) => r.date).sort()[0] || "9999";
  return [...groups.entries()].sort((a, b) => firstAdopted(a[1]).localeCompare(firstAdopted(b[1])));
}

function timelineSvg(policy, asOf, onPick) {
  const rows = timelineRows(policy);
  const css = getComputedStyle(document.documentElement);
  const ink = css.getPropertyValue("--text").trim(), muted = css.getPropertyValue("--muted").trim(), line = css.getPropertyValue("--border").trim();
  // A narrow "earlier" band left of the first year holds actions before TIMELINE_START, side by side.
  const labelW = 118, earlyW = 30, plotW = 196, rowH = 18, top = 6, keyH = 18;
  const plot0 = labelW + earlyW, width = plot0 + plotW + 8;
  const t0 = Date.parse(TIMELINE_START), t1 = Date.parse(asOf.slice(0, 10));
  const x = (date) => plot0 + Math.max(0, Math.min(1, (Date.parse(date) - t0) / (t1 - t0))) * plotW;
  const axisY = top + rows.length * rowH;
  const height = axisY + 16 + keyH;
  const svg = svgEl("svg", { viewBox: `0 0 ${width} ${height}`, class: "timeline", role: "img",
    "aria-label": "Timeline of data center policy actions by jurisdiction, colored by whether each tightens or loosens the rules" });
  svg.append(svgEl("rect", { x: 0, y: 0, width, height, fill: "none" }));

  // Year grid and labels; a year label that would run into "today" is left out.
  svg.append(svgEl("text", { x: labelW + 2, y: axisY + 11, fill: muted, "font-size": 8 }, "earlier"));
  for (let year = Number(TIMELINE_START.slice(0, 4)); year <= Number(asOf.slice(0, 4)); year++) {
    const gx = x(`${year}-01-01`);
    svg.append(svgEl("line", { x1: gx, x2: gx, y1: top - 2, y2: axisY, stroke: line, "stroke-width": 1 }));
    if (gx + 24 < plot0 + plotW - 26) svg.append(svgEl("text", { x: gx + 2, y: axisY + 11, fill: muted, "font-size": 9 }, String(year)));
  }
  svg.append(svgEl("text", { x: plot0 + plotW, y: axisY + 11, fill: muted, "font-size": 9, "text-anchor": "end" }, "today"));

  const mark = (row, cx, cy) => {
    const color = (DIRECTIONS[row.direction] || DIRECTIONS.unclear).color;
    const g = svgEl("g", { class: "timeline-mark", tabindex: 0, role: "button" });
    g.append(svgEl("title", {}, `${row.date} · ${row.stage} · ${(DIRECTIONS[row.direction] || DIRECTIONS.unclear).label.toLowerCase()} · ${row.summary}`));
    if (row.stage === "adopted") g.append(svgEl("circle", { cx, cy, r: 4, fill: color, stroke: THEME.stroke, "stroke-width": 1 }));
    else if (row.stage === "proposed") g.append(svgEl("circle", { cx, cy, r: 3.5, fill: "none", stroke: color, "stroke-width": 1.5 }));
    else if (row.stage === "effective") g.append(svgEl("line", { x1: cx, x2: cx, y1: cy - 6, y2: cy + 6, stroke: color, "stroke-width": 1.5 }));
    else g.append(svgEl("path", { d: `M${cx - 3},${cy - 3}L${cx + 3},${cy + 3}M${cx + 3},${cy - 3}L${cx - 3},${cy + 3}`, stroke: color, "stroke-width": 1.5 }));
    g.append(svgEl("circle", { cx, cy, r: 7, fill: "transparent" }));  // a larger target for clicks
    g.addEventListener("click", () => onPick(row));
    g.addEventListener("keydown", (e) => { if (e.key === "Enter") onPick(row); });
    return g;
  };

  rows.forEach(([who, items], i) => {
    const cy = top + i * rowH + rowH / 2;
    svg.append(svgEl("text", { x: 0, y: cy + 3, fill: ink, "font-size": 10 }, who));
    svg.append(svgEl("line", { x1: labelW, x2: plot0 + plotW, y1: cy, y2: cy, stroke: line, "stroke-width": 0.5 }));
    const sorted = [...items].sort((a, b) => a.date.localeCompare(b.date));
    const early = sorted.filter((r) => r.date < TIMELINE_START);
    early.forEach((row, k) => svg.append(mark(row, labelW + 6 + k * ((earlyW - 10) / Math.max(1, early.length - 1)), cy)));
    sorted.filter((r) => r.date >= TIMELINE_START).forEach((row) => svg.append(mark(row, x(row.date), cy)));
  });

  // Key, inside the image so a downloaded figure explains itself.
  let kx = 0;
  const ky = height - 5;
  for (const d of [DIRECTIONS.tightens, DIRECTIONS.loosens, { label: "Neutral or unclear", color: DIRECTIONS.neutral.color }]) {
    svg.append(svgEl("circle", { cx: kx + 4, cy: ky - 3, r: 3.5, fill: d.color }));
    const label = svgEl("text", { x: kx + 11, y: ky, fill: ink, "font-size": 8 }, d.label);
    svg.append(label);
    kx += 11 + d.label.length * 4.4 + 10;
  }
  svg.append(svgEl("text", { x: width - 2, y: ky, fill: muted, "font-size": 8, "text-anchor": "end" },
    "● adopted  ○ proposed  | in effect  ✕ failed"));
  return svg;
}

// Open the clicked row: its jurisdiction's history (or the statewide list), scrolled to and highlighted.
function pickPolicy(row, policy, inForce) {
  if (row.geoid.length === 5) renderDetails({ geoid: row.geoid, name: row.jurisdiction }, policy, inForce);
  showTab("rules");
  const node = document.querySelector(`.policy-row[data-key="${CSS.escape(policyKey(row))}"]`);
  if (!node) return;
  document.querySelectorAll(".policy-row.picked").forEach((n) => n.classList.remove("picked"));
  node.classList.add("picked");
  node.scrollIntoView({ block: "center" });
}

// The SVG as a file, for article figures. Colors are set on each mark, so it renders on its own.
function downloadSvg(svg, name) {
  const copy = svg.cloneNode(true);
  copy.setAttribute("xmlns", SVG_NS);
  copy.setAttribute("font-family", getComputedStyle(document.body).fontFamily);
  copy.querySelector("rect").setAttribute("fill", getComputedStyle(document.documentElement).getPropertyValue("--panel").trim());
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: "image/svg+xml" }));
  el("a", { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderTimeline(policy, inForce, asOf) {
  const svg = timelineSvg(policy, asOf, (row) => pickPolicy(row, policy, inForce));
  const key = el("p", { className: "timeline-key meta",
    textContent: "Direction is our hand coding, with a reason on each record. Click a mark for its record." });
  const download = el("button", { type: "button", className: "link-button", textContent: "Download SVG" });
  download.addEventListener("click", () => downloadSvg(svg, `grid-atlas-timeline-${THEME_NAME}.svg`));
  document.getElementById("timeline").replaceChildren(el("h2", { textContent: "When each jurisdiction acted" }), svg, key, download);
}

function renderDetails(county, policy, inForce) {
  const rows = policy.filter((r) => r.geoid === county.geoid).sort((a, b) => b.date.localeCompare(a.date));
  const readings = inForce.filter((r) => r.geoid === county.geoid).sort((a, b) => a.town.localeCompare(b.town));
  const body = rows.length
    ? rows.map(policyRow)
    : [el("p", { className: "hint", textContent: "Not yet researched. No rows does not mean no policy." })];
  document.getElementById("details").replaceChildren(
    el("h3", { textContent: county.name }),
    ...readings.map(inForceBlock),
    el("p", { className: "meta", textContent: `${rows.length} policy rows, newest first` }),
    ...body,
  );
}

function renderStatewide(policy) {
  const rows = policy.filter((r) => r.geoid.length === 2);
  document.getElementById("statewide").replaceChildren(el("h2", { textContent: "Statewide" }), ...rows.map(policyRow));
}

// Which map layers each layer chip controls, and the color dot it shows. The basemap's layers are found by source.
const LAYER_TOGGLES = {
  basemap: { label: "Background map", color: "#4a5263", ids: (map) => map.getStyle().layers.filter((l) => l.source === "protomaps").map((l) => l.id) },
  counties: { label: "Boundaries", color: THEME.county, ids: () => ["counties-glow", "counties-line"] },
  policy: { label: "Policy shading", color: THEME.inForce.approval_only, ids: () => ["counties-fill"] },
  transmission: { label: "Transmission lines", color: THEME.voltage[1], ids: () => ["transmission-glow", "transmission-line", "transmission-hit"] },
  substations: { label: "Substations", color: THEME.substation, ids: () => ["substations-fill", "substations-line", "substations-circle"] },
  data_centers: { label: "Data centers", color: DATA_CENTER_COLOR, ids: () => ["data-centers-heat", "data-centers-fill", "data-centers-line"] },
  rings: { label: "Rule-distance rings", color: RING_KINDS.adopted.color, ids: () => ["rings-sub-line", ...Object.keys(RING_KINDS).map((k) => `rings-dc-${k}`), "rings-dc-label"] },
  buildings: { label: "Buildings near data centers", color: USE_COLORS.Residential, ids: () => ["buildings-fill", "buildings-line"] },
};
// Data files with nothing to draw (they feed the sidebar), so they get no chip.
const DATA_ONLY = new Set(["near", "story"]);
// The glow is a style, not a layer. Off: no blurred halo under boundaries and power lines, and zoomed-out
// data centers show as outlines only, without the heat-map haze. Each entry is the paint to use with glow off.
const GLOW_OFF = {
  "counties-glow": { "line-opacity": 0 },
  "transmission-glow": { "line-opacity": 0 },
  "data-centers-heat": { "heatmap-opacity": 0 },
};

// A pill button that switches on and off. Its pressed state is what screen readers announce.
function chip(label, color, on, onChange, disabled = false) {
  const dot = el("span", { className: "chip-dot" });
  dot.style.background = color;
  const button = el("button", { type: "button", className: "chip", disabled }, [dot, label]);
  const set = (value) => { button.setAttribute("aria-pressed", String(value)); };
  set(on);
  button.addEventListener("click", () => {
    const value = button.getAttribute("aria-pressed") !== "true";
    set(value);
    onChange(value);
  });
  return button;
}

// One button per theme. Choosing one stores theme= in the address and reloads, so every color starts fresh.
function themeSwitch() {
  return el("div", { className: "chips" }, Object.entries(THEMES).map(([key, theme]) => {
    const button = chip(theme.label, theme.accent, key === THEME_NAME, () => {
      setHashParam("theme", key === DEFAULT_THEME ? "" : key);
      location.reload();
    });
    return button;
  }));
}

// One chip per layer, plus a Glow chip. Unbuilt layers stay listed, greyed, so readers can see what's coming.
function renderLayers(region, map) {
  const off = new Set((hashParams().get("off") || "").split(",").filter(Boolean));
  const remember = (name, on) => {
    if (on) off.delete(name);
    else off.add(name);
    setHashParam("off", [...off].join(","));
  };
  const chips = Object.entries(region.layers).filter(([name]) => !DATA_ONLY.has(name)).map(([name, layer]) => {
    const toggle = LAYER_TOGGLES[name] || { label: name, color: "#7d8696", ids: () => [] };
    const ids = toggle.ids(map).filter((id) => map.getLayer(id));
    const apply = (on) => { for (const id of ids) map.setLayoutProperty(id, "visibility", on ? "visible" : "none"); };
    const on = ids.length > 0 && !off.has(name);
    apply(on);  // honors off= from a share link
    const label = layer.status === "built" ? toggle.label : `${toggle.label} (${layer.status})`;
    return chip(label, toggle.color, on, (value) => { apply(value); remember(name, value); }, ids.length === 0);
  });

  const glowOn = !off.has("glow");
  // Remember each layer's own paint so glow-on can put it back exactly.
  const glowOnPaint = Object.fromEntries(Object.entries(GLOW_OFF).filter(([id]) => map.getLayer(id)).map(([id, props]) => [
    id, Object.fromEntries(Object.keys(props).map((prop) => [prop, map.getPaintProperty(id, prop)])),
  ]));
  const applyGlow = (on) => {
    for (const [id, props] of Object.entries(glowOnPaint)) {
      for (const [prop, value] of Object.entries(on ? props : GLOW_OFF[id])) map.setPaintProperty(id, prop, value);
    }
  };
  applyGlow(glowOn);
  const glow = chip("Glow", THEME.glow, glowOn, (value) => { applyGlow(value); remember("glow", value); });

  // Building use chips: each filters the buildings layer to the uses that are switched on.
  const useChips = [];
  if (map.getLayer("buildings-fill")) {
    const shown = new Set(Object.keys(USE_COLORS).filter((use) => !off.has(useKey(use))));
    const applyUses = () => {
      // Buildings touching a data center are likely the data center itself: counted, never drawn.
      const filter = ["all", ["in", ["get", "use"], ["literal", [...shown]]], ["!", ["get", "touches_dc"]]];
      for (const id of ["buildings-fill", "buildings-line"]) map.setFilter(id, filter);
    };
    applyUses();
    for (const [use, color] of Object.entries(USE_COLORS)) {
      useChips.push(chip(use, color, shown.has(use), (value) => {
        if (value) shown.add(use);
        else shown.delete(use);
        applyUses();
        remember(useKey(use), value);
      }));
    }
  }

  document.getElementById("layers").replaceChildren(
    el("h2", { textContent: "Layers" }),
    el("div", { className: "chips" }, chips),
    ...(useChips.length ? [el("h2", { textContent: `Building use (within ${region.layers.buildings.within_ft} ft)` }), el("div", { className: "chips" }, useChips)] : []),
    el("h2", { textContent: "Display" }),
    el("div", { className: "chips" }, [glow]),
    el("h2", { textContent: "Theme" }),
    themeSwitch(),
    el("h2", { textContent: "Export" }),
    saveImageControl(),
  );
}

// --- map -------------------------------------------------------------------

// The theme's Protomaps style with its color overrides (see THEMES).
function themeFlavor() {
  return { ...basemaps.namedFlavor(THEME.flavor), ...THEME.basemap };
}

// The basemap's label layers, on their own, so we can draw our data underneath them.
function basemapLabels() {
  return basemaps.layers("protomaps", themeFlavor(), { lang: "en", labelsOnly: true });
}

// The map's starting style: the theme's Protomaps basemap, or a plain background if it is not built.
function baseStyle(region) {
  const basemap = region.layers.basemap;
  if (basemap.status !== "built") {
    return { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": THEME.basemap.earth || "#0b0e14" } }] };
  }
  // PMTiles reads tiles out of one file using range requests. This teaches MapLibre the pmtiles:// address.
  maplibregl.addProtocol("pmtiles", new pmtiles.Protocol().tile);
  // Paint the background the same color as land, so the edge of our basemap extract doesn't show as a strip.
  const flavor = themeFlavor();
  const layers = basemaps.layers("protomaps", flavor, { lang: "en" });
  for (const layer of layers.filter((l) => l.type === "background")) {
    layer.paint = { ...layer.paint, "background-color": flavor.earth };
  }
  const root = new URL(".", location.href).href;  // MapLibre needs full URLs here
  return {
    version: 8,
    glyphs: `${root}vendor/protomaps/fonts/{fontstack}/{range}.pbf`,
    sprite: `${root}vendor/protomaps/sprites/v4/${THEME.sprite}`,
    sources: {
      protomaps: {
        type: "vector",
        url: `pmtiles://${root}${DATA}/${basemap.file}`,
        attribution: `Basemap: <a href="https://github.com/protomaps/basemaps">Protomaps</a> &copy; <a href="${basemap.license_url}">OpenStreetMap</a>`,
      },
    },
    layers,
  };
}

async function main() {
  // region.json is always re-checked with the server; its build time then versions every other data file.
  const region = await loadJSON(`${DATA}/region.json`, { cache: "no-cache" });
  dataVersion = encodeURIComponent(region.generated_at);
  regionRef = region;
  const [policy, inForce] = await Promise.all([loadJSON(dataUrl("policy.json")), loadJSON(dataUrl("in_force.json"))]);

  if (region.layers.rings?.status === "built") ringsData = await loadJSON(dataUrl(region.layers.rings.file));
  if (region.layers.near?.status === "built") nearData = await loadJSON(dataUrl(region.layers.near.file));
  if (region.layers.story?.status === "built") storyData = await loadJSON(dataUrl(region.layers.story.file));

  renderTabs();
  setupMapKey();
  document.getElementById("region-name").textContent = region.name;
  const copyButton = document.getElementById("copy-link");
  copyButton.addEventListener("click", async () => {
    await navigator.clipboard.writeText(location.href);
    copyButton.textContent = "Link copied";
    setTimeout(() => { copyButton.textContent = "Copy link to this view"; }, 2000);
  });
  renderLegend(region);
  if (nearData && ringsData) areaCard(null, "Whole region", null);
  renderStatewide(policy);
  renderTimeline(policy, inForce, region.generated_at);

  const credits = [`Boundaries: <a href="${region.layers.counties.source_url}">U.S. Census Bureau</a>`];
  const lines = region.layers.transmission;
  if (lines.status === "built") credits.push(`Power lines, substations, data centers: &copy; <a href="${lines.license_url}">OpenStreetMap contributors</a>`);
  if (region.layers.buildings?.status === "built") credits.push(`Buildings: <a href="https://gis-fema.hub.arcgis.com/pages/usa-structures-data">FEMA / ORNL USA Structures</a> (CC BY 4.0)`);

  const map = new maplibregl.Map({
    container: "map",
    style: baseStyle(region),
    bounds: region.bounds,
    fitBoundsOptions: { padding: 40 },
    hash: "map",  // keeps map=zoom/lat/lng in the address; a share link's position wins over bounds
    // Full credits on wide screens; on phones a tap-to-open (i) button, so the credits do not cover the map.
    attributionControl: { compact: matchMedia("(max-width: 700px)").matches, customAttribution: credits },
    // Keep the last drawn frame, so "Save image" can copy the map (browsers otherwise clear it after drawing).
    canvasContextAttributes: { preserveDrawingBuffer: true },
  });
  mapRef = map;

  map.on("load", () => {
    // MapLibre opens compact credits once at load; fold them on phones so the map is visible (the (i) reopens them).
    document.querySelector(".maplibregl-compact-show")?.classList.remove("maplibregl-compact-show");
    // Our layers go under the basemap's labels, so place names stay readable on top.
    const firstLabel = region.layers.basemap.status === "built" ? basemapLabels()[0].id : undefined;
    const addLayer = (layer) => map.addLayer(layer, firstLabel);

    map.addSource("counties", { type: "geojson", data: dataUrl("counties.geojson"), promoteId: "geoid" });

    addLayer({ id: "counties-fill", type: "fill", source: "counties", paint: { "fill-color": fillColor(), "fill-opacity": fillOpacity() } });
    // Two outline layers: a wide blurred one for glow, a thin sharp one on top.
    addLayer({ id: "counties-glow", type: "line", source: "counties", paint: { "line-color": THEME.glow, "line-width": 6, "line-blur": 6, "line-opacity": 0.25 } });
    addLayer({ id: "counties-line", type: "line", source: "counties", paint: { "line-color": THEME.county, "line-width": 0.8 } });

    let hovered = null;
    map.on("mousemove", "counties-fill", (e) => {
      if (hovered !== null) map.setFeatureState({ source: "counties", id: hovered }, { hover: false });
      hovered = e.features[0].id;
      map.setFeatureState({ source: "counties", id: hovered }, { hover: true });
      map.getCanvas().style.cursor = "pointer";
    });
    map.on("mouseleave", "counties-fill", () => {
      if (hovered !== null) map.setFeatureState({ source: "counties", id: hovered }, { hover: false });
      hovered = null;
      map.getCanvas().style.cursor = "";
    });
    map.on("click", "counties-fill", (e) => {
      const county = e.features[0].properties;
      renderDetails(county, policy, inForce);
      // A click on a data center also lands on its county; the data center's own card wins.
      const onDataCenter = map.getLayer("data-centers-fill") && map.queryRenderedFeatures(e.point, { layers: ["data-centers-fill"] }).length;
      if (nearData && ringsData && !onDataCenter) {
        areaCard(county.geoid, county.name, inForce.find((r) => r.geoid === county.geoid && r.town === ""));
        showTab("place");
      }
    });

    // Rings sit under the data center buildings and grid layers, dashed so they read as reference lines.
    if (ringsData) {
      map.addSource("rings", { type: "geojson", data: ringsData });
      addLayer({
        id: "rings-sub-line", type: "line", source: "rings", filter: ["==", ["get", "layer"], "substations"],
        paint: { "line-color": SUBSTATION_RING_COLOR, "line-width": 1, "line-dasharray": [1, 3], "line-opacity": 0.45 },
      });
      // One layer per kind, since a dash pattern can't vary by feature within one layer.
      for (const [kind, k] of Object.entries(RING_KINDS)) {
        addLayer({
          id: `rings-dc-${kind}`, type: "line", source: "rings",
          filter: ["all", ["==", ["get", "layer"], "data_centers"], ["==", ["get", "kind"], kind]],
          paint: { "line-color": k.color, "line-width": k.width, "line-dasharray": k.dash, "line-opacity": RING_OPACITY },
        });
      }
      if (region.layers.basemap.status === "built") {  // labels need the basemap's fonts
        addLayer({
          id: "rings-dc-label", type: "symbol", source: "rings", minzoom: RING_LABEL_ZOOM,
          filter: ["==", ["get", "layer"], "data_centers"],
          layout: {
            "symbol-placement": "line", "symbol-spacing": 400, "text-font": ["Noto Sans Regular"], "text-size": 11,
            "text-field": ["concat", ["case", [">=", ["get", "distance_ft"], 5280], "1 mile", ["concat", ["to-string", ["get", "distance_ft"]], " ft"]], " · ", ["get", "label"]],
          },
          paint: {
            "text-color": ["match", ["get", "kind"], ...Object.entries(RING_KINDS).flatMap(([kind, k]) => [kind, k.color]), DATA_CENTER_COLOR],
            "text-halo-color": THEME.halo, "text-halo-width": 1.5,
          },
        });
      }
    }

    // Buildings near data centers: over the rings, under the data center outlines.
    const bldgs = region.layers.buildings;
    if (bldgs?.status === "built") {
      map.addSource("buildings", { type: "geojson", data: dataUrl(bldgs.file) });
      const useColor = ["match", ["get", "use"], ...Object.entries(USE_COLORS).flat(), USE_COLORS.Unclassified];
      addLayer({ id: "buildings-fill", type: "fill", source: "buildings", paint: { "fill-color": useColor, "fill-opacity": BUILDING_OPACITY } });
      addLayer({
        id: "buildings-line", type: "line", source: "buildings",
        paint: {
          "line-color": ["case", ["==", ["get", "ring_ft"], 200], THEME.close, useColor],
          "line-width": ["case", ["==", ["get", "ring_ft"], 200], 1.4, 0.6],
          "line-opacity": BUILDING_OPACITY,
        },
      });
      map.on("click", "buildings-fill", (e) => {
        new maplibregl.Popup().setLngLat(e.lngLat).setDOMContent(buildingPopup(e.features[0].properties, "https://gis-fema.hub.arcgis.com/pages/usa-structures-data")).addTo(map);
      });
      map.on("mouseenter", "buildings-fill", () => { map.getCanvas().style.cursor = "pointer"; });
      map.on("mouseleave", "buildings-fill", () => { map.getCanvas().style.cursor = ""; });
    }

    const dcs = region.layers.data_centers;
    if (dcs.status === "built") {
      map.addSource("data-centers",{ type: "geojson", data: dataUrl(dcs.file) });
      map.addSource("data-centers-points", { type: "geojson", data: dataUrl(dcs.points_file) });
      addLayer({ id: "data-centers-fill", type: "fill", source: "data-centers", paint: { "fill-color": DATA_CENTER_COLOR, "fill-opacity": 0.55 } });
      addLayer({ id: "data-centers-line", type: "line", source: "data-centers", paint: { "line-color": DATA_CENTER_COLOR, "line-width": ["interpolate", ["linear"], ["zoom"], 7, 1.2, 12, 1] } });
      map.on("click", "data-centers-fill", (e) => {
        new maplibregl.Popup().setLngLat(e.lngLat).setDOMContent(dataCenterPopup(e.features[0].properties)).addTo(map);
        if (ringsData) {
          dataCenterCard(e.features[0].properties);
          showTab("place");
        }
      });
      map.on("mouseenter", "data-centers-fill", () => { map.getCanvas().style.cursor = "pointer"; });
      map.on("mouseleave", "data-centers-fill", () => { map.getCanvas().style.cursor = ""; });
    }

    if (lines.status === "built") {
      map.addSource("transmission", { type: "geojson", data: dataUrl(lines.file) });
      // Same two-layer idea as the county outlines: blurred glow underneath, sharp line on top.
      addLayer({ id: "transmission-glow", type: "line", source: "transmission", paint: { "line-color": byVoltage("color"), "line-width": 7, "line-blur": 6, "line-opacity": 0.35 } });
      addLayer({ id: "transmission-line", type: "line", source: "transmission", paint: { "line-color": byVoltage("color"), "line-width": byVoltage("width") } });
      // Thin lines are hard to click, so an invisible wide layer catches the mouse.
      addLayer({ id: "transmission-hit", type: "line", source: "transmission", paint: { "line-width": 12, "line-opacity": 0 } });
      map.on("click", "transmission-hit", (e) => {
        // A substation sits on top of its lines, so let its own popup win.
        if (map.getLayer("substations-fill") && map.queryRenderedFeatures(e.point, { layers: ["substations-fill", "substations-circle"] }).length) return;
        new maplibregl.Popup().setLngLat(e.lngLat).setDOMContent(linePopup(e.features[0].properties)).addTo(map);
      });
      map.on("mouseenter", "transmission-hit", () => { map.getCanvas().style.cursor = "pointer"; });
      map.on("mouseleave", "transmission-hit", () => { map.getCanvas().style.cursor = ""; });
    }

    const subs = region.layers.substations;
    if (subs.status === "built") {
      map.addSource("substations", { type: "geojson", data: dataUrl(subs.file) });
      // The fenced site as mapped in OSM, colored by highest voltage. A dot only where OSM has no outline.
      const isShape = ["!=", ["geometry-type"], "Point"];  // Polygon or MultiPolygon
      addLayer({ id: "substations-fill", type: "fill", source: "substations", filter: isShape, paint: { "fill-color": byVoltage("color"), "fill-opacity": 0.35 } });
      addLayer({
        id: "substations-line", type: "line", source: "substations", filter: isShape,
        paint: { "line-color": byVoltage("color"), "line-width": ["interpolate", ["linear"], ["zoom"], 7, 1.2, 14, 1.5] },
      });
      addLayer({
        id: "substations-circle", type: "circle", source: "substations", filter: ["==", ["geometry-type"], "Point"],
        paint: { "circle-color": byVoltage("color"), "circle-radius": byVoltage("radius"), "circle-stroke-color": THEME.stroke, "circle-stroke-width": 1 },
      });
      for (const id of ["substations-fill", "substations-circle"]) {
        map.on("click", id, (e) => {
          new maplibregl.Popup().setLngLat(e.lngLat).setDOMContent(substationPopup(e.features[0].properties)).addTo(map);
        });
        map.on("mouseenter", id, () => { map.getCanvas().style.cursor = "pointer"; });
        map.on("mouseleave", id, () => { map.getCanvas().style.cursor = ""; });
      }
    }

    // Glow: a soft heat map of mapped footprint, placed under the outlines so they stay readable on top.
    // It fades out by DATA_CENTER_ZOOM, where single buildings are easy to see.
    if (dcs.status === "built") {
      map.addLayer({
        id: "data-centers-heat",
        type: "heatmap",
        source: "data-centers-points",
        maxzoom: DATA_CENTER_ZOOM + 1,
        paint: {
          // Bigger footprints count more, capped so one campus-sized outline can't swamp the map.
          "heatmap-weight": ["interpolate", ["linear"], ["get", "footprint_m2"], 0, 0.25, 12000, 0.6, 50000, 1],
          "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 7, 0.8, 12, 1],
          "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 7, 14, 10, 22, 12, 26],
          "heatmap-color": HEAT_COLORS,
          "heatmap-opacity": ["interpolate", ["linear"], ["zoom"], DATA_CENTER_ZOOM - 1.5, 0.6, DATA_CENTER_ZOOM + 0.5, 0],
        },
      }, "data-centers-fill");
    }


    // Built last, once every map layer exists for the checkboxes to control.
    renderLayers(region, map);
    setupStory();
  });
}

main().catch((err) => {
  document.getElementById("place").replaceChildren(el("p", { textContent: `Error: ${err.message}` }));
  console.error(err);
});
