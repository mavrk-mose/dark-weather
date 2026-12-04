import React, { useEffect, useRef, useState } from 'react';
import { GeoLocation, LocationPermissionState, TemperatureUnit } from '../types';
import { searchLocations } from '../services/weatherApi';
import logoIcon from '../assets/logo.svg';

interface HeaderProps {
  unit: TemperatureUnit;
  onToggleUnit: (unit: TemperatureUnit) => void;
  onSelectLocation: (loc: GeoLocation) => void;
  onUseMyLocation: () => void;
  locationStatus: LocationPermissionState;
  isShowingMyLocation: boolean;
  onRefresh: () => void;
  isRefreshing: boolean;
}

const Header: React.FC<HeaderProps> = ({
  unit,
  onToggleUnit,
  onSelectLocation,
  onUseMyLocation,
  locationStatus,
  isShowingMyLocation,
  onRefresh,
  isRefreshing,
}) => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GeoLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setSearchError(null);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    setSearchError(null);

    const timer = window.setTimeout(async () => {
      try {
        const results = await searchLocations(trimmed, 6);
        if (!cancelled) {
          setSuggestions(results);
          setActiveIndex(-1);
          setOpen(true);
        }
      } catch (err) {
        if (!cancelled) {
          setSuggestions([]);
          setSearchError(err instanceof Error ? err.message : 'Search failed');
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const chooseLocation = (loc: GeoLocation) => {
    onSelectLocation(loc);
    setQuery('');
    setSuggestions([]);
    setOpen(false);
    inputRef.current?.blur();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = activeIndex >= 0 ? suggestions[activeIndex] : suggestions[0];
      if (target) chooseLocation(target);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  const isLocating = locationStatus === 'requesting';

  return (
    <header className="top-bar">
      <div className="brand">
        <img src={logoIcon} alt="" className="brand-logo" width={36} height={36} />
        <div>
          <h1 className="brand-title">
            Dark <span>Weather</span>
          </h1>
        </div>
      </div>

      <div className="search-wrapper" ref={wrapperRef}>
        <div className="search-input-shell">
          <svg
            className="search-icon"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            className="search-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => {
              if (query.trim().length >= 2) setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search any city, region, or country..."
            aria-label="Search for a city"
            aria-expanded={open && (suggestions.length > 0 || searching || !!searchError)}
            aria-autocomplete="list"
            role="combobox"
            autoComplete="off"
          />
          {searching && <span className="search-spinner" aria-hidden="true" />}
          {query && !searching && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => {
                setQuery('');
                setSuggestions([]);
                setOpen(false);
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

        {open && query.trim().length >= 2 && (
          <div className="search-dropdown" role="listbox" aria-label="City suggestions">
            {searching && suggestions.length === 0 && (
              <div className="search-status">Searching cities…</div>
            )}
            {!searching && searchError && (
              <div className="search-status search-status-error">{searchError}</div>
            )}
            {!searching && !searchError && suggestions.length === 0 && (
              <div className="search-status">No cities found for “{query.trim()}”</div>
            )}
            {suggestions.map((loc, idx) => (
              <button
                key={`${loc.lat}-${loc.lon}-${idx}`}
                type="button"
                role="option"
                aria-selected={idx === activeIndex}
                className={`search-option ${idx === activeIndex ? 'is-active' : ''}`}
                onClick={() => chooseLocation(loc)}
              >
                <span className="search-option-name">{loc.name}</span>
                <span className="search-option-meta">
                  {[loc.state, loc.country].filter(Boolean).join(', ')}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="header-actions">
        <button
          type="button"
          className={`icon-action-btn location-btn ${isShowingMyLocation ? 'is-active' : ''}`}
          onClick={onUseMyLocation}
          disabled={isLocating}
          aria-label="Use my current location"
          title="Use my current location"
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={isLocating ? 'spin' : ''}
            aria-hidden="true"
          >
            <polygon points="3 11 22 2 13 21 11 13 3 11" />
          </svg>
          <span className="btn-label">{isLocating ? 'Locating…' : 'My Location'}</span>
        </button>

        <div className="unit-toggle" role="group" aria-label="Temperature unit">
          <button
            type="button"
            className={unit === 'metric' ? 'is-active' : ''}
            onClick={() => onToggleUnit('metric')}
            aria-pressed={unit === 'metric'}
          >
            °C
          </button>
          <button
            type="button"
            className={unit === 'imperial' ? 'is-active' : ''}
            onClick={() => onToggleUnit('imperial')}
            aria-pressed={unit === 'imperial'}
          >
            °F
          </button>
        </div>

        <button
          type="button"
          className="icon-action-btn refresh-btn"
          onClick={onRefresh}
          disabled={isRefreshing}
          aria-label="Refresh weather data"
          title="Refresh weather data"
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={isRefreshing ? 'spin' : ''}
            aria-hidden="true"
          >
            <polyline points="23 4 23 10 17 10" />
            <polyline points="1 20 1 14 7 14" />
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
          </svg>
        </button>
      </div>
    </header>
  );
};

export default Header;
