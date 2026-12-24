import { createContext, ReactNode, useMemo, useState } from 'react';
import { useForm, FormProvider, UseFormReturn } from 'react-hook-form';
import { IncidentFormValues, useSubmitReport } from '@/modules/ReportComposer';
import { useRouter, useSearchParams } from '@/libs/router';

interface IncidentContextType {
  form: UseFormReturn<IncidentFormValues>;
  onSubmit: (data: IncidentFormValues) => void;
  isPending: boolean;
  isUploading: boolean;
}

export const IncidentContext = createContext<IncidentContextType | undefined>(undefined);

/** `?lat&lng&risk_cell&risk_version` from a risk-map prompt ("There is trash"): start at that cell. */
function readRiskPrefill(params: URLSearchParams) {
  const lat = Number(params.get('lat'));
  const lng = Number(params.get('lng'));
  const hasPosition = params.has('lat') && params.has('lng') && Number.isFinite(lat) && Number.isFinite(lng);
  const cellKey = params.get('risk_cell');
  const version = params.get('risk_version');
  return {
    position: hasPosition ? { lat, lng } : null,
    riskCell: hasPosition && cellKey && version ? { cell_key: cellKey, version } : undefined,
  };
}

export const IncidentProvider = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Read once: the form keeps its own state after the first render.
  const [prefill] = useState(() => readRiskPrefill(searchParams));

  const form = useForm<IncidentFormValues>({
    defaultValues: {
      title: '',
      description: '',
      latitude: prefill.position?.lat,
      longitude: prefill.position?.lng,
      detailAddress: '',
      category: '',
      wasteTypes: [],
      condition: '',
      severityLevel: 1,
      images: [],
    },
  });

  const { onSubmit, isPending, isUploading } = useSubmitReport(form, {
    addressFieldId: 'incident-address',
    riskCell: prefill.riskCell,
    onCreated: (id) => router.push(id ? `/incidents/${id}` : '/incidents/me'),
  });

  const contextValue = useMemo(
    () => ({ form, onSubmit, isPending, isUploading }),
    [form, onSubmit, isPending, isUploading],
  );

  return (
    <IncidentContext.Provider value={contextValue}>
      <FormProvider {...form}>{children}</FormProvider>
    </IncidentContext.Provider>
  );
};
