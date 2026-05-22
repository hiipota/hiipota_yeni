import { Lead, CRMStats, Activity } from './types';

export const MOCK_STATS: CRMStats = {
  totalLeads: 124,
  wonCount: 42,
  lostCount: 12,
  pendingProposals: 18,
  todaysMeetings: 5,
  upcomingReminders: 8,
  conversionRate: 34.5,
  potentialRevenue: 1250000,
  actualRevenue: 450000,
};

export const MOCK_LEADS: Lead[] = [
  {
    id: '1',
    companyName: 'Acme Corp',
    contactPerson: 'John Doe',
    phone: '+90 532 000 00 00',
    email: 'john@acme.com',
    potentialValue: 50000,
    score: 85,
    status: 'PROPOSAL_SENT',
    lastContactDate: '2024-05-10T14:00:00Z',
    lastNote: 'Teklif revize edildi, cevap bekleniyor.',
    assignedTo: 'Ahmet Yılmaz',
    priority: 'IMPORTANT',
    source: 'LinkedIn',
    tags: ['Kurumsal', 'Yeni Müşteri'],
    tenantId: 'tenant-1'
  },
  {
    id: '2',
    companyName: 'Globex Ltd',
    contactPerson: 'Sarah Connor',
    phone: '+90 544 111 22 33',
    email: 'sarah@globex.com',
    potentialValue: 120000,
    score: 92,
    status: 'NEGOTIATION',
    lastContactDate: '2024-05-11T09:30:00Z',
    lastNote: 'Sözleşme detayları görüşülüyor.',
    assignedTo: 'Ayşe Demir',
    priority: 'CRITICAL',
    source: 'Referans',
    tags: ['VIP', 'Yüksek Potansiyel'],
    tenantId: 'tenant-1'
  },
  {
    id: '3',
    companyName: 'Initech',
    contactPerson: 'Peter Gibbons',
    phone: '+90 555 444 55 66',
    email: 'peter@initech.com',
    potentialValue: 25000,
    score: 45,
    status: 'NEW',
    lastContactDate: '2024-05-12T10:00:00Z',
    lastNote: 'İlk arama yapıldı, mail atılacak.',
    assignedTo: 'Mehmet Kaya',
    priority: 'NORMAL',
    source: 'Web Form',
    tags: ['KOBİ'],
    tenantId: 'tenant-1'
  }
];

export const MOCK_ACTIVITIES: Activity[] = [
  {
    id: 'a1',
    type: 'CALL',
    content: 'Müşteri ile ilk görüşme yapıldı. İlgili olduklarını belirttiler.',
    date: '2024-05-12T14:30:00Z',
    performedBy: 'Ahmet Yılmaz'
  },
  {
    id: 'a2',
    type: 'PROPOSAL',
    content: '50.000 TL tutarında hizmet teklifi gönderildi.',
    date: '2024-05-11T16:00:00Z',
    performedBy: 'Ahmet Yılmaz'
  }
];
