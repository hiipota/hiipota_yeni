export type CRMStatus = 'NEW' | 'CONTACTED' | 'PROPOSAL_PREPARING' | 'PROPOSAL_SENT' | 'ON_HOLD' | 'NEGOTIATION' | 'WON' | 'LOST';

export type Priority = 'NORMAL' | 'IMPORTANT' | 'CRITICAL';

export interface Lead {
  id: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  potentialValue: number;
  score: number; // 0-100
  status: CRMStatus;
  lastContactDate: string;
  lastNote?: string;
  assignedTo: any; 
  priority: Priority;
  reminderDate?: string;
  source: string;
  tags: string[];
  tenantId: string;
  industry?: string;
  address?: string;
  lastVisitAt?: string;
  nextVisitAt?: string;
  reminders?: any[];
  latitude?: number;
  longitude?: number;
  activities?: any[];
  isNeglected?: boolean;
}

export interface CRMStats {
  totalLeads: number;
  wonCount: number;
  wonLeads?: number; 
  lostCount: number;
  pendingProposals: number;
  todaysMeetings: number;
  upcomingReminders: number;
  pendingReminders?: number;
  conversionRate: number;
  potentialRevenue: number;
  actualRevenue: number;
  offerCount: number;
  forecastedRevenue: number;
}

export interface Activity {
  id: string;
  type: 'CALL' | 'MEETING' | 'EMAIL' | 'NOTE' | 'STATUS_CHANGE' | 'FILE' | 'PROPOSAL';
  content: string;
  date: string;
  performedBy: string;
  metadata?: any;
}

export interface Customer {
  id: string;
  name: string;
  industry: string;
  totalRevenue: number;
  healthScore: number; // 0-100
  status: 'ACTIVE' | 'CHURNED' | 'PROSPECT';
  joinedAt: string;
  lastActivityAt: string;
  assignedStaff: string[];
}
