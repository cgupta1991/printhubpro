import prisma from '../lib/prisma';
import fs from 'fs';
import path from 'path';

export class MaintenanceService {
  /**
   * Data Retention & Auto-Purge Policy:
   * Non-negotiable security rule: Customer documents are sensitive.
   * Purges temporary source files older than retention hours (default: 24h)
   * while keeping necessary order metadata and audit logs.
   */
  static async purgeExpiredFiles(retentionHours: number = 24): Promise<{
    filesPurged: number;
    bytesFreed: number;
  }> {
    const cutoffDate = new Date(Date.now() - retentionHours * 60 * 60 * 1000);

    // Find completed or cancelled orders older than cutoff date
    const expiredOrders = await prisma.customerOrder.findMany({
      where: {
        status: { in: ['COMPLETED', 'CANCELLED'] },
        updatedAt: { lte: cutoffDate },
      },
      include: {
        items: true,
      },
    });

    let filesPurged = 0;
    let bytesFreed = 0;

    for (const order of expiredOrders) {
      for (const item of order.items) {
        if (item.filePath && fs.existsSync(item.filePath)) {
          try {
            const stats = fs.statSync(item.filePath);
            bytesFreed += stats.size;
            fs.unlinkSync(item.filePath);
            filesPurged++;
          } catch (_) {}
        }
      }
    }

    // Clean orphan files in uploads directory older than cutoff
    const uploadsDir = path.resolve('./uploads');
    if (fs.existsSync(uploadsDir)) {
      const files = fs.readdirSync(uploadsDir);
      for (const file of files) {
        const fullPath = path.join(uploadsDir, file);
        try {
          const stats = fs.statSync(fullPath);
          if (stats.mtime.getTime() <= cutoffDate.getTime()) {
            bytesFreed += stats.size;
            fs.unlinkSync(fullPath);
            filesPurged++;
          }
        } catch (_) {}
      }
    }

    return { filesPurged, bytesFreed };
  }
}
