import type { View } from '../types'

export const VIEW_ORDER: View[] = [
  'dashboard',
  'applications',
  'interviews',
  'contacts',
  'offers',
]

export const VIEW_META: Record<View, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Your job search at a glance.',
  },
  applications: {
    title: 'Applications',
    subtitle: 'Every role, status, and next step in one place.',
  },
  interviews: {
    title: 'Interviews',
    subtitle: 'Stay ahead of every conversation.',
  },
  contacts: {
    title: 'Contacts',
    subtitle: 'Recruiters and hiring managers across your search.',
  },
  offers: {
    title: 'Offers',
    subtitle: 'Compare every offer and plan your next move.',
  },
}

export function isView(value: string): value is View {
  return VIEW_ORDER.includes(value as View)
}
