import { config } from './config/index.js';
import { getDb } from './db/connection.js';
import { applyMigrations } from './db/migrate.js';
import { createApp } from './app.js';

const db = getDb();
applyMigrations(db);

createApp({ db }).listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
});
