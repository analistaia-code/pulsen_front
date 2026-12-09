const isNgServe = typeof window !== 'undefined' && window.location.port === '4200';

const backendUrl = isNgServe
  ? `${window.location.protocol}//${window.location.hostname}:3001`
  : (typeof window !== 'undefined' ? window.location.origin : '');

export const environment = {
  production: !isNgServe,
  apiUrl: `${backendUrl}/api`,
  baseUrl: backendUrl
};