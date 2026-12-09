const isNgServe = typeof window !== 'undefined' && window.location.port === '4200';
const isLocalIp = typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' ||
   window.location.hostname === '127.0.0.1' ||
   window.location.hostname.startsWith('10.10.10.142'));

// En desarrollo local apunta a tu puerto 3001; en Vercel apunta a tu servidor API real
const backendUrl = (isNgServe || isLocalIp)
  ? `${window.location.protocol}//${window.location.hostname}:3001`
  : 'https://backend-seguimientos.onrender.com'; // <-- Reemplaza por la URL pública de tu API (Render o VPS)

export const environment = {
  production: !isNgServe,
  apiUrl: `${backendUrl}/api`,
  baseUrl: backendUrl
};