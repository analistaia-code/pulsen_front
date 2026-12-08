const isLocal = typeof window !== 'undefined' && 
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const backendUrl = isLocal 
  ? 'http://localhost:3001' 
  : 'https://backend-seguimientos.onrender.com';

export const environment = {
  production: !isLocal,
  apiUrl: `${backendUrl}/api`,
  baseUrl: backendUrl
};
