import fs from 'fs';
import path from 'path';
import os from 'os';
import { AgentConfig } from './types';

const CONFIG_FILE = path.resolve('./agent_config.json');

export class ConfigManager {
  static loadConfig(): AgentConfig {
    if (fs.existsSync(CONFIG_FILE)) {
      try {
        const raw = fs.readFileSync(CONFIG_FILE, 'utf-8');
        return JSON.parse(raw);
      } catch (_) { }
    }

    return {
      cloudUrl: process.env.CLOUD_URL || 'https://printhub.growwia.com/api/v1',
      machineName: os.hostname() || 'WINDOWS-PRINT-PC',
      pollIntervalMs: 5000,
    };
  }

  static saveConfig(config: AgentConfig): void {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
  }

  static isPaired(): boolean {
    const cfg = this.loadConfig();
    return Boolean(cfg.deviceToken);
  }
}
