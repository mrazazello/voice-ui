export type MockDocument = { id: number; date: string; title: string; summary: string }

export const MOCK_DOCUMENTS: MockDocument[] = [
  { id: 1, date: '2026-12-04', title: 'November report', summary: 'Department results and key metrics for the month.' },
  { id: 2, date: '2026-12-01', title: 'December plan', summary: 'Tasks and deadlines for the last month of the year.' },
  { id: 3, date: '2026-11-27', title: 'Supply contract #148', summary: 'Equipment delivery for the Petrozavodsk branch.' },
  { id: 4, date: '2026-11-20', title: 'Meeting minutes', summary: 'Budget and hiring discussion for Q1.' },
  { id: 5, date: '2026-11-14', title: 'Certificate of completion', summary: 'Server room repair accepted without remarks.' },
  { id: 6, date: '2026-11-08', title: 'Internal memo', summary: 'Request to expand the Moscow warehouse.' },
  { id: 7, date: '2026-10-30', title: 'October report', summary: 'Sales grew 12% compared to September.' },
  { id: 8, date: '2026-10-21', title: 'Access policy', summary: 'New rules for issuing employee passes.' },
]
