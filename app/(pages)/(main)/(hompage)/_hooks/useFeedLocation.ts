import type { FeedOrigin } from '@/apis/feed/models/feed';
import { useGeoPosition } from '@/hooks/useGeoPosition';
import useAuthStore from '@/stores/useAuthStore';

export interface FeedLocation {
  /** False while the GPS answer is pending: the feed waits so it does not load twice. */
  ready: boolean;
  lat?: number;
  lng?: number;
  origin: FeedOrigin;
}

/** Where the feed is centred: GPS when allowed, else the home location of the profile, else none (FR-015). */
export function useFeedLocation(): FeedLocation {
  const { position, status } = useGeoPosition({ requestOnMount: true });
  const user = useAuthStore((s) => s.user);
  if (status === 'idle' || status === 'pending') return { ready: false, origin: 'home' };
  if (position) return { ready: true, lat: position.lat, lng: position.lng, origin: 'gps' };
  if (user?.latitude != null && user?.longitude != null) {
    return { ready: true, lat: user.latitude, lng: user.longitude, origin: 'home' };
  }
  return { ready: true, origin: 'home' };
}
