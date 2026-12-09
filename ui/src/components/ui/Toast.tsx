import { Icon } from '../Icons'

export interface ToastData {
  id: number
  message: string
  tone: 'success' | 'error'
}

export function Toast({ toast }: { toast: ToastData }) {
  return (
    <div
      key={toast.id}
      className={`toast toast--${toast.tone}`}
      role="status"
      aria-live="polite"
    >
      <span className="toast-icon">
        <Icon name={toast.tone === 'success' ? 'check' : 'close'} size={15} />
      </span>
      <span>{toast.message}</span>
    </div>
  )
}
