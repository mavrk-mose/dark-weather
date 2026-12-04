import React, { useMemo, useState } from 'react';
import { SavedCity, TemperatureUnit, WeatherData } from '../types';
import Card from './Card';

type SortOption = 'default' | 'hottest' | 'coldest' | 'humid';
type ConditionFilter = 'all' | 'clear' | 'clouds' | 'rain' | 'other';

interface SavedCitiesPanelProps {
  cities: SavedCity[];
  weatherByCityId: Record<string, WeatherData>;
  activeCityId: string | null;
  unit: TemperatureUnit;
  onSelectCity: (city: SavedCity) => void;
  onRemoveCity: (cityId: string) => void;
}

const SavedCitiesPanel: React.FC<SavedCitiesPanelProps> = ({
  cities,
  weatherByCityId,
  activeCityId,
  unit,
  onSelectCity,
  onRemoveCity,
}) => {
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [conditionFilter, setConditionFilter] = useState<ConditionFilter>('all');

  const filteredAndSorted = useMemo(() => {
    const filtered = cities.filter((city) => {
      if (conditionFilter === 'all') return true;
      const w = weatherByCityId[city.id];
      if (!w) return true;
      const main = (w.weather[0]?.main || '').toLowerCase();
      if (conditionFilter === 'clear') return main.includes('clear');
      if (conditionFilter === 'clouds') return main.includes('cloud');
      if (conditionFilter === 'rain') return main.includes('rain') || main.includes('drizzle');
      return (
        !main.includes('clear') &&
        !main.includes('cloud') &&
        !main.includes('rain') &&
        !main.includes('drizzle')
      );
    });

    if (sortBy === 'default') return filtered;

    return [...filtered].sort((a, b) => {
      const wa = weatherByCityId[a.id];
      const wb = weatherByCityId[b.id];
      if (!wa && !wb) return 0;
      if (!wa) return 1;
      if (!wb) return -1;

      if (sortBy === 'hottest') return wb.main.temp - wa.main.temp;
      if (sortBy === 'coldest') return wa.main.temp - wb.main.temp;
      return wb.main.humidity - wa.main.humidity;
    });
  }, [cities, weatherByCityId, sortBy, conditionFilter]);

  return (
    <aside className="glass-panel saved-panel" aria-label="Saved cities">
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
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
          Saved Cities
        </h3>
        <span className="section-subtitle">{cities.length} tracked</span>
      </div>

      <div className="saved-controls">
        <label className="control-select-wrap">
          <span className="sr-only">Sort saved cities</span>
          <select
            className="control-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort cities"
          >
            <option value="default">Sort: Default</option>
            <option value="hottest">Sort: Hottest</option>
            <option value="coldest">Sort: Coldest</option>
            <option value="humid">Sort: Most Humid</option>
          </select>
        </label>

        <label className="control-select-wrap">
          <span className="sr-only">Filter by weather condition</span>
          <select
            className="control-select"
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value as ConditionFilter)}
            aria-label="Filter cities by condition"
          >
            <option value="all">Weather: All</option>
            <option value="clear">Clear</option>
            <option value="clouds">Cloudy</option>
            <option value="rain">Rainy</option>
            <option value="other">Storm / Snow / Mist</option>
          </select>
        </label>
      </div>

      <div className="saved-list">
        {filteredAndSorted.length === 0 ? (
          <p className="saved-empty">
            No saved cities match that filter. Try clearing the filter or searching for a new city.
          </p>
        ) : (
          filteredAndSorted.map((city) => (
            <Card
              key={city.id}
              city={city}
              weather={weatherByCityId[city.id]}
              unit={unit}
              isActive={city.id === activeCityId}
              onSelect={() => onSelectCity(city)}
              onRemove={cities.length > 1 ? () => onRemoveCity(city.id) : undefined}
            />
          ))
        )}
      </div>
    </aside>
  );
};

export default SavedCitiesPanel;
