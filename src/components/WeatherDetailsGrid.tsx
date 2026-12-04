import React from 'react';
import { AirPollutionItem, TemperatureUnit, WeatherData } from '../types';
import {
  calculateDewPointC,
  formatCityTime,
  formatSpeed,
  formatTemp,
  formatVisibility,
  getAqiMeta,
  getDaylightInfo,
  getFeelsLikeNote,
  getHumidityLabel,
  getPressureLabel,
  getWindDirection,
} from '../utilities/weatherHelpers';

import aqiIcon from '../assets/aqi.svg';
import sunriseIcon from '../assets/sunrise.svg';
import sunsetIcon from '../assets/sunset.svg';
import windIcon from '../assets/wind.svg';
import humidityIcon from '../assets/humidity.svg';
import thermometerIcon from '../assets/thermometer.svg';
import barometerIcon from '../assets/barometer.svg';
import mistIcon from '../assets/50d.svg';
import cloudIcon from '../assets/04d.svg';

interface WeatherDetailsGridProps {
  current: WeatherData;
  airQuality: AirPollutionItem | null;
  unit: TemperatureUnit;
}

const WeatherDetailsGrid: React.FC<WeatherDetailsGridProps> = ({
  current,
  airQuality,
  unit,
}) => {
  const dewPointC = calculateDewPointC(current.main.temp, current.main.humidity);
  const visibilityInfo = formatVisibility(current.visibility ?? 10000, unit);
  const windDir = getWindDirection(current.wind.deg ?? 0);
  const nowSec = Math.floor(Date.now() / 1000);
  const daylight = getDaylightInfo(nowSec, current.sys.sunrise, current.sys.sunset);
  const sunriseStr = formatCityTime(current.sys.sunrise, current.timezone, 'time');
  const sunsetStr = formatCityTime(current.sys.sunset, current.timezone, 'time');
  const aqiMeta = airQuality ? getAqiMeta(airQuality.main.aqi) : null;

  // Compute sun dot position on quadratic bezier arc (M 16 64 Q 90 4 164 64)
  const t = daylight.progress;
  const sunX = (1 - t) * (1 - t) * 16 + 2 * (1 - t) * t * 90 + t * t * 164;
  const sunY = (1 - t) * (1 - t) * 64 + 2 * (1 - t) * t * 4 + t * t * 64;

  const rain1h = current.rain?.['1h'];
  const snow1h = current.snow?.['1h'];

  return (
    <section className="details-grid" aria-label="Weather details">
      {/* Air Quality */}
      <article className="glass-panel metric-card metric-card-wide">
        <div className="metric-header">
          <span className="metric-title-group">
            <img src={aqiIcon} alt="" className="metric-icon" width={28} height={28} />
            <span className="metric-label">Air Quality</span>
          </span>
          {aqiMeta && (
            <span className="aqi-badge" style={{ color: aqiMeta.color }}>
              AQI {airQuality?.main.aqi} · {aqiMeta.label}
            </span>
          )}
        </div>
        {airQuality && aqiMeta ? (
          <>
            <p className="metric-desc">{aqiMeta.description}</p>
            <div className="aqi-bar-track" aria-hidden="true">
              <div
                className="aqi-bar-thumb"
                style={{ left: `${aqiMeta.percent}%`, borderColor: aqiMeta.color }}
              />
            </div>
            <div className="pollutant-row">
              <div className="pollutant-chip">
                <span>PM2.5</span>
                <strong>{airQuality.components.pm2_5.toFixed(1)}</strong>
              </div>
              <div className="pollutant-chip">
                <span>PM10</span>
                <strong>{airQuality.components.pm10.toFixed(1)}</strong>
              </div>
              <div className="pollutant-chip">
                <span>O₃</span>
                <strong>{airQuality.components.o3.toFixed(0)}</strong>
              </div>
              <div className="pollutant-chip">
                <span>NO₂</span>
                <strong>{airQuality.components.no2.toFixed(1)}</strong>
              </div>
            </div>
          </>
        ) : (
          <p className="metric-desc">Air quality data is unavailable for this location.</p>
        )}
      </article>

      {/* Sunrise & Sunset */}
      <article className="glass-panel metric-card metric-card-wide">
        <div className="metric-header">
          <span className="metric-title-group">
            <img src={sunriseIcon} alt="" className="metric-icon" width={28} height={28} />
            <span className="metric-label">Sunrise &amp; Sunset</span>
          </span>
          <span className="metric-sub-badge">{daylight.durationLabel}</span>
        </div>
        <div className="sun-arc-wrap">
          <svg viewBox="0 0 180 76" className="sun-arc-svg" aria-hidden="true">
            <line
              x1="8"
              y1="64"
              x2="172"
              y2="64"
              stroke="rgba(255,255,255,0.16)"
              strokeDasharray="3 4"
            />
            <path
              d="M 16 64 Q 90 4 164 64"
              fill="none"
              stroke="rgba(250, 204, 21, 0.35)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {daylight.isDaylight && (
              <>
                <circle cx={sunX} cy={sunY} r="9" fill="rgba(250, 204, 21, 0.25)" />
                <circle cx={sunX} cy={sunY} r="4.8" fill="#facc15" />
              </>
            )}
          </svg>
          <div className="sun-times-row">
            <div className="sun-time-pill">
              <img src={sunriseIcon} alt="" width={24} height={24} />
              <div>
                <span className="sun-time-label">Sunrise</span>
                <strong className="sun-time-value">{sunriseStr}</strong>
              </div>
            </div>
            <div className="sun-time-pill" style={{ textAlign: 'right' }}>
              <div>
                <span className="sun-time-label">Sunset</span>
                <strong className="sun-time-value">{sunsetStr}</strong>
              </div>
              <img src={sunsetIcon} alt="" width={24} height={24} />
            </div>
          </div>
        </div>
      </article>

      {/* Wind */}
      <article className="glass-panel metric-card">
        <div className="metric-header">
          <span className="metric-title-group">
            <img src={windIcon} alt="" className="metric-icon" width={28} height={28} />
            <span className="metric-label">Wind</span>
          </span>
          <span className="metric-sub-badge">{windDir}</span>
        </div>
        <div className="wind-card-body">
          <div>
            <div className="metric-value">{formatSpeed(current.wind.speed, unit)}</div>
            <p className="metric-note">
              {current.wind.gust
                ? `Gusts up to ${formatSpeed(current.wind.gust, unit)}`
                : `Bearing ${current.wind.deg ?? 0}° (${windDir})`}
            </p>
          </div>
          <div className="compass" aria-hidden="true">
            <span className="compass-n">N</span>
            <div
              className="compass-needle"
              style={{ transform: `rotate(${current.wind.deg ?? 0}deg)` }}
            />
          </div>
        </div>
      </article>

      {/* Humidity & Dew Point */}
      <article className="glass-panel metric-card">
        <div className="metric-header">
          <span className="metric-title-group">
            <img src={humidityIcon} alt="" className="metric-icon" width={28} height={28} />
            <span className="metric-label">Humidity</span>
          </span>
          <span className="metric-sub-badge">{getHumidityLabel(current.main.humidity)}</span>
        </div>
        <div className="metric-value">{current.main.humidity}%</div>
        <p className="metric-note">
          Dew point is {formatTemp(dewPointC, unit, true)} right now.
        </p>
      </article>

      {/* Feels Like */}
      <article className="glass-panel metric-card">
        <div className="metric-header">
          <span className="metric-title-group">
            <img src={thermometerIcon} alt="" className="metric-icon" width={28} height={28} />
            <span className="metric-label">Feels Like</span>
          </span>
        </div>
        <div className="metric-value">{formatTemp(current.main.feels_like, unit, true)}</div>
        <p className="metric-note">
          {getFeelsLikeNote(current.main.temp, current.main.feels_like)}
        </p>
      </article>

      {/* Pressure */}
      <article className="glass-panel metric-card">
        <div className="metric-header">
          <span className="metric-title-group">
            <img src={barometerIcon} alt="" className="metric-icon" width={28} height={28} />
            <span className="metric-label">Pressure</span>
          </span>
          <span className="metric-sub-badge">{getPressureLabel(current.main.pressure)}</span>
        </div>
        <div className="metric-value">
          {current.main.pressure} <span className="metric-unit">hPa</span>
        </div>
        <p className="metric-note">
          {current.main.sea_level
            ? `Sea level: ${current.main.sea_level} hPa`
            : 'Standard sea-level average is 1013 hPa.'}
        </p>
      </article>

      {/* Visibility */}
      <article className="glass-panel metric-card">
        <div className="metric-header">
          <span className="metric-title-group">
            <img src={mistIcon} alt="" className="metric-icon" width={28} height={28} />
            <span className="metric-label">Visibility</span>
          </span>
        </div>
        <div className="metric-value">{visibilityInfo.value}</div>
        <p className="metric-note">{visibilityInfo.label}</p>
      </article>

      {/* Cloud Cover & Precipitation */}
      <article className="glass-panel metric-card">
        <div className="metric-header">
          <span className="metric-title-group">
            <img src={cloudIcon} alt="" className="metric-icon" width={28} height={28} />
            <span className="metric-label">Cloud Cover</span>
          </span>
        </div>
        <div className="metric-value">{current.clouds?.all ?? 0}%</div>
        <p className="metric-note">
          {rain1h
            ? `Rain: ${rain1h} mm in the last hour`
            : snow1h
            ? `Snow: ${snow1h} mm in the last hour`
            : 'No measurable precipitation in the last hour.'}
        </p>
      </article>
    </section>
  );
};

export default WeatherDetailsGrid;
