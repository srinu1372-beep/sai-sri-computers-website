import React from 'react';
import AnalyticsDashboard from './AnalyticsDashboard.jsx';
import { isAnalyticsConfigured, supabase } from './supabase.js';
import './analytics.css';

const CONSENT_KEY = 'sai-sri-analytics-consent';
const VISITOR_KEY = 'sai-sri-analytics-visitor';
const SESSION_KEY = 'sai-sri-analytics-session';
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;
const HEARTBEAT_INTERVAL_MS = 25 * 1000;

let lastPageView = { path: '', at: 0 };
let consentRevoked = false;

function readStorage(storageName, key) {
  try {
    return window[storageName].getItem(key);
  } catch (error) {
    console.error(`Unable to read analytics storage "${key}".`, error);
    return null;
  }
}

function writeStorage(storageName, key, value) {
  try {
    window[storageName].setItem(key, value);
    return true;
  } catch (error) {
    console.error(`Unable to write analytics storage "${key}".`, error);
    return false;
  }
}

function createId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();

  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function getVisitorId() {
  const existing = readStorage('localStorage', VISITOR_KEY);
  if (existing) return existing;

  const visitorId = createId();
  return writeStorage('localStorage', VISITOR_KEY, visitorId) ? visitorId : null;
}

function getSession() {
  const existing = readStorage('sessionStorage', SESSION_KEY);
  if (existing) {
    try {
      const session = JSON.parse(existing);
      if (session.id && Date.now() - session.lastSeen < SESSION_TIMEOUT_MS) return session;
    } catch (error) {
      console.warn('Starting a new analytics session because the stored session is invalid.', error);
    }
  }

  const session = { id: createId(), lastSeen: Date.now() };
  return writeStorage('sessionStorage', SESSION_KEY, JSON.stringify(session)) ? session : null;
}

