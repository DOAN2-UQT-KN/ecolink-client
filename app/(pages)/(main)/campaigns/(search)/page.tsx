import { CampaignList } from './_components/CampaignList';
import { SearchFilter } from './_components/SearchFilter';
import { CampaignSearchProvider } from './_context/CampaignSearchContext';

function CampaignsSearchPage() {
  return (
    <CampaignSearchProvider>
      <div className="max-w-7xl mx-auto w-full relative">
        <div className="flex flex-col gap-6 w-full">
          <SearchFilter />

          <div className="min-w-0 flex-1 w-full">
            <CampaignList />
          </div>
        </div>
      </div>
    </CampaignSearchProvider>
  );
}

export default CampaignsSearchPage;
