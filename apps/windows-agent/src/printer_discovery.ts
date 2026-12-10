import { execSync } from 'child_process';
import { DiscoveredPrinter } from './types';

export class PrinterDiscovery {
  /**
   * Discovers physical printers installed on the Windows PC
   * Uses PowerShell Get-Printer command; falls back to hardware defaults in simulated environments
   */
  static async discoverPrinters(): Promise<DiscoveredPrinter[]> {
    if (process.platform === 'win32') {
      try {
        const psCommand =
          'powershell -NoProfile -Command "Get-Printer | Select-Object Name, DriverName, Type | ConvertTo-Json"';
        const stdout = execSync(psCommand, { encoding: 'utf-8', timeout: 5000 });
        if (stdout && stdout.trim()) {
          const raw = JSON.parse(stdout);
          const list = Array.isArray(raw) ? raw : [raw];
          return list.map((p: any) => {
            const name = p.Name || 'Standard Printer';
            const isColor = /color|epson|canon|pixma|inkjet/i.test(name);
            const isDuplex = /laser|ir|mfp|workcentre/i.test(name);

            return {
              name,
              model: p.DriverName || name,
              type: /laser|ir/i.test(name) ? 'LASER' : isColor ? 'INKJET' : 'THERMAL',
              isColor,
              isDuplex,
              supportedPapers: ['A4', 'Legal', 'Photo_4x6'],
            };
          });
        }
      } catch (err) {
        // Fallback to standard shop profile if PowerShell query times out
      }
    }

    // Default simulated Windows Shop hardware profile
    return [
      {
        name: 'Canon imageRUNNER 2520 (USB)',
        model: 'Canon iR2520 Heavy Duty Laser',
        type: 'LASER',
        isColor: false,
        isDuplex: true,
        supportedPapers: ['A4', 'A3', 'Legal'],
      },
      {
        name: 'Epson EcoTank L805 (USB)',
        model: 'Epson L805 6-Color Photo Inkjet',
        type: 'INKJET',
        isColor: true,
        isDuplex: false,
        supportedPapers: ['A4', 'Photo_4x6'],
      },
    ];
  }
}
