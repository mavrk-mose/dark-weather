import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  GeoLocation,
  SavedCity,
  TemperatureUnit,
  WeatherBundle,
  WeatherData,
} from './types';
import { fetchWeatherBundle, getCurrentWeatherByCoords } from './services/weatherApi';
import {
  getWeatherThemeClass,
  groupForecastByDay,
  makeCityId,
} from './utilities/weatherHelpers';
import { useGeolocation } from './hooks/useGeolocation';
import Header from './components/Header';
import CurrentWeatherHero from './components/CurrentWeatherHero';
import HourlyForecast from './components/HourlyForecast';
import DailyForecast from './components/DailyForecast';
import WeatherDetailsGrid from './components/WeatherDetailsGrid';
import SavedCitiesPanel from './components/SavedCitiesPanel';
import loadingIcon from './assets/loading.svg';

const STORAGE_UNIT_KEY = 'dark-weather:unit';
const STORAGE_CITIES_KEY = 'dark-weather:saved-cities';

const DEFAULT_CITIES: SavedCity[] = [
  { id: '-6.79,39.21', name: 'Dar es Salaam', country: 'TZ', lat: -6.7924, lon: 39.2083 },
  { id: '-3.39,36.68', name: 'Arusha', country: 'TZ', lat: -3.3869, lon: 36.683 },
  { id: '-7.77,35.69', name: 'Iringa', country: 'TZ', lat: -7.77, lon: 35.69 },
  { id: '51.51,-0.13', name: 'London', country: 'GB', lat: 51.5074, lon: -0.1278 },
  { id: '40.71,-74.01', name: 'New York', state: 'New York', country: 'US', lat: 40.7128, lon: -74.006 },
];

function loadSavedUnit(): TemperatureUnit {
  try {
    const saved = localStorage.getItem(STORAGE_UNIT_KEY);
    return saved === 'imperial' ? 'imperial' : 'metric';
  } catch {
    return 'metric';
  }
}

