import { memo } from 'react';
import { IncidentSearchProvider } from './_context/IncidentSearchContext';
import { SearchSidebar } from './_components/SearchSidebar';
import { IncidentList } from './_components/IncidentList';

const IncidentSearchPage = memo(function IncidentSearchPage() {
  return (
    <IncidentSearchProvider>
      <div className="max-w-7xl mx-auto w-full relative">
        <div className="flex flex-col gap-6 w-full">
          {/* Horizontal filter bar above the results */}
          <SearchSidebar />

          {/* Search results, full width */}
          <div className="min-w-0 flex-1 w-full">
            <IncidentList />
          </div>
        </div>
      </div>
    </IncidentSearchProvider>
  );
});

export default IncidentSearchPage;
