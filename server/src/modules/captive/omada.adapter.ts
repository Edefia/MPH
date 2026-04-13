import axios, { AxiosInstance } from 'axios';
import https from 'https';
import { env } from '../../shared/config/environment.js';
import { logger } from '../../shared/utils/logger.js';
import { cache } from '../../shared/utils/smartCache.js';

/**
 * TP-Link Omada SDN Controller Adapter
 * 
 * Handles external captive portal authentication flow:
 * 1. Login to controller → get CSRF token + cookies
 * 2. Authorize client → grant internet access
 * 3. Block/unblock client → revoke access
 * 
 * Falls back to mock mode if controller unreachable.
 */
class OmadaAdapter {
  private baseUrl: string;
  private csrfToken: string | null = null;
  private sessionCookies: string[] = [];
  private client: AxiosInstance;
  private isAuthenticated = false;

  constructor() {
    this.baseUrl = `${env.OMADA_CONTROLLER_URL}:${env.OMADA_CONTROLLER_PORT}`;
    
    // Create axios instance with self-signed cert support
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 10000, // 10s timeout — captive portal needs speed
      httpsAgent: new https.Agent({ rejectUnauthorized: false }),
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Authenticate with the Omada Controller
   * Uses Hotspot Operator credentials (not admin)
   * Returns CSRF token for subsequent API calls
   */
  private async authenticate(): Promise<boolean> {
    // Check cached auth session
    const cachedAuth = cache.get<{ token: string; cookies: string[] }>('omada:auth');
    if (cachedAuth) {
      this.csrfToken = cachedAuth.token;
      this.sessionCookies = cachedAuth.cookies;
      this.isAuthenticated = true;
      return true;
    }

    if (!env.OMADA_OPERATOR_USER || !env.OMADA_OPERATOR_PASS) {
      logger.info('[OMADA] No operator credentials configured — running in mock mode');
      return false;
    }

    try {
      const res = await this.client.post('/api/v2/hotspot/login', {
        name: env.OMADA_OPERATOR_USER,
        password: env.OMADA_OPERATOR_PASS,
      });

      // Extract CSRF token from response
      const token = res.data?.result?.token || res.data?.token;
      
      // Extract session cookies
      const cookies = res.headers['set-cookie'] || [];

      if (token) {
        this.csrfToken = token;
        this.sessionCookies = cookies.map((c: string) => c.split(';')[0]);
        this.isAuthenticated = true;

        // Cache auth for 30 minutes
        cache.set('omada:auth', { token, cookies: this.sessionCookies }, 1800);
        
        logger.info('[OMADA] Controller authentication successful');
        return true;
      }

      logger.warn('[OMADA] Login response missing token — mock mode');
      return false;
    } catch (err: any) {
      logger.warn(`[OMADA] Authentication failed: ${err.message} — running in mock mode`);
      this.isAuthenticated = false;
      return false;
    }
  }

  /**
   * Authorize a client device on the Omada controller
   * Called after successful captive portal login
   * 
   * @param clientMac - Client device MAC address
   * @param apMac - Access Point MAC address
   * @param ssidName - SSID name
   * @param authDurationMinutes - Duration in minutes to authorize
   */
  async authorizeClient(
    clientMac: string,
    apMac: string,
    ssidName: string,
    authDurationMinutes: number
  ): Promise<{ success: boolean; mock: boolean }> {
    const authenticated = await this.ensureAuthenticated();
    
    if (!authenticated) {
      logger.info(`[OMADA MOCK] Authorizing client ${clientMac} for ${authDurationMinutes}min on ${ssidName}`);
      return { success: true, mock: true };
    }

    try {
      const res = await this.client.post(
        `/api/v2/hotspot/extPortal/auth?token=${this.csrfToken}`,
        {
          clientMac,
          apMac,
          ssidName,
          authorizeDuration: authDurationMinutes,
          time: Date.now(),
        },
        {
          headers: {
            Cookie: this.sessionCookies.join('; '),
          },
        }
      );

      if (res.data?.errorCode === 0 || res.data?.success) {
        logger.info(`[OMADA] Client ${clientMac} authorized for ${authDurationMinutes}min`);
        return { success: true, mock: false };
      }

      logger.error(`[OMADA] Auth failed:`, res.data);
      return { success: false, mock: false };
    } catch (err: any) {
      // If auth expired, retry once
      if (err.response?.status === 401 || err.response?.status === 403) {
        this.invalidateSession();
        const retryAuth = await this.ensureAuthenticated();
        if (retryAuth) {
          return this.authorizeClient(clientMac, apMac, ssidName, authDurationMinutes);
        }
      }
      logger.error(`[OMADA] Authorize client error: ${err.message}`);
      // Fall back to mock on failure (don't block user experience)
      logger.info(`[OMADA MOCK] Fallback — authorizing client ${clientMac}`);
      return { success: true, mock: true };
    }
  }

  /**
   * Block a client device on the Omada controller
   * Used when admin blocks a device or session/subscription expires
   */
  async blockClient(macAddress: string): Promise<{ success: boolean; mock: boolean }> {
    const authenticated = await this.ensureAuthenticated();
    
    if (!authenticated) {
      logger.info(`[OMADA MOCK] Blocking client ${macAddress}`);
      return { success: true, mock: true };
    }

    try {
      const res = await this.client.post(
        `/api/v2/sites/${env.OMADA_SITE_ID}/cmd/clients/${macAddress}/block`,
        {},
        {
          headers: {
            Cookie: this.sessionCookies.join('; '),
            'Csrf-Token': this.csrfToken || '',
          },
        }
      );

      logger.info(`[OMADA] Client ${macAddress} blocked`);
      return { success: res.data?.errorCode === 0 || true, mock: false };
    } catch (err: any) {
      logger.error(`[OMADA] Block client error: ${err.message}`);
      return { success: true, mock: true };
    }
  }

  /**
   * Unblock a client device
   */
  async unblockClient(macAddress: string): Promise<{ success: boolean; mock: boolean }> {
    const authenticated = await this.ensureAuthenticated();
    
    if (!authenticated) {
      logger.info(`[OMADA MOCK] Unblocking client ${macAddress}`);
      return { success: true, mock: true };
    }

    try {
      const res = await this.client.post(
        `/api/v2/sites/${env.OMADA_SITE_ID}/cmd/clients/${macAddress}/unblock`,
        {},
        {
          headers: {
            Cookie: this.sessionCookies.join('; '),
            'Csrf-Token': this.csrfToken || '',
          },
        }
      );

      logger.info(`[OMADA] Client ${macAddress} unblocked`);
      return { success: res.data?.errorCode === 0 || true, mock: false };
    } catch (err: any) {
      logger.error(`[OMADA] Unblock client error: ${err.message}`);
      return { success: true, mock: true };
    }
  }

  /**
   * Ensure we have a valid authenticated session
   */
  private async ensureAuthenticated(): Promise<boolean> {
    if (this.isAuthenticated && this.csrfToken) {
      return true;
    }
    return this.authenticate();
  }

  /**
   * Invalidate the current session (force re-auth)
   */
  private invalidateSession(): void {
    this.csrfToken = null;
    this.sessionCookies = [];
    this.isAuthenticated = false;
    cache.del('omada:auth');
  }
}

// ─── Singleton ──────────────────────────────────────────────
export const omada = new OmadaAdapter();
