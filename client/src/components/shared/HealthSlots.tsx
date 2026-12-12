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
  const slotValues = [...new Set(slots.map((slot) => slot.value))]
  const perSlot = slotValues.length === 1 ? `${slotValues[0]} each` : 'mixed'
  const hpRemaining = slots.reduce((sum, slot) => (slot.marked ? sum : sum + slot.value), 0)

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
              aria-label={`Health slot ${index + 1} of ${slots.length}, worth ${slot.value} damage${marked ? ', lost' : ', available'}`}
              className={`health-slot flex-1 border transition-colors ${
                marked
                  ? 'health-lost bg-red-950 border-red-900'
                  : index === 0
                    ? 'bg-red-700 border-red-500'
                    : index < 3
                      ? 'bg-amber-600 border-amber-500'
                      : 'bg-green-700 border-green-500'
              } ${onSlotClick ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
            />
          )
        })}
      </div>
      {!compact && (
        <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5 font-hud text-sm text-hud-muted">
          <span>
            {remaining} / {slots.length} slots
            {showValues ? ` · ${perSlot}` : ''}
          </span>
          <span>{hpRemaining} HP remaining</span>
        </div>
      )}
    </div>
  )
}
