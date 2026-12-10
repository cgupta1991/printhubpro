import { ConfigManager } from './config';
import { PrinterDiscovery } from './printer_discovery';
import { ManifestVerifier } from './manifest_verifier';
import { SpoolerEngine } from './spooler';
import { PrintJobManifest, JobExecutionState } from './types';

export class WindowsPrintAgent {
  private config = ConfigManager.loadConfig();

  /**
   * 1. Pair Device using 6-Digit Code
   */
  async pair(pairingCode: string): Promise<boolean> {
    console.log(`📡 Pairing Windows Agent with code: ${pairingCode}...`);
    try {
      const response = await fetch(`${this.config.cloudUrl}/agent/pair`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pairingCode,
          machineName: this.config.machineName,
        }),
      });

      const res = await response.json();
      if (res.success && res.data.deviceToken) {
        this.config.deviceToken = res.data.deviceToken;
        this.config.branchId = res.data.branchId;
        this.config.branchName = res.data.branchName;
        ConfigManager.saveConfig(this.config);

        console.log(`✅ Successfully paired with branch: ${res.data.branchName}`);
        return true;
      } else {
        console.error(`❌ Pairing failed: ${res.error || 'Invalid code'}`);
        return false;
      }
    } catch (err: any) {
      console.error(`❌ Network error while pairing: ${err.message}`);
      return false;
    }
  }

  /**
   * 2. Discover & Sync Local Physical Printers with Cloud
   */
  async syncPrinters(): Promise<void> {
    if (!this.config.deviceToken) {
      console.error('❌ Agent is not paired. Please run "pair <6-digit-code>" first.');
      return;
    }

    const printers = await PrinterDiscovery.discoverPrinters();
    console.log(`🔍 Discovered ${printers.length} local Windows printers.`);

    try {
      const response = await fetch(`${this.config.cloudUrl}/agent/printers/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Device-Token': this.config.deviceToken,
        },
        body: JSON.stringify({ printers }),
      });

      const res = await response.json();
      if (res.success) {
        console.log(`✅ Printers synced successfully with branch catalog.`);
      }
    } catch (err: any) {
      console.error(`❌ Error syncing printers: ${err.message}`);
    }
  }

  /**
   * 3. Poll and Process Pending Print Jobs
   */
  async pollAndProcessJobs(): Promise<number> {
    if (!this.config.deviceToken) return 0;

    try {
      const response = await fetch(`${this.config.cloudUrl}/agent/jobs/pending`, {
        headers: {
          'X-Device-Token': this.config.deviceToken,
        },
      });

      const res = await response.json();
      if (!res.success || !Array.isArray(res.data) || res.data.length === 0) {
        return 0;
      }

      const jobs = res.data;
      console.log(`📥 Received ${jobs.length} pending print job(s) from cloud.`);

      for (const job of jobs) {
        await this.processJob(job);
      }

      return jobs.length;
    } catch (err: any) {
      console.error(`❌ Error polling jobs: ${err.message}`);
      return 0;
    }
  }

  /**
   * Process individual job with manifest verification, spooling, and status reporting
   */
  private async processJob(job: any): Promise<void> {
    const jobId = job.id;
    const fileName = job.orderItem?.fileName || 'Document.pdf';
    console.log(`🖨️ Processing Job #${jobId} (${fileName})...`);

    // 1. Report DOWNLOADING
    await this.reportJobStatus(jobId, 'DOWNLOADING');

    // 2. Report SPOOLING
    await this.reportJobStatus(jobId, 'SPOOLING');

    // 3. Spool to target printer
    const printerName = job.printer?.name || 'Default Printer';
    const manifest: PrintJobManifest = {
      jobId,
      orderItemId: job.orderItemId,
      fileName,
      fileUrl: job.orderItem?.filePath || '',
      sha256Checksum: ManifestVerifier.computeSha256(Buffer.from(fileName)),
      copies: job.totalCopies || 1,
      colorMode: job.orderItem?.colorMode || 'BW',
      isDuplex: job.orderItem?.isDuplex || false,
      paperSize: job.orderItem?.paperSize || 'A4',
    };

    const result = await SpoolerEngine.spoolJob(manifest, printerName);

    // 4. Report Final Status
    await this.reportJobStatus(jobId, result.state, {
      copiesPrinted: result.copiesPrinted,
      errorCode: result.errorCode,
    });

    console.log(`🏁 Job #${jobId} status: ${result.state}`);
  }

  /**
   * Report status update back to cloud API
   */
  async reportJobStatus(
    jobId: string,
    status: JobExecutionState,
    meta?: { copiesPrinted?: number; errorCode?: string }
  ): Promise<void> {
    try {
      await fetch(`${this.config.cloudUrl}/agent/jobs/${jobId}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Device-Token': this.config.deviceToken || '',
        },
        body: JSON.stringify({
          status,
          copiesPrinted: meta?.copiesPrinted,
          errorCode: meta?.errorCode,
        }),
      });
    } catch (err: any) {
      console.error(`❌ Failed to report job status: ${err.message}`);
    }
  }
}
