export interface Coordinates {
  lat: number;
  lng: number;
}

export const INDIAN_CITY_COORDS: Record<string, { lat: number; lng: number; stateCode: string }> = {
  Pune: { lat: 18.5204, lng: 73.8567, stateCode: "MH" },
  Mumbai: { lat: 19.076, lng: 72.8777, stateCode: "MH" },
  Nagpur: { lat: 21.1458, lng: 79.0882, stateCode: "MH" },
  Delhi: { lat: 28.6139, lng: 77.209, stateCode: "DL" },
  Bengaluru: { lat: 12.9716, lng: 77.5946, stateCode: "KA" },
  Lucknow: { lat: 26.8467, lng: 80.9462, stateCode: "UP" },
};

export const AREA_COORDS: Record<string, Coordinates> = {
  Hadapsar: { lat: 18.5089, lng: 73.926 },
  Kothrud: { lat: 18.5074, lng: 73.8077 },
  Wakad: { lat: 18.5987, lng: 73.7615 },
  Shivajinagar: { lat: 18.5308, lng: 73.8475 },
  Baner: { lat: 18.559, lng: 73.7868 },
  "Andheri West": { lat: 19.1363, lng: 72.8295 },
  "Thane West": { lat: 19.2183, lng: 72.9781 },
  Dadar: { lat: 19.0178, lng: 72.8432 },
  "Bandra East": { lat: 19.0607, lng: 72.8494 },
  Dharampeth: { lat: 21.1407, lng: 79.0615 },
  Sitabuldi: { lat: 21.1433, lng: 79.0822 },
  Hingna: { lat: 21.1021, lng: 78.9912 },
  "Lajpat Nagar": { lat: 28.5677, lng: 77.2432 },
  Rohini: { lat: 28.7041, lng: 77.1167 },
  Dwarka: { lat: 28.5921, lng: 77.0469 },
  Indiranagar: { lat: 12.9784, lng: 77.6408 },
  Koramangala: { lat: 12.9352, lng: 77.6245 },
  Whitefield: { lat: 12.9698, lng: 77.7499 },
  "Gomti Nagar": { lat: 26.85, lng: 81.0005 },
  Alambagh: { lat: 26.8126, lng: 80.8977 },
};

export function resolveCoordinates(city: string, area?: string): Coordinates {
  if (area) {
    const foundArea = Object.entries(AREA_COORDS).find(
      ([key]) => key.toLowerCase() === area.trim().toLowerCase()
    );
    if (foundArea) return foundArea[1];
  }
  const foundCity = Object.entries(INDIAN_CITY_COORDS).find(
    ([key]) => key.toLowerCase() === city.trim().toLowerCase()
  );
  if (foundCity) return { lat: foundCity[1].lat, lng: foundCity[1].lng };
  return { lat: 18.5204, lng: 73.8567 };
}

export function resolveStateCode(city: string): string {
  const foundCity = Object.entries(INDIAN_CITY_COORDS).find(
    ([key]) => key.toLowerCase() === city.trim().toLowerCase()
  );
  return foundCity ? foundCity[1].stateCode : "IN";
}

/**
 * Calculates Haversine great-circle distance in kilometers.
 */
export function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.round(R * c * 100) / 100;
}
