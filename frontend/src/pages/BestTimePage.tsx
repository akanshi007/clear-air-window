import { useAppContext } from '../contexts/AppContext';
import { LocationHeader } from '../components/layout/LocationHeader';
import { BestWindowSection } from '../components/recommendations/BestWindowSection';
import { ErrorBanner, LoadingSkeleton } from '../components/StatusStates';

export function BestTimePage() {
  const {
    recommendations,
    forecast,
    meta,
    duration,
    setDuration,
    loading,
    error,
    refresh,
  } = useAppContext();

  return (
    <div className="space-y-8">
      <LocationHeader />
      {loading && <LoadingSkeleton />}
      {!loading && error && <ErrorBanner message={error} onRetry={() => void refresh()} />}
      {!loading && !error && (
        <BestWindowSection
          data={recommendations}
          hourly={forecast?.hourly ?? []}
          meta={meta}
          duration={duration}
          onDurationChange={setDuration}
        />
      )}
    </div>
  );
}
