import React, { useMemo } from 'react';
import { ForecastItem, TemperatureUnit, WeatherData } from '../types';
import {
  convertTemp,
  formatCityTime,
  formatSpeed,
  formatTemp,
  getWeatherIcon,
} from '../utilities/weatherHelpers';

interface HourlyForecastProps {
  current: WeatherData;
  items: ForecastItem[];
  timezoneOffset: number;
  unit: TemperatureUnit;
}

const HourlyForecast: React.FC<HourlyForecastProps> = ({
  current,
  items,
  timezoneOffset,
  unit,
}) => {
  const slots = useMemo(() => {
    const nextSlots = items.slice(0, 11).map((item) => ({
      id: String(item.dt),
      label: formatCityTime(item.dt, timezoneOffset, 'hour'),
      tempC: item.main.temp,
      icon: item.weather[0]?.icon,
      description: item.weather[0]?.description || '',
      pop: Math.round((item.pop || 0) * 100),
      windSpeed: item.wind.speed,
      isNow: false,
    }));

    return [
      {
        id: 'now',
        label: 'Now',
        tempC: current.main.temp,
        icon: current.weather[0]?.icon,
        description: current.weather[0]?.description || '',
        pop: items[0] ? Math.round((items[0].pop || 0) * 100) : 0,
        windSpeed: current.wind.speed,
        isNow: true,
      },
      ...nextSlots,
    ];
  }, [current, items, timezoneOffset]);

  // Build SVG sparkline coordinates aligned with slot columns
  const sparkline = useMemo(() => {
    if (slots.length < 2) return null;
    const temps = slots.map((s) => convertTemp(s.tempC, unit));
    const min = Math.min(...temps);
    const max = Math.max(...temps);
    const range = Math.max(1, max - min);
    const width = slots.length * 88;
    const height = 46;
    const padY = 8;

    const points = temps.map((t, idx) => {
      const x = idx * 88 + 44;
      const y = height - padY - ((t - min) / range) * (height - padY * 2);
      return { x, y };
    });

    const linePath = points
      .map((p, idx) => {
        if (idx === 0) return `M ${p.x} ${p.y}`;
        const prev = points[idx - 1];
        const cx = (prev.x + p.x) / 2;
        return `C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
      })
      .join(' ');

    const areaPath = `${linePath} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;

    return { width, height, points, linePath, areaPath };
  }, [slots, unit]);

  return (
    <section className="glass-panel section-card" aria-label="Hourly forecast">
      <div className="section-header">
        <h3 className="section-title">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          Hourly Forecast
        </h3>
        <span className="section-subtitle">Next 36 hours</span>
      </div>

      <div className="hourly-scroll-container">
        <div className="hourly-track" style={{ minWidth: `${slots.length * 88}px` }}>
          {sparkline && (
            <svg
              className="hourly-sparkline"
              width={sparkline.width}
              height={sparkline.height}
              viewBox={`0 0 ${sparkline.width} ${sparkline.height}`}
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#60c5ff" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#60c5ff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={sparkline.areaPath} fill="url(#tempAreaGrad)" />
              <path
                d={sparkline.linePath}
                fill="none"
                stroke="#7dd3fc"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              {sparkline.points.map((p, i) => (
                <circle
                  key={i}
                  cx={p.x}
                  cy={p.y}
                  r={i === 0 ? 4 : 2.8}
                  fill={i === 0 ? '#ffffff' : '#7dd3fc'}
                />
              ))}
            </svg>
          )}

          <div className="hourly-list">
            {slots.map((slot) => (
              <div
                key={slot.id}
                className={`hourly-item ${slot.isNow ? 'is-now' : ''}`}
              >
                <span className="hourly-time">{slot.label}</span>
                <img
                  src={getWeatherIcon(slot.icon)}
                  alt={slot.description}
                  className="hourly-icon"
                  width={38}
                  height={38}
                />
                <span className="hourly-temp">{formatTemp(slot.tempC, unit)}</span>
                <span
                  className={`hourly-pop ${slot.pop >= 20 ? 'has-rain' : ''}`}
                  title="Chance of precipitation"
                >
                  {slot.pop > 0 ? `💧 ${slot.pop}%` : '—'}
                </span>
                <span className="hourly-wind">{formatSpeed(slot.windSpeed, unit)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HourlyForecast;
