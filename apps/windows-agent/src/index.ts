import { WindowsPrintAgent } from './agent';
import { ConfigManager } from './config';

async function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'daemon';
  const agent = new WindowsPrintAgent();

  if (command === 'pair') {
    const code = args[1];
    if (!code) {
      console.error('❌ Usage: npm run pair <6-digit-code>');
      process.exit(1);
    }
    const success = await agent.pair(code);
    if (success) {
      await agent.syncPrinters();
    }
    process.exit(success ? 0 : 1);
  }

  if (command === 'sync') {
    await agent.syncPrinters();
    process.exit(0);
  }

  if (command === 'poll') {
    const count = await agent.pollAndProcessJobs();
    console.log(`Poll complete. Processed ${count} jobs.`);
    process.exit(0);
  }

  if (command === 'daemon') {
    if (!ConfigManager.isPaired()) {
      console.log('⚠️ Windows Agent is not yet paired with a shop branch.');
      console.log('👉 Please run: npm run pair <6-digit-code>');
      console.log('   (Generate the pairing code from your Shop Owner Dashboard)');
      process.exit(0);
    }

    console.log('🚀 Print Hub Pro — Windows Print Agent Daemon Started');
    console.log('🖨️ Actively monitoring physical printers and cloud print queue...');

    // Initial sync
    await agent.syncPrinters();

    // Continuous poll loop
    setInterval(async () => {
      await agent.pollAndProcessJobs();
    }, 4000);
  }
}

main().catch((err) => {
  console.error('Fatal agent error:', err);
  process.exit(1);
});
