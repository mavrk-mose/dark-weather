import React from 'react';
import { SavedCity, TemperatureUnit, WeatherData } from '../types';
import {
  capitalizeWords,
  formatCityTime,
  formatSpeed,
  formatTemp,
  getWeatherIcon,
} from '../utilities/weatherHelpers';

interface CardProps {
  city: SavedCity;
  weather?: WeatherData;
  unit: TemperatureUnit;
  isActive: boolean;
  onSelect: () => void;
  onRemove?: () => void;
}

const Card: React.FC<CardProps> = ({
  city,
  weather,
  unit,
  isActive,
  onSelect,
  onRemove,
}) => {
  const condition = weather?.weather?.[0];
  const nowSec = Math.floor(Date.now() / 1000);
  const localTime = weather ? formatCityTime(nowSec, weather.timezone, 'time') : '—';

  return (
    <div
      className={`city-mini-card ${isActive ? 'is-active' : ''}`}
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      aria-current={isActive ? 'true' : undefined}
    >
      <div className="city-mini-top">
        <div className="city-mini-title-group">
          <div className="city-mini-name-row">
            <h4>{city.name}</h4>
            {city.isCurrentLocation && (
              <span className="mini-loc-dot" title="Your current location" aria-label="My Location">
                ●
              </span>
            )}
          </div>
          <span className="city-mini-meta">
            {city.country} · {localTime}
          </span>
        </div>

        <div className="city-mini-temp-wrap">
          {weather ? (
            <>
              <img
                src={getWeatherIcon(condition?.icon)}
                alt={condition?.description || ''}
                width={38}
                height={38}
              />
              <span className="city-mini-temp">{formatTemp(weather.main.temp, unit)}</span>
            </>
          ) : (
            <span className="city-mini-loading">…</span>
          )}
        </div>
      </div>

      <div className="city-mini-bottom">
        <span className="city-mini-cond">
          {weather
            ? capitalizeWords(condition?.description || condition?.main || '')
            : 'Loading…'}
        </span>
        {weather && (
          <span className="city-mini-stats">
            H:{formatTemp(weather.main.temp_max, unit)} L:{formatTemp(weather.main.temp_min, unit)}{' '}
            · {formatSpeed(weather.wind.speed, unit)}
          </span>
        )}
      </div>

      {onRemove && !city.isCurrentLocation && (
        <button
          type="button"
          className="city-remove-btn"
          aria-label={`Remove ${city.name}`}
          title={`Remove ${city.name}`}
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
        >
          ×
        </button>
      )}
    </div>
  );
};

export default Card;
