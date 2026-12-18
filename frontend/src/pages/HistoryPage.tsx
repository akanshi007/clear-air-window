import { useAppContext } from '../contexts/AppContext';
import { HistoricalTrendsSection } from '../components/analytics/HistoricalTrendsSection';
import { LocationHeader } from '../components/layout/LocationHeader';

export function HistoryPage() {
  const { selectedLocation } = useAppContext();

  return (
    <div className="space-y-8">
      <LocationHeader />
      <HistoricalTrendsSection location={selectedLocation} showHourlyDetail />
    </div>
  );
}
