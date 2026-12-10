import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { config } from './config';
import apiRouter from './routes';

const app = express();

// Middlewares
app.use(
  cors({
    origin: config.corsOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Redirect legacy v3.6 installer URL cleanly without storing duplicate binary on disk
app.get('/downloads/PrintAgent-v3.6-Setup.exe', (req, res) => {
  res.redirect(302, '/downloads/PrintAgent-Setup.exe');
});

// Static Downloads directory (works in both src/ dev and dist/src/ production builds)
const downloadsDir =
  [
    path.join(__dirname, '../public/downloads'),
    path.join(__dirname, '../../public/downloads'),
    path.resolve(process.cwd(), 'public/downloads'),
  ].find((dir) => fs.existsSync(dir)) || path.resolve(process.cwd(), 'public/downloads');
app.use('/downloads', express.static(downloadsDir));

// Mount API routes
app.use('/api/v1', apiRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

export default app;
