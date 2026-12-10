import prisma from '../lib/prisma';

export interface RouteJobParams {
  branchId: string;
  colorMode: 'BW' | 'COLOR';
  paperSize: string;
  isDuplex: boolean;
  totalCopies: number;
}

export interface SmartRoutingDecision {
  selectedPrinterId: string;
  printerName: string;
  printerModel: string;
  estimatedWaitMinutes: number;
  reason: string;
}

export class SmartPrintRouterService {
  /**
   * Intelligent Multi-Printer Load Balancer:
   * 1. Evaluates all active & online printers in the branch.
   * 2. Filters by hardware capability (Color, Duplex, Paper Size).
   * 3. Calculates active pending queue workload.
   * 4. Selects optimal printer for minimum wait time and lowest operating cost.
   */
  static async routeJob(params: RouteJobParams): Promise<SmartRoutingDecision> {
    const { branchId, colorMode, paperSize, isDuplex, totalCopies } = params;

    const printers = await prisma.printer.findMany({
      where: {
        branchId,
        isOnline: true,
      },
      include: {
        printJobs: {
          where: {
            status: { in: ['PENDING', 'PRINTING'] },
          },
        },
      },
    });

    if (printers.length === 0) {
      throw new Error('No active printers available in this branch');
    }

    // Filter capable printers
    const capablePrinters = printers.filter((printer) => {
      // Color capability check
      if (colorMode === 'COLOR' && !printer.isColor) {
        return false;
      }
      // Duplex capability check
      if (isDuplex && !printer.isDuplex) {
        return false;
      }
      // Supported paper sizes check
      if (printer.supportedPapers) {
        if (!printer.supportedPapers.includes(paperSize)) {
          return false;
        }
      }
      return true;
    });

    const candidates = capablePrinters.length > 0 ? capablePrinters : printers;

    // Rank candidates by queue depth (fewest pending jobs first)
    // If colorMode is BW, prioritize monochrome laser printers over inkjets to save ink cost!
    const scoredPrinters = candidates.map((p) => {
      let score = p.printJobs.length * 10;

      // Prefer dedicated BW printer for BW jobs (avoids wearing color drum)
      if (colorMode === 'BW' && !p.isColor) {
        score -= 15;
      }

      return {
        printer: p,
        score,
        pendingJobsCount: p.printJobs.length,
      };
    });

    scoredPrinters.sort((a, b) => a.score - b.score);
    const chosen = scoredPrinters[0].printer;
    const pendingCount = scoredPrinters[0].pendingJobsCount;

    // Estimate wait time (approx 1.5 mins per pending job + this job)
    const estimatedWaitMinutes = Math.max(1, Math.round(pendingCount * 1.5 + (totalCopies > 5 ? 2 : 1)));

    let reason = 'Balanced workload across available printers';
    if (colorMode === 'BW' && !chosen.isColor) {
      reason = 'Routed to high-speed dedicated B&W laser printer for maximum efficiency';
    } else if (colorMode === 'COLOR') {
      reason = 'Routed to high-fidelity color photoprint hardware';
    }

    return {
      selectedPrinterId: chosen.id,
      printerName: chosen.name,
      printerModel: chosen.model || 'Universal Printer',
      estimatedWaitMinutes,
      reason,
    };
  }
}
