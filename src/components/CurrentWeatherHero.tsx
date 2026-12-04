import React from 'react';
import { TemperatureUnit, WeatherBundle } from '../types';
import {
  capitalizeWords,
  formatCityTime,
  formatSpeed,
  formatTemp,
  getWeatherIcon,
} from '../utilities/weatherHelpers';

interface CurrentWeatherHeroProps {
  bundle: WeatherBundle;
  unit: TemperatureUnit;
  isSaved: boolean;
  onToggleSave: () => void;
}

const CurrentWeatherHero: React.FC<CurrentWeatherHeroProps> = ({
  bundle,
  unit,
  isSaved,
  onToggleSave,
}) => {
  const { current, locationLabel, state, country, isCurrentLocation, fetchedAt } = bundle;
  const condition = current.weather[0];
  const iconSrc = getWeatherIcon(condition?.icon);
  const nowSec = Math.floor(Date.now() / 1000);
  const localTimeStr = formatCityTime(nowSec, current.timezone, 'full');
  const updatedStr = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(fetchedAt));

  const subtitle = [state, country].filter(Boolean).join(', ');

  return (
    <section className="glass-panel hero-card" aria-label="Current weather">
      <div className="hero-top">
        <div className="hero-location-block">
          <div className="hero-badges">
            {isCurrentLocation && (
              <span className="pill-badge pill-location">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <polygon points="3 11 22 2 13 21 11 13 3 11" />
                </svg>
                My Location
              </span>
            )}
            <span className="hero-updated">Updated {updatedStr}</span>
          </div>
          <h2 className="hero-city">{locationLabel}</h2>
          {subtitle && <p className="hero-region">{subtitle}</p>}
          <p className="hero-localtime">{localTimeStr}</p>
        </div>

        <button
          type="button"
          className={`save-city-btn ${isSaved ? 'is-saved' : ''}`}
          onClick={onToggleSave}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Remove ${locationLabel} from saved cities` : `Save ${locationLabel}`}
          title={isSaved ? 'Saved city' : 'Save city'}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill={isSaved ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
          <span>{isSaved ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      <div className="hero-main">
        <div className="hero-temp-group">
          <img
            src={iconSrc}
            alt={condition?.description || 'Weather condition'}
            className="hero-weather-icon"
          />
          <div>
            <div className="hero-temp">{formatTemp(current.main.temp, unit, true)}</div>
            <p className="hero-condition">
              {capitalizeWords(condition?.description || condition?.main || 'Clear')}
            </p>
          </div>
        </div>

        <div className="hero-quick-stats">
          <div className="quick-stat">
            <span className="quick-stat-label">Feels like</span>
            <span className="quick-stat-value">
              {formatTemp(current.main.feels_like, unit, true)}
            </span>
          </div>
          <div className="quick-stat">
            <span className="quick-stat-label">High / Low</span>
            <span className="quick-stat-value">
              {formatTemp(current.main.temp_max, unit)} / {formatTemp(current.main.temp_min, unit)}
            </span>
          </div>
          <div className="quick-stat">
            <span className="quick-stat-label">Wind</span>
            <span className="quick-stat-value">{formatSpeed(current.wind.speed, unit)}</span>
          </div>
          <div className="quick-stat">
            <span className="quick-stat-label">Humidity</span>
            <span className="quick-stat-value">{current.main.humidity}%</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CurrentWeatherHero;
