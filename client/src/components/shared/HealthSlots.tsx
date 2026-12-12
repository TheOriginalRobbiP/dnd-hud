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
              className={`flex-1 border transition-colors ${
                marked
                  ? 'bg-red-950 border-red-900'
                  : index === 0
                    ? 'bg-red-700 border-red-500'
                    : index < 3
                      ? 'bg-amber-600 border-amber-500'
                      : 'bg-green-700 border-green-500'
              } ${onSlotClick ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
            >
              {showValues && !compact && (
                <span className="font-hud text-[9px] text-black/70">{slot.value}</span>
              )}
            </button>
          )
        })}
      </div>
      {!compact && (
        <div className="flex justify-between font-hud text-xs text-hud-muted">
          <span>{remaining} / {slots.length} slots</span>
          <span>{slots.reduce((sum, slot) => (slot.marked ? sum : sum + slot.value), 0)} HP remaining</span>
        </div>
      )}
    </div>
  )
}
