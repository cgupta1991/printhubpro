import { Response } from 'express';

interface SSEClient {
  id: string;
  tenantId: string;
  branchId?: string;
  res: Response;
}

export class LiveStreamService {
  private static clients: SSEClient[] = [];

  /**
   * Register a new client for Server-Sent Events
   */
  static addClient(client: SSEClient) {
    this.clients.push(client);

    // Send initial connected event
    client.res.write(`data: ${JSON.stringify({ type: 'CONNECTED', timestamp: new Date() })}\n\n`);

    // Remove on disconnect
    client.res.on('close', () => {
      this.removeClient(client.id);
    });
  }

  /**
   * Remove a disconnected client
   */
  static removeClient(id: string) {
    this.clients = this.clients.filter((c) => c.id !== id);
  }

  /**
   * Broadcast an event to all subscribers of a tenant
   */
  static broadcast(tenantId: string, eventType: string, payload: any) {
    const message = `event: ${eventType}\ndata: ${JSON.stringify(payload)}\n\n`;

    this.clients
      .filter((c) => c.tenantId === tenantId)
      .forEach((c) => {
        try {
          c.res.write(message);
        } catch (_) {
          this.removeClient(c.id);
        }
      });
  }

  /**
   * Get active connection count
   */
  static getActiveClientCount(tenantId?: string): number {
    if (tenantId) {
      return this.clients.filter((c) => c.tenantId === tenantId).length;
    }
    return this.clients.length;
  }
}
