import { useRef, useState, type ChangeEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useCreateCapture } from '@/apis/incident/createCapture';
import { compressImage } from '@/libs/compressImage';
import showMessage, { MessageLevel, MessageType } from '@/utils/showMessage';
import { type IncidentFormValues, type IncidentImage, MAX_INCIDENT_IMAGES } from '../services/reportForm.service';

/**
 * The report's photos: "Take photo" asks the server for a live-capture session first, so the photo
 * that comes back is marked live; library photos are plain. Compresses and caps at 10.
 */
export function useReportImages(form: UseFormReturn<IncidentFormValues>) {
  const { t } = useTranslation();
  const images = form.watch('images') || [];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [compressing, setCompressing] = useState(false);
  const { mutateAsync: createCapture } = useCreateCapture();
  // Session requested when "Take photo" is pressed, used by the photo that comes back.
  const capturePromiseRef = useRef<Promise<IncidentImage['capture'] | undefined> | null>(null);

  const openCamera = () => {
    capturePromiseRef.current = createCapture()
      .then((res) => ({ id: res.data.capture_id, expiresAt: res.data.expires_at, upload: res.data.upload }))
      .catch(() => {
        showMessage({
          type: MessageType.Toast,
          level: MessageLevel.Info,
          title: t('Live capture is unavailable, the photo will be added as a library photo'),
        });
        return undefined;
      });
    cameraInputRef.current?.click();
  };

  const openLibrary = () => fileInputRef.current?.click();

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remainingSlots = MAX_INCIDENT_IMAGES - images.length;
    if (remainingSlots <= 0) {
      showMessage({ type: MessageType.Toast, level: MessageLevel.Error, title: t('Maximum 10 images allowed.') });
      return;
    }

    const filesToProcess = Array.from(files).slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      showMessage({
        type: MessageType.Toast,
        level: MessageLevel.Warning,
        title: t('Only {{count}} images were added because of the limit.', { count: remainingSlots }),
      });
    }

    setCompressing(true);
    try {
      const compressed = await Promise.all(filesToProcess.map((file) => compressImage(file)));
      // A session is single-use: only the first photo from the camera input gets it.
      const fromCamera = e.target === cameraInputRef.current;
      const capture = fromCamera ? await capturePromiseRef.current : undefined;
      capturePromiseRef.current = null;
      const newImages: IncidentImage[] = compressed.map((source, i) =>
        i === 0 && capture ? { source, capture } : { source },
      );
      form.setValue('images', [...images, ...newImages], { shouldDirty: true, shouldValidate: true });
    } catch (error) {
      console.error('Error compressing files:', error);
      showMessage({ type: MessageType.Toast, level: MessageLevel.Error, title: t('Failed to compress some images.') });
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  };

  const removeImage = (index: number) =>
    form.setValue(
      'images',
      images.filter((_, i) => i !== index),
      { shouldDirty: true, shouldValidate: true },
    );

  const clearAll = () => form.setValue('images', [], { shouldDirty: true, shouldValidate: true });

  return {
    images,
    compressing,
    fileInputRef,
    cameraInputRef,
    openCamera,
    openLibrary,
    handleFileChange,
    removeImage,
    clearAll,
  };
}
