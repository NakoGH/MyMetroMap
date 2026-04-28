const fs = require('fs');

function normalize(str) {
  if (!str) return "";
  return str.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const octiData = JSON.parse(fs.readFileSync("src/data/lyon_all_octi.json", "utf8"));
const metroLabels = ["A", "B", "C", "D", "F", "T"];
const metroSegments = (octiData.features || []).filter(f => {
  if (f.geometry && f.geometry.type === "LineString" && f.properties && f.properties.lines) {
    const lines = Array.isArray(f.properties.lines) ? f.properties.lines : [f.properties.lines];
    return lines.some(l => metroLabels.includes(l.label));
  }
  return false;
});

const points = (octiData.features || []).filter(f => f.geometry && f.geometry.type === "Point");
function getStationLabelAt(coords) {
  const tolerance = 1e-6;
  const p = points.find(p => {
    const pc = p.geometry.coordinates;
    return Math.abs(pc[0] - coords[0]) < tolerance && Math.abs(pc[1] - coords[1]) < tolerance;
  });
  return p && p.properties ? p.properties.station_label : null;
}

const endpointLabels = new Set();
metroSegments.forEach(seg => {
  const coords = seg.geometry.coordinates;
  const startLabel = getStationLabelAt(coords[0]);
  const endLabel = getStationLabelAt(coords[coords.length - 1]);
  if (startLabel) endpointLabels.add(startLabel);
  if (endLabel) endpointLabels.add(endLabel);
});

const stationsFile = fs.readFileSync("src/data/stations.ts", "utf8");
const stationEntries = [];
const entryRegex = /fullName:\s*["'](.+?)["']/g;
let match;
while ((match = entryRegex.exec(stationsFile)) !== null) {
  stationEntries.push(match[1]);
}

const idRegex = /id:\s*["'](.+?)["']/g;
while ((match = idRegex.exec(stationsFile)) !== null) {
  stationEntries.push(match[1]);
}

const normalizedKnown = new Set(stationEntries.map(normalize));

const unmatched = [];
const matchedCount = [];
let mCount = 0;
let uCount = 0;

endpointLabels.forEach(label => {
  const normLabel = normalize(label);
  if (normalizedKnown.has(normLabel)) {
    mCount++;
  } else {
    unmatched.push(label);
    uCount++;
  }
});

console.log("Unmatched Labels:");
console.log(unmatched.join("\n"));
console.log(`\nSummary: Matched: ${mCount}, Unmatched: ${uCount}`);
