import app from './app';
import { config } from './config';

const port = config.port;

app.listen(port, () => {
  console.log(`🚀 Print Hub Pro API Server running on http://localhost:${port}`);
  console.log(`📡 Health Check: http://localhost:${port}/api/v1/health`);
});
