import { DailyForecast, ForecastItem, TemperatureUnit } from '../types';

import icon01d from '../assets/01d.svg';
import icon01n from '../assets/01n.svg';
import icon02d from '../assets/02d.svg';
import icon02n from '../assets/02n.svg';
import icon03d from '../assets/03d.svg';
import icon03n from '../assets/03n.svg';
import icon04d from '../assets/04d.svg';
import icon04n from '../assets/04n.svg';
import icon09d from '../assets/09d.svg';
import icon09n from '../assets/09n.svg';
import icon10d from '../assets/10d.svg';
import icon10n from '../assets/10n.svg';
import icon11d from '../assets/11d.svg';
import icon11n from '../assets/11n.svg';
import icon13d from '../assets/13d.svg';
import icon13n from '../assets/13n.svg';
import icon50d from '../assets/50d.svg';
import icon50n from '../assets/50n.svg';

const ICON_MAP: Record<string, string> = {
  '01d': icon01d,
  '01n': icon01n,
  '02d': icon02d,
  '02n': icon02n,
  '03d': icon03d,
  '03n': icon03n,
  '04d': icon04d,
  '04n': icon04n,
  '09d': icon09d,
  '09n': icon09n,
  '10d': icon10d,
  '10n': icon10n,
  '11d': icon11d,
  '11n': icon11n,
  '13d': icon13d,
  '13n': icon13n,
  '50d': icon50d,
  '50n': icon50n,
};

export function getWeatherIcon(iconCode?: string): string {
  if (!iconCode) return icon02d;
  return ICON_MAP[iconCode] || icon02d;
}

export function convertTemp(tempC: number, unit: TemperatureUnit): number {
  return unit === 'imperial' ? (tempC * 9) / 5 + 32 : tempC;
}

export function formatTemp(tempC: number, unit: TemperatureUnit, includeUnit = false): string {
  const value = Math.round(convertTemp(tempC, unit));
  if (!includeUnit) return `${value}°`;
  return `${value}°${unit === 'imperial' ? 'F' : 'C'}`;
}

export function formatSpeed(metersPerSec: number, unit: TemperatureUnit): string {
  if (unit === 'imperial') {
    const mph = Math.round(metersPerSec * 2.23694);
    return `${mph} mph`;
  }
  const kmh = Math.round(metersPerSec * 3.6);
  return `${kmh} km/h`;
}

export function formatVisibility(meters: number, unit: TemperatureUnit): {
  value: string;
  label: string;
} {
  const km = meters / 1000;
  const label =
    km >= 9 ? 'Crystal clear' : km >= 5 ? 'Good visibility' : km >= 2 ? 'Moderate haze' : 'Low visibility';

  if (unit === 'imperial') {
    const miles = meters / 1609.34;
    return { value: `${miles >= 10 ? Math.round(miles) : miles.toFixed(1)} mi`, label };
  }
  return { value: `${km >= 10 ? Math.round(km) : km.toFixed(1)} km`, label };
}

export function getWindDirection(deg: number): string {
  const directions = [
    'N',
    'NNE',
    'NE',
    'ENE',
    'E',
    'ESE',
    'SE',
    'SSE',
    'S',
    'SSW',
    'SW',
    'WSW',
    'W',
    'WNW',
    'NW',
    'NNW',
  ];
  const index = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
  return directions[index];
}

export function calculateDewPointC(tempC: number, humidity: number): number {
  const clampedHumidity = Math.max(1, Math.min(100, humidity));
  const a = 17.27;
  const b = 237.7;
  const alpha = (a * tempC) / (b + tempC) + Math.log(clampedHumidity / 100);
  return (b * alpha) / (a - alpha);
}

export function getHumidityLabel(humidity: number): string {
  if (humidity < 30) return 'Dry air';
  if (humidity <= 60) return 'Comfortable';
  if (humidity <= 75) return 'Slightly humid';
  return 'Very humid';
}

export function getPressureLabel(hpa: number): string {
  if (hpa < 1005) return 'Low pressure';
  if (hpa <= 1020) return 'Normal';
  return 'High pressure';
}

export function getFeelsLikeNote(tempC: number, feelsLikeC: number): string {
  const diff = feelsLikeC - tempC;
  if (Math.abs(diff) < 1.5) return 'Similar to actual temperature';
  if (diff > 0) return 'Humidity makes it feel warmer';
  return 'Wind makes it feel cooler';
}

/**
 * Formats a UTC unix timestamp (seconds) in the target city's local time
 * by shifting by timezoneOffsetSec and formatting in UTC.
 */
export function formatCityTime(
  unixSec: number,
  timezoneOffsetSec: number,
  format: 'time' | 'hour' | 'weekday' | 'full' | 'shortDate'
): string {
  const shiftedDate = new Date((unixSec + timezoneOffsetSec) * 1000);

  switch (format) {
    case 'time':
      return new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'UTC',
      }).format(shiftedDate);
    case 'hour':
      return new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        hour12: true,
        timeZone: 'UTC',
      }).format(shiftedDate);
    case 'weekday':
      return new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        timeZone: 'UTC',
      }).format(shiftedDate);
    case 'shortDate':
      return new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }).format(shiftedDate);
    case 'full':
      return new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'UTC',
      }).format(shiftedDate);
  }
}

