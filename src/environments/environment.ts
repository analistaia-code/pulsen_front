

const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';

export const environment = {
  apiUrl: `http://${host}:3001/api`,
  baseUrl: `http://${host}:3001`
};