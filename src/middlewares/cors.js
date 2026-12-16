import cors from 'cors';

export function createCors(origins) {
  const allowList = new Set(origins);

  return cors({
    origin(origin, callback) {
      // Same-origin / curl requests without Origin header are allowed.
      if (!origin) return callback(null, true);
      if (allowList.has(origin)) return callback(null, true);
      // Rejected origins get no CORS headers; the browser blocks the response.
      return callback(null, false);
    },
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept'],
    credentials: false,
    maxAge: 86400,
    optionsSuccessStatus: 204,
  });
}
