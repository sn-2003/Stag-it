export interface CityCoordinates {
  name: string;
  latitude: number;
  longitude: number;
}

// Major Indian cities with their coordinates
export const INDIAN_CITIES: CityCoordinates[] = [
  { name: "Agra", latitude: 27.1767, longitude: 78.0081 },
  { name: "Ahmedabad", latitude: 23.0225, longitude: 72.5714 },
  { name: "Ajmer", latitude: 26.4499, longitude: 74.6399 },
  { name: "Allahabad", latitude: 25.4358, longitude: 81.8463 },
  { name: "Amritsar", latitude: 31.6340, longitude: 74.8723 },
  { name: "Aurangabad", latitude: 19.8762, longitude: 75.3433 },
  { name: "Bangalore", latitude: 12.9716, longitude: 77.5946 },
  { name: "Bhopal", latitude: 23.2599, longitude: 77.4126 },
  { name: "Bhilai", latitude: 21.2099, longitude: 81.4270 },
  { name: "Bhubaneswar", latitude: 20.2961, longitude: 85.8245 },
  { name: "Chandigarh", latitude: 30.7333, longitude: 76.7794 },
  { name: "Chennai", latitude: 13.0827, longitude: 80.2707 },
  { name: "Coimbatore", latitude: 11.0168, longitude: 76.9558 },
  { name: "Dehradun", latitude: 30.3165, longitude: 78.0322 },
  { name: "Delhi", latitude: 28.6139, longitude: 77.2090 },
  { name: "Faridabad", latitude: 28.4089, longitude: 77.3178 },
  { name: "Ghaziabad", latitude: 28.6692, longitude: 77.4538 },
  { name: "Goa", latitude: 15.2993, longitude: 74.1240 },
  { name: "Gurgaon", latitude: 28.4595, longitude: 77.0266 },
  { name: "Guwahati", latitude: 26.1445, longitude: 91.7362 },
  { name: "Gwalior", latitude: 26.2183, longitude: 78.1828 },
  { name: "Hyderabad", latitude: 17.3850, longitude: 78.4867 },
  { name: "Indore", latitude: 22.7196, longitude: 75.8577 },
  { name: "Jaipur", latitude: 26.9124, longitude: 75.7873 },
  { name: "Jabalpur", latitude: 23.1815, longitude: 79.9864 },
  { name: "Jamshedpur", latitude: 22.8046, longitude: 86.2029 },
  { name: "Jodhpur", latitude: 26.2389, longitude: 73.0243 },
  { name: "Kanpur", latitude: 26.4499, longitude: 80.3319 },
  { name: "Kochi", latitude: 9.9312, longitude: 76.2673 },
  { name: "Kolkata", latitude: 22.5726, longitude: 88.3639 },
  { name: "Kota", latitude: 25.2138, longitude: 75.8648 },
  { name: "Lucknow", latitude: 26.8467, longitude: 80.9462 },
  { name: "Ludhiana", latitude: 30.9010, longitude: 75.8573 },
  { name: "Madurai", latitude: 9.9252, longitude: 78.1198 },
  { name: "Mangalore", latitude: 12.9141, longitude: 74.8560 },
  { name: "Meerut", latitude: 28.9845, longitude: 77.7064 },
  { name: "Mumbai", latitude: 19.0760, longitude: 72.8777 },
  { name: "Mysore", latitude: 12.2958, longitude: 76.6394 },
  { name: "Nagpur", latitude: 21.1458, longitude: 79.0882 },
  { name: "Nashik", latitude: 19.9975, longitude: 73.7898 },
  { name: "Navi Mumbai", latitude: 19.0330, longitude: 73.0297 },
  { name: "Noida", latitude: 28.5355, longitude: 77.3910 },
  { name: "Patna", latitude: 25.5941, longitude: 85.1376 },
  { name: "Pune", latitude: 18.5204, longitude: 73.8567 },
  { name: "Raipur", latitude: 21.2514, longitude: 81.6296 },
  { name: "Rajkot", latitude: 22.3039, longitude: 70.8022 },
  { name: "Ranchi", latitude: 23.3441, longitude: 85.3096 },
  { name: "Surat", latitude: 21.1702, longitude: 72.8311 },
  { name: "Thane", latitude: 19.2183, longitude: 72.9781 },
  { name: "Thiruvananthapuram", latitude: 8.5241, longitude: 76.9366 },
  { name: "Udaipur", latitude: 24.5854, longitude: 73.7125 },
  { name: "Vadodara", latitude: 22.3072, longitude: 73.1812 },
  { name: "Varanasi", latitude: 25.3176, longitude: 82.9739 },
  { name: "Vijayawada", latitude: 16.5062, longitude: 80.6480 },
  { name: "Visakhapatnam", latitude: 17.6868, longitude: 83.2185 },
];

// Sort cities alphabetically
export const CITIES_ALPHABETICAL = [...INDIAN_CITIES].sort((a, b) => 
  a.name.localeCompare(b.name)
);

// Popular cities to show first in dropdowns
export const POPULAR_CITIES = [
  "Mumbai",
  "Delhi",
  "Bangalore",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Kolkata"
];

// Get coordinates for a city by name
export function getCityCoordinates(cityName: string): CityCoordinates | undefined {
  return INDIAN_CITIES.find(
    city => city.name.toLowerCase() === cityName.toLowerCase()
  );
}

// Calculate distance between two coordinates (Haversine formula)
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in km
  return Math.round(distance);
}

function deg2rad(deg: number): number {
  return deg * (Math.PI / 180);
}
