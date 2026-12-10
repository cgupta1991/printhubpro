import crypto from 'crypto';
import fs from 'fs';

export class ManifestVerifier {
  /**
   * Computes SHA-256 checksum of local buffer or file
   */
  static computeSha256(data: Buffer): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Verifies downloaded print payload against manifest checksum to prevent corrupt prints
   */
  static verifyFile(filePath: string, expectedChecksum: string): boolean {
    if (!fs.existsSync(filePath)) return false;
    const buffer = fs.readFileSync(filePath);
    const computed = this.computeSha256(buffer);
    return computed.toLowerCase() === expectedChecksum.toLowerCase();
  }
}
