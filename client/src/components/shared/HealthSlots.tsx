import type { HealthSlot } from '../../types'

interface HealthSlotsProps {
  health: HealthSlot[]
  compact?: boolean
  showValues?: boolean
  onSlotClick?: (index: number) => void
}

export function HealthSlots({ health, compact = false, showValues = false, onSlotClick }: HealthSlotsProps) {
  const slots = health.length ? health : []
  const remaining = slots.filter((slot) => !slot.marked).length

  return (
    <div className="flex flex-col gap-1">
      <div className={`flex gap-1 ${compact ? 'h-2' : 'h-4'}`}>
        {slots.map((slot, index) => {
          const marked = slot.marked
          return (
            <button
              key={index}
              type="button"
              onClick={() => onSlotClick?.(index)}
              title={`Slot ${index + 1}: ${slot.value} damage${marked ? ' — lost' : ''}`}
              aria-label={`Health slot ${index + 1} of ${slots.length}, value ${slot.value}${marked ? ', lost' : ', available'}`}
              className={`health-slot flex-1 border transition-colors ${
                marked
                  ? 'health-lost bg-red-950 border-red-900'
                  : index === 0
                    ? 'bg-red-700 border-red-500'
                    : index < 3
                      ? 'bg-amber-600 border-amber-500'
                      : 'bg-green-700 border-green-500'
              } ${onSlotClick ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
            >
              {showValues && !compact && (
                <span className="font-hud text-[0.6875rem] font-bold text-black/80">{slot.value}</span>
              )}
            </button>
          )
        })}
      </div>
      {!compact && (
        <div className="flex justify-between font-hud text-sm text-hud-muted">
          <span>{remaining} / {slots.length} slots</span>
          <span>{slots.reduce((sum, slot) => (slot.marked ? sum : sum + slot.value), 0)} HP remaining</span>
        </div>
      )}
    </div>
  )
}
