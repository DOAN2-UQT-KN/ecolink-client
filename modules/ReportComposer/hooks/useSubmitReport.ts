import { useCallback, useRef, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useCreateReport } from '@/apis/incident/createReport';
import type { ICreateReportImage, ICreateReportRequest } from '@/apis/incident/models/createReport';
import type { QueryError } from '@/hooks/reactQuery';
import { apiErrorMessage } from '@/constants/apiErrorMessages';
import { uploadWithCapture } from '@/libs/cloudinary';
import { queryClient } from '@/libs/queryClient';
import showMessage, { MessageLevel, MessageType } from '@/utils/showMessage';
import {
  type IncidentFormValues,
  type IncidentImage,
  mapValidationPath,
  transformToApiData,
} from '../services/reportForm.service';

/** Extra fields the report gate puts on its error body (specs/006 contracts, research R1). */
type CreateReportError = QueryError & {
  retry_after?: string;
  errors?: { path?: string; msg?: string }[];
};

/** Upload one image unless it is already a URL (kept from an earlier attempt). */
async function uploadImage(image: IncidentImage): Promise<{ image: IncidentImage; payload: ICreateReportImage }> {
  const { source, capture } = image;
  if (typeof source === 'string' && !source.startsWith('data:')) {
    return { image, payload: capture ? { url: source, capture_id: capture.id } : { url: source } };
  }
  const { url, captureId } = await uploadWithCapture(source, capture);
  return captureId
    ? { image: { source: url, capture }, payload: { url, capture_id: captureId } }
    : { image: { source: url }, payload: { url } };
}

/**
 * Uploads the photos and creates the report, with the server's checks (service area, 5 a day,
 * duplicates, field errors) mapped onto the form. Shared by the create page and the feed's sheet.
 * `addressFieldId` is scrolled to when the point is outside the service area.
 */
export function useSubmitReport(
  form: UseFormReturn<IncidentFormValues>,
  {
    onCreated,
    addressFieldId,
    riskCell,
  }: {
    onCreated: (reportId: string | undefined) => void;
    addressFieldId?: string;
    /** The risk cell whose prompt led here (UC01); only links the report to it. */
    riskCell?: ICreateReportRequest['risk_cell'];
  },
) {
  const { t, i18n } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);
  // One key per form fill: every retry reuses it so the server creates a single report.
  const idempotencyKeyRef = useRef(crypto.randomUUID());

  const handleCreateError = useCallback(
    (error: CreateReportError) => {
      const message = apiErrorMessage(error, t) ?? error.message;
      switch (error.code) {
        case 'REPORT_OUT_OF_SERVICE_AREA':
          form.setError('latitude', { type: error.code, message });
          if (addressFieldId) {
            document.getElementById(addressFieldId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
          return;
        case 'REPORT_RATE_LIMITED': {
          const retryAt = error.retry_after ? new Date(error.retry_after) : null;
          const when =
            retryAt && !Number.isNaN(retryAt.getTime())
              ? new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short', timeStyle: 'short' }).format(retryAt)
              : null;
          form.setError('root.server', {
            type: error.code,
            message: when ? `${message}. ${t('You can send again at {{time}}', { time: when })}` : message,
          });
          return;
        }
        case 'VALIDATION_ERROR': {
          const unmapped: string[] = [];
          for (const item of error.errors ?? []) {
            const field = mapValidationPath(item.path);
            if (field) form.setError(field, { type: 'server', message: item.msg });
            else if (item.msg) unmapped.push(item.msg);
          }
          if (unmapped.length > 0 || !error.errors?.length) {
            form.setError('root.server', { type: error.code, message: unmapped.join('. ') || message });
          }
          return;
        }
        default:
          showMessage({ type: MessageType.Toast, level: MessageLevel.Error, title: message || t('Something went wrong') });
      }
    },
    [addressFieldId, form, i18n.language, t],
  );

  const { mutate: createIncident, isPending } = useCreateReport({
    silentError: true,
    onSuccess: (res) => {
      form.reset();
      idempotencyKeyRef.current = crypto.randomUUID();
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      queryClient.invalidateQueries({ queryKey: ['all-reports'] });
      queryClient.invalidateQueries({ queryKey: ['my-reports'] });
      onCreated(res?.data?.report?.id);
    },
    onError: (error) => handleCreateError(error as CreateReportError),
  });

  const onSubmit = useCallback(
    async (data: IncidentFormValues) => {
      form.clearErrors('root.server');
      let uploaded: Awaited<ReturnType<typeof uploadImage>>[];
      try {
        setIsUploading(true);
        uploaded = await Promise.all(data.images.map(uploadImage));
      } catch {
        showMessage({ type: MessageType.Toast, level: MessageLevel.Error, title: t('Failed to upload images') });
        return;
      } finally {
        setIsUploading(false);
      }
      // Keep the URLs in the form so a retry after a network error does not upload again.
      form.setValue('images', uploaded.map((u) => u.image));
      createIncident({
        data: { ...transformToApiData(data, uploaded.map((u) => u.payload)), risk_cell: riskCell },
        idempotencyKey: idempotencyKeyRef.current,
      });
    },
    [createIncident, form, riskCell, t],
  );

  return { onSubmit, isPending, isUploading };
}
