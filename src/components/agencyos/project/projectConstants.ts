// Project constants for AgencyOS
// Using name-based avatars (Avatar component) instead of external URLs

export const MEMBERS = [
  { id: '1', name: 'Alex Chen' },
  { id: '2', name: 'Sarah Kim' },
  { id: '3', name: 'Mike Ross' },
];

export type Member = (typeof MEMBERS)[number];
