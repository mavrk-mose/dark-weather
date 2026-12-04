export type TemperatureUnit = 'metric' | 'imperial';

export type LocationPermissionState =
  | 'idle'
  | 'requesting'
  | 'granted'
  | 'denied'
  | 'unavailable';

export interface WeatherCondition {
  id: number;
  main: string;
  description: string;
  icon: string;
}

export interface WeatherData {
  coord: {
    lon: number;
    lat: number;
  };
  weather: WeatherCondition[];
  base?: string;
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    pressure: number;
    humidity: number;
    sea_level?: number;
    grnd_level?: number;
  };
  visibility: number;
  wind: {
    speed: number;
    deg: number;
    gust?: number;
  };
  rain?: {
    '1h'?: number;
    '3h'?: number;
  };
  snow?: {
    '1h'?: number;
    '3h'?: number;
  };
  clouds: {
    all: number;
  };
  dt: number;
  sys: {
    type?: number;
    id?: number;
    country: string;
    sunrise: number;
    sunset: number;
  };
  timezone: number;
  id: number;
  name: string;
  cod?: number;
}

export interface ForecastItem {
  dt: number;
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    pressure: number;
    sea_level?: number;
    grnd_level?: number;
    humidity: number;
  };
  weather: WeatherCondition[];
  clouds: {
    all: number;
  };
  wind: {
    speed: number;
    deg: number;
    gust?: number;
  };
  visibility?: number;
  pop: number; // probability of precipitation 0..1
  rain?: {
    '3h'?: number;
  };
  snow?: {
    '3h'?: number;
  };
  sys?: {
    pod: 'd' | 'n';
  };
  dt_txt: string;
}

export interface ForecastResponse {
  cod: string;
  message: number;
  cnt: number;
  list: ForecastItem[];
  city: {
    id: number;
    name: string;
    coord: {
      lat: number;
      lon: number;
    };
    country: string;
    population?: number;
    timezone: number;
    sunrise: number;
    sunset: number;
  };
}

export interface DailyForecast {
  dateKey: string;
  dt: number;
  minTemp: number;
  maxTemp: number;
  avgHumidity: number;
  maxWind: number;
  maxPop: number;
  condition: WeatherCondition;
  hourlySlots: ForecastItem[];
}

export interface AirPollutionItem {
  dt: number;
  main: {
    aqi: 1 | 2 | 3 | 4 | 5;
  };
  components: {
    co: number;
    no: number;
    no2: number;
    o3: number;
    so2: number;
    pm2_5: number;
    pm10: number;
    nh3: number;
  };
}

export interface AirPollutionResponse {
  coord: {
    lon: number;
    lat: number;
  };
  list: AirPollutionItem[];
}

export interface GeoLocation {
  name: string;
  local_names?: Record<string, string>;
  lat: number;
  lon: number;
  country: string;
  state?: string;
}

export interface SavedCity {
  id: string;
  name: string;
  state?: string;
  country: string;
  lat: number;
  lon: number;
  isCurrentLocation?: boolean;
}

export interface WeatherBundle {
  current: WeatherData;
  forecast: ForecastResponse | null;
  airQuality: AirPollutionItem | null;
  locationLabel: string;
  state?: string;
  country: string;
  isCurrentLocation: boolean;
  fetchedAt: number;
}
