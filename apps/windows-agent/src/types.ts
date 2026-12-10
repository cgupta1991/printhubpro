export interface AgentConfig {
  cloudUrl: string;
  machineName: string;
  deviceToken?: string;
  branchId?: string;
  branchName?: string;
  pollIntervalMs: number;
}

export interface DiscoveredPrinter {
  name: string;
  model: string;
  type: 'LASER' | 'INKJET' | 'THERMAL' | 'PHOTO';
  isColor: boolean;
  isDuplex: boolean;
  supportedPapers: string[];
  isDefault?: boolean;
}

export interface PrintJobManifest {
  jobId: string;
  orderItemId: string;
  fileName: string;
  fileUrl: string;
  sha256Checksum: string;
  copies: number;
  colorMode: 'BW' | 'COLOR';
  isDuplex: boolean;
  paperSize: string;
  pageRange?: string;
}

export type JobExecutionState =
  | 'DOWNLOADING'
  | 'SPOOLING'
  | 'PRINTING'
  | 'COMPLETED'
  | 'FAILED'
  | 'UNCERTAIN';
