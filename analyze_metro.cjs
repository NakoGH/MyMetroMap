const fs = require('fs');

function normalize(str) {
  if (!str) return "";
  return str.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function jaccard(s1, s2) {
  const set1 = new Set(s1.split(""));
  const set2 = new Set(s2.split(""));
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  if (union.size === 0) return 0;
  return intersection.size / union.size;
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
// Extract both id and fullName
const stationEntries = [];
const entryRegex = /\{\s*id:\s*["'](.+?)["'].+?fullName:\s*["'](.+?)["']/gs;
let match;
while ((match = entryRegex.exec(stationsFile)) !== null) {
  stationEntries.push({ id: match[1], fullName: match[2] });
}

const normalizedKnown = stationEntries.map(e => ({ original: e.fullName, id: e.id, normName: normalize(e.fullName), normId: normalize(e.id) }));

const unmatchedCounts = {};
endpointLabels.forEach(label => {
  const normLabel = normalize(label);
  const found = normalizedKnown.find(k => k.normName === normLabel || k.normId === normLabel);
  if (!found) {
    unmatchedCounts[label] = (unmatchedCounts[label] || 0) + 1;
  }
});

console.log("--- Unmatched Endpoint Station Labels ---");
const sortedUnmatched = Object.entries(unmatchedCounts).sort((a, b) => b[1] - a[1]);
sortedUnmatched.slice(0, 15).forEach(([label, count]) => {
  const normLabel = normalize(label);
  let bestMatch = "None";
  let bestScore = -1;
  normalizedKnown.forEach(k => {
    const score = jaccard(normLabel, k.normName);
    if (score > bestScore) {
      bestScore = score;
      bestMatch = k.original;
    }
  });
  console.log(`${label} (count: ${count}) -> Best Suggestion: ${bestMatch} (score: ${bestScore.toFixed(2)})`);
});

const personasFile = fs.readFileSync("src/data/personas.ts", "utf8");
const userProfileMatches = [...personasFile.matchAll(/domicile:\s*["'](.+?)["'],\s*travail:\s*["'](.+?)["']/g)];

const endpointNorms = Array.from(endpointLabels).map(normalize);

console.log("\n--- UserProfile Mapping Check ---");
userProfileMatches.forEach((m, i) => {
  const dom = m[1];
  const tra = m[2];
  const nd = normalize(dom);
  const nt = normalize(tra);
  
  // Find station info for these IDs
  const domStation = stationEntries.find(e => e.id === dom);
  const traStation = stationEntries.find(e => e.id === tra);
  
  const ndFullName = domStation ? normalize(domStation.fullName) : null;
  const ntFullName = traStation ? normalize(traStation.fullName) : null;

  const domInOcti = endpointNorms.includes(nd) || (ndFullName && endpointNorms.includes(ndFullName));
  const traInOcti = endpointNorms.includes(nt) || (ntFullName && endpointNorms.includes(ntFullName));

  console.log(`Persona ${i+1}:`);
  console.log(`  Domicile "${dom}" (${domStation ? domStation.fullName : 'N/A'}) in OCTI: ${domInOcti}`);
  console.log(`  Travail "${tra}" (${traStation ? traStation.fullName : 'N/A'}) in OCTI: ${traInOcti}`);
});
