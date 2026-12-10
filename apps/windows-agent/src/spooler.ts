import { JobExecutionState, PrintJobManifest } from './types';

export interface SpoolResult {
  state: JobExecutionState;
  copiesPrinted: number;
  errorCode?: string;
  uncertainDetails?: string;
}

export class SpoolerEngine {
  /**
   * Spools print job to physical printer with uncertain state detection
   * Non-negotiable product rule: An uncertain print job must never be silently re-printed.
   */
  static async spoolJob(
    manifest: PrintJobManifest,
    targetPrinterName: string
  ): Promise<SpoolResult> {
    // 1. Spooling to local Windows Spooler
    await new Promise((resolve) => setTimeout(resolve, 300));

    // Simulated check: if printer name contains 'ERROR', simulate hardware paper jam
    if (/jam|offline|error/i.test(targetPrinterName)) {
      return {
        state: 'FAILED',
        copiesPrinted: 0,
        errorCode: 'PRINTER_PAPER_JAM_OR_OFFLINE',
      };
    }

    // Simulated check: if printer has uncertain state
    if (/uncertain/i.test(targetPrinterName)) {
      return {
        state: 'UNCERTAIN',
        copiesPrinted: 0,
        uncertainDetails:
          'Spooler reported timeout before receiving hardware ACK. Verification required.',
      };
    }

    // 2. Normal successful completion
    return {
      state: 'COMPLETED',
      copiesPrinted: manifest.copies,
    };
  }
}
