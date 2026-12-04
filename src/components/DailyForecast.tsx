import React, { useMemo, useState } from 'react';
import { DailyForecast as DailyForecastType, TemperatureUnit } from '../types';
import {
  capitalizeWords,
  formatCityTime,
  formatSpeed,
  formatTemp,
  getWeatherIcon,
} from '../utilities/weatherHelpers';

interface DailyForecastProps {
  days: DailyForecastType[];
  timezoneOffset: number;
  unit: TemperatureUnit;
}

const DailyForecast: React.FC<DailyForecastProps> = ({ days, timezoneOffset, unit }) => {
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const { weekMin, weekMax } = useMemo(() => {
    if (days.length === 0) return { weekMin: 0, weekMax: 1 };
    const min = Math.min(...days.map((d) => d.minTemp));
    const max = Math.max(...days.map((d) => d.maxTemp));
    return { weekMin: min, weekMax: Math.max(min + 1, max) };
  }, [days]);

  if (days.length === 0) return null;

  return (
    <section className="glass-panel section-card" aria-label="5-day forecast">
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
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          5-Day Forecast
        </h3>
        <span className="section-subtitle">Tap a day for breakdown</span>
      </div>

      <div className="daily-list">
        {days.map((day, index) => {
          const isExpanded = expandedKey === day.dateKey;
          const dayLabel =
            index === 0 ? 'Today' : formatCityTime(day.dt, timezoneOffset, 'weekday');
          const leftPct = ((day.minTemp - weekMin) / (weekMax - weekMin)) * 100;
          const widthPct = Math.max(
            8,
            ((day.maxTemp - day.minTemp) / (weekMax - weekMin)) * 100
          );
          const popPct = Math.round(day.maxPop * 100);

          return (
            <div key={day.dateKey} className={`daily-row-wrap ${isExpanded ? 'is-expanded' : ''}`}>
              <button
                type="button"
                className="daily-row"
                onClick={() => setExpandedKey(isExpanded ? null : day.dateKey)}
                aria-expanded={isExpanded}
              >
                <span className="daily-day">{dayLabel}</span>

                <div className="daily-icon-pop">
                  <img
                    src={getWeatherIcon(day.condition?.icon)}
                    alt={day.condition?.description || ''}
                    width={32}
                    height={32}
                  />
                  {popPct >= 15 && <span className="daily-pop">{popPct}%</span>}
                </div>

                <span className="daily-cond-text">
                  {capitalizeWords(day.condition?.main || '')}
                </span>

                <div className="daily-range">
                  <span className="daily-min">{formatTemp(day.minTemp, unit)}</span>
                  <div className="temp-bar-track" aria-hidden="true">
                    <div
                      className="temp-bar-fill"
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    />
                  </div>
                  <span className="daily-max">{formatTemp(day.maxTemp, unit)}</span>
                </div>
              </button>

              {isExpanded && (
                <div className="daily-details">
                  <div className="daily-details-meta">
                    <span>{formatCityTime(day.dt, timezoneOffset, 'shortDate')}</span>
                    <span>Avg humidity: {day.avgHumidity}%</span>
                    <span>Max wind: {formatSpeed(day.maxWind, unit)}</span>
                  </div>
                  <div className="daily-slots">
                    {day.hourlySlots.map((slot) => (
                      <div key={slot.dt} className="daily-slot-chip">
                        <span className="daily-slot-time">
                          {formatCityTime(slot.dt, timezoneOffset, 'hour')}
                        </span>
                        <img
                          src={getWeatherIcon(slot.weather[0]?.icon)}
                          alt={slot.weather[0]?.description || ''}
                          width={26}
                          height={26}
                        />
                        <span className="daily-slot-temp">
                          {formatTemp(slot.main.temp, unit)}
                        </span>
                        {slot.pop >= 0.1 && (
                          <span className="daily-slot-pop">{Math.round(slot.pop * 100)}%</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default DailyForecast;
