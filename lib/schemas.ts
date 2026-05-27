export interface ITechnology {
  category: string;
  name: string;
  version?: string;
  confidence: number;
  details?: string;
  icon_url?: string;
  vulnerabilities?: ICVEFinding[];
}

export interface ICVEFinding {
  id: string;
  summary: string;
  severity: string;
  score?: number;
  published: string;
  updated: string;
  url: string;
  references: string[];
}

export interface IScan {
  userId: string;
  url: string;
  scanDate: Date;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  progress: number;
  totalTechnologies: number;
  technologies: ITechnology[];
  subdomains?: string[];
}

export interface ISubdomainScan {
  userId: string;
  domain: string;
  scanDate: Date;
  subdomains: string[];
  subdomainDetails: Array<{
    subdomain: string;
    ipAddresses: string[];
    isCloudflare: boolean;
  }>;
}