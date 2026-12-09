/**
 * Maps internal simulation coordinates (0..1000 x, 0..600 y)
 * onto the Western Ghats / Kabini River Disaster Theater (11.50°N–11.86°N, 75.85°E–76.36°E).
 * Scale is ~55 km E-W by ~40 km N-S, matching the road segment distances (13–28 km).
 */
const LAT_NORTH = 11.86;
const LAT_SOUTH = 11.50;
const LNG_WEST = 75.85;
const LNG_EAST = 76.36;

export const MAP_CENTER: [number, number] = [
  (LAT_NORTH + LAT_SOUTH) / 2,
  (LNG_WEST + LNG_EAST) / 2,
];

export const MAP_BOUNDS: [[number, number], [number, number]] = [
  [LAT_SOUTH - 0.03, LNG_WEST - 0.04],
  [LAT_NORTH + 0.03, LNG_EAST + 0.04],
];

export function xyToLatLng(x: number, y: number): [number, number] {
  const lat = LAT_NORTH - (y / 600) * (LAT_NORTH - LAT_SOUTH);
  const lng = LNG_WEST + (x / 1000) * (LNG_EAST - LNG_WEST);
  return [lat, lng];
}

export function svgRadiusToMeters(radius: number): number {
  // 1000 SVG units ≈ 55,000 meters -> 1 unit ≈ 55 meters
  return radius * 52;
}
