import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Extract Omada redirect query parameters from the URL
 * Omada controller redirects to: portal_url?clientMac=XX&apMac=XX&ssidName=XX&t=XX&radioId=XX&site=XX
 */
export function useOmadaParams() {
  const [searchParams] = useSearchParams();

  return useMemo(() => ({
    clientMac: searchParams.get('clientMac') || '',
    apMac: searchParams.get('apMac') || searchParams.get('gatewayMac') || '',
    ssidName: searchParams.get('ssidName') || searchParams.get('ssid') || '',
    radioId: searchParams.get('radioId') || '',
    site: searchParams.get('site') || '',
    redirectUrl: searchParams.get('redirectUrl') || searchParams.get('url') || '',
    t: searchParams.get('t') || '',
  }), [searchParams]);
}