function loadSavedCities(): SavedCity[] {
  try {
    const raw = localStorage.getItem(STORAGE_CITIES_KEY);
    if (!raw) return DEFAULT_CITIES;
    const parsed = JSON.parse(raw) as SavedCity[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CITIES;
  } catch {
    return DEFAULT_CITIES;
  }
}

function App() {
  const [unit, setUnit] = useState<TemperatureUnit>(loadSavedUnit);
  const [savedCities, setSavedCities] = useState<SavedCity[]>(loadSavedCities);
  const [weatherByCityId, setWeatherByCityId] = useState<Record<string, WeatherData>>({});

  const [bundle, setBundle] = useState<WeatherBundle | null>(null);
  const [activeCityId, setActiveCityId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(false);

  const activeRequestIdRef = useRef(0);
  const { status: locationStatus, error: locationError, requestLocation } = useGeolocation();

  // Persist preferences
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_UNIT_KEY, unit);
    } catch {
      // Ignore storage quota errors
    }
  }, [unit]);

  useEffect(() => {
    try {
      const toPersist = savedCities.filter((c) => !c.isCurrentLocation);
      localStorage.setItem(STORAGE_CITIES_KEY, JSON.stringify(toPersist));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedCities]);

  const loadCityWeather = useCallback(
    async (
      params: {
        lat: number;
        lon: number;
        name?: string;
        state?: string;
        country?: string;
        isCurrentLocation?: boolean;
      },
      options?: { silent?: boolean }
    ) => {
      const reqId = ++activeRequestIdRef.current;
      if (options?.silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const nextBundle = await fetchWeatherBundle(params);
        if (reqId !== activeRequestIdRef.current) return;

        const cityId = makeCityId(nextBundle.current.coord.lat, nextBundle.current.coord.lon);
        setBundle(nextBundle);
        setActiveCityId(cityId);
        setWeatherByCityId((prev) => ({ ...prev, [cityId]: nextBundle.current }));

        // If this is the user's live location, pin it at the top of the sidebar list
        if (nextBundle.isCurrentLocation) {
          setSavedCities((prev) => {
            const withoutOldCurrent = prev.filter((c) => !c.isCurrentLocation && c.id !== cityId);
            const currentEntry: SavedCity = {
              id: cityId,
              name: nextBundle.locationLabel,
              state: nextBundle.state,
              country: nextBundle.country,
              lat: nextBundle.current.coord.lat,
              lon: nextBundle.current.coord.lon,
              isCurrentLocation: true,
            };
            return [currentEntry, ...withoutOldCurrent];
          });
        }
      } catch (err) {
        if (reqId !== activeRequestIdRef.current) return;
        setError(err instanceof Error ? err.message : 'Unable to load weather data.');
      } finally {
        if (reqId === activeRequestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    []
  );

  // Request user's geolocation on initial load; fall back to first saved city if denied/unavailable
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const coords = await requestLocation();
      if (!mounted) return;
      if (coords) {
        await loadCityWeather({
          lat: coords.lat,
          lon: coords.lon,
          isCurrentLocation: true,
        });
      } else {
        const fallback = savedCities[0] || DEFAULT_CITIES[0];
        await loadCityWeather({
          lat: fallback.lat,
          lon: fallback.lon,
          name: fallback.name,
          state: fallback.state,
          country: fallback.country,
          isCurrentLocation: false,
        });
      }
    };
    init();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch mini-card current weather for saved cities that don't have fresh data yet
  useEffect(() => {
    const missing = savedCities.filter((c) => !weatherByCityId[c.id]);
    if (missing.length === 0) return;

    let cancelled = false;
    Promise.allSettled(
      missing.map(async (city) => {
        const data = await getCurrentWeatherByCoords(city.lat, city.lon);
        return { id: city.id, data };
      })
    ).then((results) => {
      if (cancelled) return;
      const updates: Record<string, WeatherData> = {};
      for (const res of results) {
        if (res.status === 'fulfilled') {
          updates[res.value.id] = res.value.data;
        }
      }
      if (Object.keys(updates).length > 0) {
        setWeatherByCityId((prev) => ({ ...prev, ...updates }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [savedCities, weatherByCityId]);

  const handleUseMyLocation = useCallback(async () => {
    setBannerDismissed(false);
    const coords = await requestLocation();
    if (coords) {
      await loadCityWeather({
        lat: coords.lat,
        lon: coords.lon,
        isCurrentLocation: true,
      });
    }
  }, [requestLocation, loadCityWeather]);

  const handleSelectSearchLocation = useCallback(
    (loc: GeoLocation) => {
      loadCityWeather({
        lat: loc.lat,
        lon: loc.lon,
        name: loc.name,
        state: loc.state,
        country: loc.country,
        isCurrentLocation: false,
      });
    },
    [loadCityWeather]
  );

  const handleSelectSavedCity = useCallback(
    (city: SavedCity) => {
      loadCityWeather({
        lat: city.lat,
        lon: city.lon,
        name: city.name,
        state: city.state,
        country: city.country,
        isCurrentLocation: !!city.isCurrentLocation,
      });
    },
    [loadCityWeather]
  );

  const handleRefresh = useCallback(() => {
    if (!bundle) {
      handleUseMyLocation();
      return;
    }
    loadCityWeather(
      {
        lat: bundle.current.coord.lat,
        lon: bundle.current.coord.lon,
        name: bundle.locationLabel,
        state: bundle.state,
        country: bundle.country,
        isCurrentLocation: bundle.isCurrentLocation,
      },
      { silent: true }
    );
  }, [bundle, handleUseMyLocation, loadCityWeather]);

  const isCurrentCitySaved = useMemo(() => {
    if (!activeCityId) return false;
    return savedCities.some((c) => c.id === activeCityId);
  }, [activeCityId, savedCities]);

  const handleToggleSaveCurrent = useCallback(() => {
    if (!bundle || !activeCityId) return;
    setSavedCities((prev) => {
      if (prev.some((c) => c.id === activeCityId)) {
        return prev.filter((c) => c.id !== activeCityId);
      }
      const next: SavedCity = {
        id: activeCityId,
        name: bundle.locationLabel,
        state: bundle.state,
        country: bundle.country,
        lat: bundle.current.coord.lat,
        lon: bundle.current.coord.lon,
        isCurrentLocation: bundle.isCurrentLocation,
      };
      return [next, ...prev];
    });
  }, [bundle, activeCityId]);

  const handleRemoveCity = useCallback((cityId: string) => {
    setSavedCities((prev) => prev.filter((c) => c.id !== cityId));
  }, []);

  const dailyForecast = useMemo(() => {
    if (!bundle?.forecast?.list) return [];
    return groupForecastByDay(bundle.forecast.list, bundle.current.timezone);
  }, [bundle]);

  const themeClass = getWeatherThemeClass(
    bundle?.current.weather[0]?.icon,
    bundle?.current.weather[0]?.main
  );

  const showLocationBanner =
    !bannerDismissed &&
    (locationStatus === 'denied' || locationStatus === 'unavailable') &&
    !!locationError;

  return (
    <div className={`app-shell ${themeClass}`}>
      <div className="app-backdrop" aria-hidden="true" />
      <div className="app-container">
        <Header
          unit={unit}
          onToggleUnit={setUnit}
          onSelectLocation={handleSelectSearchLocation}
          onUseMyLocation={handleUseMyLocation}
          locationStatus={locationStatus}
          isShowingMyLocation={!!bundle?.isCurrentLocation}
          onRefresh={handleRefresh}
          isRefreshing={refreshing}
        />

        {showLocationBanner && (
          <div className="status-banner banner-info" role="status" aria-live="polite">
            <div className="banner-content">
              <strong>Location access is off.</strong>{' '}
              <span>{locationError}</span>
            </div>
            <div className="banner-actions">
              <button type="button" className="banner-btn" onClick={handleUseMyLocation}>
                Try Again
              </button>
              <button
                type="button"
                className="banner-dismiss"
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss notice"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="status-banner banner-error" role="alert">
            <div className="banner-content">
              <strong>Could not load weather.</strong> <span>{error}</span>
            </div>
            <div className="banner-actions">
              <button type="button" className="banner-btn" onClick={handleRefresh}>
                Retry
              </button>
            </div>
          </div>
        )}

        <main className="dashboard-grid">
          <div className="dashboard-primary">
            {loading && !bundle ? (
              <div className="glass-panel loading-panel" aria-live="polite">
                <img src={loadingIcon} alt="" className="loading-svg" width={96} height={96} />
                <p>
                  {locationStatus === 'requesting'
                    ? 'Waiting for your location permission…'
                    : 'Loading weather forecast…'}
                </p>
              </div>
            ) : bundle ? (
              <>
                <CurrentWeatherHero
                  bundle={bundle}
                  unit={unit}
                  isSaved={isCurrentCitySaved}
                  onToggleSave={handleToggleSaveCurrent}
                />

                {bundle.forecast && bundle.forecast.list.length > 0 && (
                  <HourlyForecast
                    current={bundle.current}
                    items={bundle.forecast.list}
                    timezoneOffset={bundle.current.timezone}
                    unit={unit}
                  />
                )}

                {dailyForecast.length > 0 && (
                  <DailyForecast
                    days={dailyForecast}
                    timezoneOffset={bundle.current.timezone}
                    unit={unit}
                  />
                )}

                <WeatherDetailsGrid
                  current={bundle.current}
                  airQuality={bundle.airQuality}
                  unit={unit}
                />
              </>
            ) : null}
          </div>

          <div className="dashboard-sidebar">
            <SavedCitiesPanel
              cities={savedCities}
              weatherByCityId={weatherByCityId}
              activeCityId={activeCityId}
              unit={unit}
              onSelectCity={handleSelectSavedCity}
              onRemoveCity={handleRemoveCity}
            />
          </div>
        </main>

        <footer className="app-footer">
          <span>Dark Weather · Powered by OpenWeatherMap</span>
          <span>Live local times, 5-day forecast &amp; air quality</span>
        </footer>
      </div>
    </div>
  );
}

export default App;
