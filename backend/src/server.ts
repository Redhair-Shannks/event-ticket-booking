/**
 * Process entry point: reads configuration, opens the database and starts
 * listening. All application logic lives in createApp() and below.
 */
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase } from './db/database.js';

const config = loadConfig();
const db = openDatabase(config.databaseFile);
const app = createApp({ db, config });

const server = app.listen(config.port, () => {
  console.log(`Event booking API listening on http://localhost:${config.port}`);
});

function shutDown(signal: string): void {
  console.log(`${signal} received, shutting down`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutDown('SIGINT'));
process.on('SIGTERM', () => shutDown('SIGTERM'));