function getDeviceDetails() {
  const userAgent = navigator.userAgent;
  let browser = 'Other';
  let operatingSystem = 'Other';
  let device = 'Desktop';

  if (/Edg\//.test(userAgent)) browser = 'Edge';
  else if (/Firefox\//.test(userAgent)) browser = 'Firefox';
  else if (/CriOS|Chrome\//.test(userAgent)) browser = 'Chrome';
  else if (/Safari\//.test(userAgent)) browser = 'Safari';

  if (/Android/.test(userAgent)) operatingSystem = 'Android';
  else if (/iPhone|iPad|iPod/.test(userAgent)) operatingSystem = 'iOS';
  else if (/Windows/.test(userAgent)) operatingSystem = 'Windows';
  else if (/Mac OS X|Macintosh/.test(userAgent)) operatingSystem = 'macOS';
  else if (/Linux/.test(userAgent)) operatingSystem = 'Linux';

  if (/iPad|Tablet/.test(userAgent)) device = 'Tablet';
  else if (/Mobi|iPhone|Android/.test(userAgent)) device = 'Mobile';

  return { browser, operating_system: operatingSystem, device };
}

function getReferrerHost() {
  if (!document.referrer) return null;

  try {
    const referrer = new URL(document.referrer);
    return referrer.origin === window.location.origin ? null : referrer.hostname.slice(0, 253);
  } catch (error) {
    console.warn('Ignoring an invalid analytics referrer.', error);
    return null;
  }
}

function getPagePath() {
  if (window.location.hash.startsWith('#/admin/')) return null;

  const section = window.location.hash.match(/^#([a-zA-Z0-9_-]+)$/)?.[1];
  return `${window.location.pathname}${section ? `#${section}` : ''}`.slice(0, 240);
}

function AnalyticsTracker({ consent, dashboardOpen }) {
  React.useEffect(() => {
    if (!isAnalyticsConfigured || consent !== 'accepted' || dashboardOpen) return undefined;

    const visitorId = getVisitorId();
    const session = getSession();
    if (!visitorId || !session) return undefined;

    const details = getDeviceDetails();
    let activePath = null;
    let activePageViewId = null;
    let activePageViewRequest = null;
    let pageStartedAt = 0;
    let requestQueue = Promise.resolve();

    function enqueue(event) {
      const request = requestQueue.then(async () => {
        const { data, error } = await supabase.rpc('record_analytics_event', { p_event: event });
        if (error) throw error;
        return data;
      });

      requestQueue = request.catch((error) => {
        console.error('Unable to record anonymous website analytics.', error);
        return null;
      });
      return requestQueue;
    }

    function baseEvent(event_type, path) {
      return {
        event_type,
        visitor_id: visitorId,
        session_id: session.id,
        path,
        ...details,
      };
    }

    function finishPage() {
      if (!activePath) return;
      const event = baseEvent('page_leave', activePath);
      event.duration_seconds = Math.max(0, Math.floor((Date.now() - pageStartedAt) / 1000));
      const pageViewRequest = activePageViewRequest;
      const pageViewId = activePageViewId;
      if (pageViewRequest) {
        pageViewRequest.then((id) => {
          event.page_view_id = id;
          enqueue(event);
        });
      } else {
        event.page_view_id = pageViewId;
        enqueue(event);
      }
      activePageViewId = null;
      activePageViewRequest = null;
      activePath = null;
    }

    function trackCurrentPage() {
      const path = getPagePath();
      if (!path || path === activePath) return;

      const now = Date.now();
      const duplicateSetup = lastPageView.path === path && now - lastPageView.at < 1500;

      finishPage();
      activePath = path;
      pageStartedAt = now;
      if (duplicateSetup) return;
      lastPageView = { path, at: now };

      const event = baseEvent('page_view', path);
      event.referrer = getReferrerHost();

      activePageViewRequest = enqueue(event);
      activePageViewRequest.then((pageViewId) => {
        if (activePath === path && pageViewId) activePageViewId = pageViewId;
      });

      session.lastSeen = now;
      writeStorage('sessionStorage', SESSION_KEY, JSON.stringify(session));
    }

    function heartbeat() {
      const path = getPagePath();
      if (!path) return;
      enqueue(baseEvent('heartbeat', path));
      session.lastSeen = Date.now();
      writeStorage('sessionStorage', SESSION_KEY, JSON.stringify(session));
    }

    function handlePageHide() {
      finishPage();
    }

    trackCurrentPage();
    window.addEventListener('hashchange', trackCurrentPage);
    window.addEventListener('pagehide', handlePageHide);
    const heartbeatTimer = window.setInterval(heartbeat, HEARTBEAT_INTERVAL_MS);

    return () => {
      window.removeEventListener('hashchange', trackCurrentPage);
      window.removeEventListener('pagehide', handlePageHide);
      window.clearInterval(heartbeatTimer);
      if (!consentRevoked) finishPage();
    };
  }, [consent, dashboardOpen]);

  return null;
}

function ConsentDialog({ onChoose, onClose, error }) {
  return (
    <div className="analytics-consent-backdrop" role="presentation">
      <section className="analytics-consent" role="dialog" aria-modal="true" aria-labelledby="analytics-consent-title">
        <h2 id="analytics-consent-title">Your privacy matters</h2>
        <p>
          With your permission, we use an anonymous random ID and collect visited page sections,
          browser/device type, referring website domain, and visit timing to improve this site.
          We do not store IP addresses, precise location, form contents, or passwords.
        </p>
        <p className="analytics-consent-note">You can change this choice later in Privacy settings.</p>
        {error && <p className="analytics-inline-error" role="alert">{error}</p>}
        <div className="analytics-consent-actions">
          <button type="button" className="analytics-button analytics-button-muted" onClick={() => onChoose('declined')}>Decline</button>
          <button type="button" className="analytics-button" onClick={() => onChoose('accepted')}>Accept analytics</button>
          {onClose && <button type="button" className="analytics-consent-close" onClick={onClose}>Close</button>}
        </div>
      </section>
    </div>
  );
}

export default function AnalyticsExperience({ children }) {
  const [consent, setConsent] = React.useState(() => readStorage('localStorage', CONSENT_KEY));
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [route, setRoute] = React.useState(window.location.hash);
  const [consentError, setConsentError] = React.useState('');

  React.useEffect(() => {
    function updateRoute() {
      setRoute(window.location.hash);
    }
    window.addEventListener('hashchange', updateRoute);
    return () => window.removeEventListener('hashchange', updateRoute);
  }, []);

  React.useEffect(() => {
    function syncConsent(event) {
      if (event.key !== CONSENT_KEY) return;
      const nextConsent = event.newValue;
      consentRevoked = nextConsent !== 'accepted';
      setConsent(nextConsent);
    }
    window.addEventListener('storage', syncConsent);
    return () => window.removeEventListener('storage', syncConsent);
  }, []);

  const dashboardOpen = route === '#/admin/analytics';
  const showConsent = isAnalyticsConfigured && settingsOpen;
  const showInitialConsent = isAnalyticsConfigured && consent !== 'accepted' && consent !== 'declined';

  function chooseConsent(choice) {
    if (!writeStorage('localStorage', CONSENT_KEY, choice)) {
      setConsentError('Your choice could not be saved, so analytics will remain disabled.');
      return;
    }
    setConsent(choice);
    consentRevoked = choice !== 'accepted';
    setConsentError('');
    setSettingsOpen(false);

    if (choice === 'declined') {
      try {
        window.localStorage.removeItem(VISITOR_KEY);
        window.sessionStorage.removeItem(SESSION_KEY);
      } catch (error) {
        console.error('Unable to clear the local analytics identifiers.', error);
      }
    }
  }

  function openPrivacySettings() {
    setConsentError('');
    setSettingsOpen(true);
  }

  const page = dashboardOpen
    ? <AnalyticsDashboard onBack={() => { window.location.hash = '#home'; }} />
    : children({ onOpenPrivacySettings: openPrivacySettings });

  return (
    <>
      {page}
      {!dashboardOpen && (showInitialConsent || showConsent) && (
        <ConsentDialog
          onChoose={chooseConsent}
          onClose={showConsent ? () => setSettingsOpen(false) : null}
          error={consentError}
        />
      )}
      <AnalyticsTracker consent={consent} dashboardOpen={dashboardOpen} />
    </>
  );
}
