import { createContext, ReactNode, useMemo } from 'react';
import { useForm, FormProvider, UseFormReturn } from 'react-hook-form';
import { IncidentFormValues, useSubmitReport } from '@/modules/ReportComposer';
import { useRouter } from '@/libs/router';

interface IncidentContextType {
  form: UseFormReturn<IncidentFormValues>;
  onSubmit: (data: IncidentFormValues) => void;
  isPending: boolean;
  isUploading: boolean;
}

export const IncidentContext = createContext<IncidentContextType | undefined>(undefined);

export const IncidentProvider = ({ children }: { children: ReactNode }) => {
  const router = useRouter();

  const form = useForm<IncidentFormValues>({
    defaultValues: {
      title: '',
      description: '',
      latitude: undefined,
      longitude: undefined,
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
