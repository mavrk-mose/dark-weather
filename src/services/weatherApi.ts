import axios, { AxiosError } from 'axios';
import {
  AirPollutionItem,
  AirPollutionResponse,
  ForecastResponse,
  GeoLocation,
  WeatherBundle,
  WeatherData,
} from '../types';

const API_BASE = 'https://api.openweathermap.org';
const API_KEY =
  import.meta.env.VITE_OPENWEATHER_API_KEY || '93de778a8de80994ecaaee49126e92e9';

const client = axios.create({
  baseURL: API_BASE,
  timeout: 12000,
});

export class WeatherApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'WeatherApiError';
    this.status = status;
  }
}

function normalizeApiError(error: unknown): WeatherApiError {
  if (error instanceof WeatherApiError) return error;
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{ message?: string }>;
    const status = axiosErr.response?.status;
    if (status === 401) {
      return new WeatherApiError(
        'OpenWeatherMap API key is invalid or inactive. Set VITE_OPENWEATHER_API_KEY in your .env file.',
        401
      );
    }
    if (status === 404) {
      return new WeatherApiError('Location not found. Try searching another city.', 404);
    }
    if (status === 429) {
      return new WeatherApiError(
        'OpenWeatherMap rate limit reached. Please wait a moment and try again.',
        429
      );
    }
    if (axiosErr.code === 'ECONNABORTED') {
      return new WeatherApiError('Weather request timed out. Please check your connection.');
    }
    return new WeatherApiError(
      axiosErr.response?.data?.message || 'Unable to fetch weather data right now.',
      status
    );
  }
  return new WeatherApiError('An unexpected error occurred while loading weather data.');
}

export async function getCurrentWeatherByCoords(
  lat: number,
  lon: number
): Promise<WeatherData> {
  try {
    const { data } = await client.get<WeatherData>('/data/2.5/weather', {
      params: { lat, lon, units: 'metric', appid: API_KEY },
    });
    return data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function getCurrentWeatherByCity(cityName: string): Promise<WeatherData> {
  try {
    const { data } = await client.get<WeatherData>('/data/2.5/weather', {
      params: { q: cityName, units: 'metric', appid: API_KEY },
    });
    return data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function getForecastByCoords(
  lat: number,
  lon: number
): Promise<ForecastResponse> {
  try {
    const { data } = await client.get<ForecastResponse>('/data/2.5/forecast', {
      params: { lat, lon, units: 'metric', appid: API_KEY },
    });
    return data;
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function getAirPollutionByCoords(
  lat: number,
  lon: number
): Promise<AirPollutionItem | null> {
  try {
    const { data } = await client.get<AirPollutionResponse>('/data/2.5/air_pollution', {
      params: { lat, lon, appid: API_KEY },
    });
    return data.list?.[0] ?? null;
  } catch {
    return null;
  }
}

export async function searchLocations(query: string, limit = 6): Promise<GeoLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  try {
    const { data } = await client.get<GeoLocation[]>('/geo/1.0/direct', {
      params: { q: trimmed, limit, appid: API_KEY },
    });
    // Deduplicate near-identical coordinates/names
    const seen = new Set<string>();
    return data.filter((item) => {
      const key = `${item.name.toLowerCase()}-${item.state?.toLowerCase() || ''}-${item.country}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  } catch (err) {
    throw normalizeApiError(err);
  }
}

export async function reverseGeocode(
  lat: number,
  lon: number
): Promise<GeoLocation | null> {
  try {
    const { data } = await client.get<GeoLocation[]>('/geo/1.0/reverse', {
      params: { lat, lon, limit: 1, appid: API_KEY },
    });
    return data?.[0] ?? null;
  } catch {
    return null;
  }
}

export async function fetchWeatherBundle(params: {
  lat: number;
  lon: number;
  name?: string;
  state?: string;
  country?: string;
  isCurrentLocation?: boolean;
}): Promise<WeatherBundle> {
  const { lat, lon, name, state, country, isCurrentLocation = false } = params;

  const [currentRes, forecastRes, aqiRes, geoRes] = await Promise.allSettled([
    getCurrentWeatherByCoords(lat, lon),
    getForecastByCoords(lat, lon),
    getAirPollutionByCoords(lat, lon),
    !name ? reverseGeocode(lat, lon) : Promise.resolve(null),
  ]);

  if (currentRes.status === 'rejected') {
    throw normalizeApiError(currentRes.reason);
  }

  const current = currentRes.value;
  const forecast = forecastRes.status === 'fulfilled' ? forecastRes.value : null;
  const airQuality = aqiRes.status === 'fulfilled' ? aqiRes.value : null;
  const geo = geoRes.status === 'fulfilled' ? geoRes.value : null;

  return {
    current,
    forecast,
    airQuality,
    locationLabel: name || geo?.name || current.name || 'Current Location',
    state: state || geo?.state,
    country: country || geo?.country || current.sys?.country || '',
    isCurrentLocation,
    fetchedAt: Date.now(),
  };
}
