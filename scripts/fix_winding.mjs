/**
 * Enforces strict d3-geo spherical clockwise exterior / counter-clockwise interior
 * ring winding on every single Polygon and MultiPolygon sub-part in world.json & empires.json.
 * Eliminates inverted "whole-ocean" polygons (e.g. USA, Indonesia, Kiribati, Byzantine) on 3D Globe.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { geoArea } from 'd3-geo';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', 'public', 'data');
const TWO_PI = Math.PI * 2;

function fixPolygonCoords(coords, stats) {
  if (!Array.isArray(coords) || coords.length === 0) return coords;
  const fixedRings = coords.map((ring, idx) => {
    const single = { type: 'Polygon', coordinates: [ring] };
    const area = geoArea(single);
    if (idx === 0) {
      // Exterior ring MUST cover less than half the sphere (< 2π steradians)
      if (area > TWO_PI) {
        stats.exteriorReversed += 1;
        return ring.slice().reverse();
      }
      return ring;
    } else {
      // Hole ring MUST wind opposite to exterior (> 2π as a standalone ring in d3-geo)
      if (area < TWO_PI) {
        stats.holeReversed += 1;
        return ring.slice().reverse();
      }
      return ring;
    }
  });

  // Final safety check on assembled polygon
  const polyArea = geoArea({ type: 'Polygon', coordinates: fixedRings });
  if (polyArea > TWO_PI) {
    stats.fallbackReversed += 1;
    return fixedRings.map((r) => r.slice().reverse());
  }
  return fixedRings;
}

function fixGeometry(geom, stats) {
  if (!geom) return geom;
  if (geom.type === 'Polygon') {
    return { ...geom, coordinates: fixPolygonCoords(geom.coordinates, stats) };
  }
  if (geom.type === 'MultiPolygon') {
    return {
      ...geom,
      coordinates: geom.coordinates.map((polyCoords) => fixPolygonCoords(polyCoords, stats)),
    };
  }
  return geom;
}

// 1. Fix world.json
const worldPath = path.join(DATA_DIR, 'world.json');
const world = JSON.parse(fs.readFileSync(worldPath, 'utf8'));
const worldStats = { exteriorReversed: 0, holeReversed: 0, fallbackReversed: 0 };

world.features = world.features.map((f) => ({
  ...f,
  geometry: fixGeometry(f.geometry, worldStats),
}));

let badWorld = 0;
for (const f of world.features) {
  const a = geoArea(f);
  if (a > 5.0 || Number.isNaN(a)) {
    console.error(`BAD WORLD FEATURE: ${f.properties.name} area=${a}`);
    badWorld += 1;
  }
}
fs.writeFileSync(worldPath, JSON.stringify(world));
console.log(`world.json fixed:`, worldStats, `| Remaining inverted features: ${badWorld}`);

// 2. Fix empires.json
const empiresPath = path.join(DATA_DIR, 'empires.json');
const empires = JSON.parse(fs.readFileSync(empiresPath, 'utf8'));
const empStats = { exteriorReversed: 0, holeReversed: 0, fallbackReversed: 0 };

for (const emp of empires) {
  emp.geometry = fixGeometry(emp.geometry, empStats);
}

let badEmp = 0;
for (const emp of empires) {
  const a = geoArea(emp.geometry);
  if (a > 5.0 || Number.isNaN(a)) {
    console.error(`BAD EMPIRE GEOM: ${emp.id} (${emp.name}) area=${a}`);
    badEmp += 1;
  }
}
fs.writeFileSync(empiresPath, JSON.stringify(empires));
console.log(`empires.json fixed:`, empStats, `| Remaining inverted empires: ${badEmp}`);

if (badWorld > 0 || badEmp > 0) {
  process.exit(1);
}