export function getCityDateKey(unixSec: number, timezoneOffsetSec: number): string {
  const d = new Date((unixSec + timezoneOffsetSec) * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function groupForecastByDay(
  list: ForecastItem[],
  timezoneOffsetSec: number
): DailyForecast[] {
  const grouped = new Map<string, ForecastItem[]>();

  for (const item of list) {
    const key = getCityDateKey(item.dt, timezoneOffsetSec);
    const existing = grouped.get(key);
    if (existing) {
      existing.push(item);
    } else {
      grouped.set(key, [item]);
    }
  }

  const days: DailyForecast[] = [];

  for (const [dateKey, slots] of grouped.entries()) {
    let minTemp = Infinity;
    let maxTemp = -Infinity;
    let humiditySum = 0;
    let maxWind = 0;
    let maxPop = 0;

    for (const slot of slots) {
      if (slot.main.temp_min < minTemp) minTemp = slot.main.temp_min;
      if (slot.main.temp_max > maxTemp) maxTemp = slot.main.temp_max;
      humiditySum += slot.main.humidity;
      if (slot.wind.speed > maxWind) maxWind = slot.wind.speed;
      if (slot.pop > maxPop) maxPop = slot.pop;
    }

    // Prefer a midday slot (around 12:00-15:00 local time) for representative icon
    let representative = slots[Math.floor(slots.length / 2)];
    let bestHourDiff = Infinity;
    for (const slot of slots) {
      const localHour = new Date((slot.dt + timezoneOffsetSec) * 1000).getUTCHours();
      const diff = Math.abs(localHour - 13);
      if (diff < bestHourDiff) {
        bestHourDiff = diff;
        representative = slot;
      }
    }

    days.push({
      dateKey,
      dt: slots[0].dt,
      minTemp,
      maxTemp,
      avgHumidity: Math.round(humiditySum / slots.length),
      maxWind,
      maxPop,
      condition: representative.weather[0],
      hourlySlots: slots,
    });
  }

  return days.slice(0, 6);
}

export function getDaylightInfo(
  nowSec: number,
  sunriseSec: number,
  sunsetSec: number
): {
  progress: number;
  isDaylight: boolean;
  durationLabel: string;
} {
  const total = Math.max(1, sunsetSec - sunriseSec);
  const hours = Math.floor(total / 3600);
  const minutes = Math.round((total % 3600) / 60);
  const durationLabel = `${hours}h ${minutes}m daylight`;

  const isDaylight = nowSec >= sunriseSec && nowSec <= sunsetSec;
  const rawProgress = (nowSec - sunriseSec) / total;
  const progress = Math.max(0, Math.min(1, rawProgress));

  return { progress, isDaylight, durationLabel };
}

export interface AqiMeta {
  label: string;
  color: string;
  description: string;
  percent: number;
}

export function getAqiMeta(aqi: number): AqiMeta {
  switch (aqi) {
    case 1:
      return {
        label: 'Good',
        color: '#34d399',
        description: 'Air quality is ideal for outdoor activities.',
        percent: 16,
      };
    case 2:
      return {
        label: 'Fair',
        color: '#a3e635',
        description: 'Acceptable air quality for most people.',
        percent: 36,
      };
    case 3:
      return {
        label: 'Moderate',
        color: '#facc15',
        description: 'Sensitive individuals should limit prolonged outdoor exertion.',
        percent: 58,
      };
    case 4:
      return {
        label: 'Poor',
        color: '#fb923c',
        description: 'Everyone may begin to experience health effects outdoors.',
        percent: 78,
      };
    default:
      return {
        label: 'Very Poor',
        color: '#f87171',
        description: 'Health alert: avoid strenuous outdoor activity.',
        percent: 96,
      };
  }
}

export function getWeatherThemeClass(iconCode?: string, main?: string): string {
  const isNight = iconCode?.endsWith('n');
  const cond = (main || '').toLowerCase();

  if (cond.includes('thunder')) return 'theme-storm';
  if (cond.includes('rain') || cond.includes('drizzle')) return 'theme-rain';
  if (cond.includes('snow')) return 'theme-snow';
  if (cond.includes('mist') || cond.includes('fog') || cond.includes('haze') || cond.includes('smoke')) {
    return 'theme-mist';
  }
  if (cond.includes('cloud')) return isNight ? 'theme-clouds-night' : 'theme-clouds-day';
  return isNight ? 'theme-clear-night' : 'theme-clear-day';
}

export function capitalizeWords(text: string): string {
  return text
    .split(' ')
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : ''))
    .join(' ');
}

export function makeCityId(lat: number, lon: number): string {
  return `${lat.toFixed(2)},${lon.toFixed(2)}`;
}
