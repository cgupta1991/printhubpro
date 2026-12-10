import prisma from '../lib/prisma';

export class MockAgentService {
  /**
   * Simulates a Windows Print Agent cycle:
   * Picks pending print jobs for the branch, transitions them PENDING -> SPOOLING -> PRINTING -> COMPLETED
   */
  static async processPendingJobs(branchId: string) {
    const pendingJobs = await prisma.printJob.findMany({
      where: {
        status: 'PENDING',
        orderItem: {
          order: {
            branchId,
            status: { notIn: ['PENDING_PAYMENT', 'CANCELLED'] },
            OR: [
              { paymentMethod: { not: 'UPI_ONLINE' } },
              { paymentStatus: 'PAID' },
            ],
          },
        },
      },
      include: {
        orderItem: {
          include: {
            order: {
              include: {
                shop: true,
              },
            },
          },
        },
      },
      take: 5,
    });

    const results = [];

    for (const job of pendingJobs) {
      // 1. Spooling
      await prisma.printJob.update({
        where: { id: job.id },
        data: {
          status: 'SPOOLING',
          spooledAt: new Date(),
        },
      });

      // 2. Printing
      await prisma.printJob.update({
        where: { id: job.id },
        data: {
          status: 'PRINTING',
          copiesPrinted: job.totalCopies,
        },
      });

      // Update parent order to PRINTING
      await prisma.customerOrder.update({
        where: { id: job.orderItem.orderId },
        data: { status: 'PRINTING' },
      });

      // 3. Completed
      const completedJob = await prisma.printJob.update({
        where: { id: job.id },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
        },
      });

      // Update parent order to READY_FOR_PICKUP if all jobs done
      await prisma.customerOrder.update({
        where: { id: job.orderItem.orderId },
        data: { status: 'READY_FOR_PICKUP' },
      });

      // Audit log
      await prisma.auditLog.create({
        data: {
          tenantId: job.orderItem.order.shop.tenantId,
          action: 'PRINT_COMPLETED',
          entityType: 'PrintJob',
          entityId: job.id,
          details: `Printed ${job.totalCopies} copies of ${job.orderItem.fileName} via Mock Windows Agent`,
        },
      });

      results.push(completedJob);
    }

    return {
      jobsProcessed: results.length,
      jobs: results,
    };
  }
}
