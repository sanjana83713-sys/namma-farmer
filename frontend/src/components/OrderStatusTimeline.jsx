import { motion } from 'framer-motion'
import { CheckCircle2, ClipboardCheck, PackageCheck, ShoppingBag, Truck, XCircle } from 'lucide-react'

const STEPS = [
  { key: 'order_placed', label: 'Order Placed', icon: ShoppingBag, desc: 'Order received' },
  { key: 'order_confirmed', label: 'Order Confirmed', icon: ClipboardCheck, desc: 'Farm hub assigned' },
  { key: 'preparing', label: 'Preparing Your Order', icon: PackageCheck, desc: 'Hand-picking fresh items' },
  { key: 'out_for_delivery', label: 'Out for Delivery', icon: Truck, desc: 'On the way to you' },
  { key: 'delivered', label: 'Delivered', icon: CheckCircle2, desc: 'Arrived fresh!' },
]

export default function OrderStatusTimeline({ status, statusHistory = [] }) {
  if (status === 'cancelled') {
    const cancelEntry = statusHistory.find((h) => h.status === 'cancelled')
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50/80 p-5 flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600">
          <XCircle className="h-6 w-6" />
        </div>
        <div>
          <h4 className="font-bold text-red-800">Order Cancelled</h4>
          <p className="text-sm text-red-700 mt-0.5">
            {cancelEntry?.note || 'This order has been cancelled and stock was restored.'}
          </p>
          {cancelEntry?.created_at && (
            <p className="text-xs text-red-500 mt-1">
              {new Date(cancelEntry.created_at).toLocaleString('en-IN')}
            </p>
          )}
        </div>
      </div>
    )
  }

  const activeIdx = Math.max(
    STEPS.findIndex((s) => s.key === status),
    0
  )

  const historyByStatus = {}
  statusHistory.forEach((h) => {
    historyByStatus[h.status] = h
  })

  return (
    <div className="py-2">
      {/* Desktop horizontal stepper */}
      <div className="hidden md:flex items-start justify-between relative">
        <div className="absolute left-8 right-8 top-6 h-1 rounded-full bg-emerald-100">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${(activeIdx / (STEPS.length - 1)) * 100}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="h-full rounded-full bg-gradient-to-r from-[#228B22] to-[#4ade80]"
          />
        </div>
        {STEPS.map((step, idx) => {
          const Icon = step.icon
          const done = idx <= activeIdx
          const current = idx === activeIdx
          const hist = historyByStatus[step.key]
          return (
            <div key={step.key} className="relative z-10 flex flex-1 flex-col items-center text-center px-1">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 transition-all ${
                  done
                    ? 'border-[#228B22] bg-[#228B22] text-white shadow-lg shadow-[#228B22]/25'
                    : 'border-emerald-200 bg-white text-gray-400'
                } ${current ? 'ring-4 ring-[#228B22]/20 scale-105' : ''}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <p className={`mt-3 text-xs font-bold ${done ? 'text-[#172817]' : 'text-gray-400'}`}>
                {step.label}
              </p>
              <p className="mt-0.5 text-[11px] text-gray-500 max-w-[130px] leading-snug">
                {hist?.note || step.desc}
              </p>
              {hist?.created_at && (
                <p className="mt-1 text-[10px] font-medium text-[#228B22]">
                  {new Date(hist.created_at).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              )}
            </div>
          )
        })}
      </div>

      {/* Mobile vertical timeline */}
      <div className="md:hidden space-y-4">
        {STEPS.map((step, idx) => {
          const Icon = step.icon
          const done = idx <= activeIdx
          const hist = historyByStatus[step.key]
          return (
            <div key={step.key} className="flex items-start gap-3.5">
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border-2 ${
                    done
                      ? 'border-[#228B22] bg-[#228B22] text-white'
                      : 'border-emerald-200 bg-white text-gray-400'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                {idx < STEPS.length - 1 && (
                  <div className={`w-0.5 h-7 mt-1 ${idx < activeIdx ? 'bg-[#228B22]' : 'bg-emerald-100'}`} />
                )}
              </div>
              <div className="pt-1">
                <p className={`text-sm font-bold ${done ? 'text-[#172817]' : 'text-gray-400'}`}>
                  {step.label}
                </p>
                <p className="text-xs text-gray-500">{hist?.note || step.desc}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
