import {
  ClipboardCheck,
  ClipboardList,
  House,
  ListChecks,
  ShieldCheck,
  Wrench,
} from 'lucide-react';

export const workspaces = [
  {
    id: 'resident',
    name: 'Resident',
    icon: House,
    summary:
      'Report maintenance issues and follow your requests through to resolution.',
    areas: [
      {
        id: 'report',
        name: 'Register complaint',
        detail:
          'Describe the problem, choose a category, and add the location.',
        icon: ClipboardList,
      },
      {
        id: 'track',
        name: 'Track complaints',
        detail: 'Review the status and history of your own requests.',
        icon: ListChecks,
      },
      {
        id: 'review',
        name: 'Review a repair',
        detail: 'Confirm completed work or request another review.',
        icon: ClipboardCheck,
      },
    ],
  },
  {
    id: 'staff',
    name: 'Staff',
    icon: Wrench,
    summary: 'Review assigned maintenance work and record repair progress.',
    areas: [
      {
        id: 'assigned',
        name: 'Assigned complaints',
        detail: 'See jobs currently assigned to you.',
        icon: ClipboardList,
      },
      {
        id: 'repair',
        name: 'Repair evidence',
        detail: 'Record progress and upload evidence when work is complete.',
        icon: Wrench,
      },
      {
        id: 'history',
        name: 'Work history',
        detail: 'Review work you have already completed.',
        icon: ListChecks,
      },
    ],
  },
  {
    id: 'admin',
    name: 'Admin',
    icon: ShieldCheck,
    summary:
      'Triage incoming requests, assign work, and monitor maintenance activity.',
    areas: [
      {
        id: 'triage',
        name: 'Complaint triage',
        detail: 'Verify incoming reports and confirm their priority.',
        icon: ClipboardCheck,
      },
      {
        id: 'assign',
        name: 'Assignments',
        detail: 'Allocate verified work to eligible technicians.',
        icon: ClipboardList,
      },
      {
        id: 'reporting',
        name: 'Reports and audit',
        detail: 'Review service activity and recorded decisions.',
        icon: ListChecks,
      },
    ],
  },
];
