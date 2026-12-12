import type { Crawler } from '../../types'

export function AchievementsTab({ crawler }: { crawler: Crawler }) {
  return (
    <div className="flex flex-col gap-3 max-w-4xl">
      <div className="font-hud text-xs text-hud-muted tracking-widest">ACHIEVEMENTS · {crawler.achievements.length}</div>
      {crawler.achievements.length === 0 ? (
        <div className="border border-dashed border-hud-border p-8 text-center font-hud text-xs text-hud-muted italic">
          No achievements yet. The System is watching.
        </div>
      ) : (
        crawler.achievements.map((achievement) => (
          <div key={achievement.id} className="border border-hud-border bg-hud-panel p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-hud text-sm text-hud-accent">{achievement.name}</div>
              <div className="font-hud text-[10px] text-hud-muted uppercase">{achievement.tier}</div>
            </div>
            <div className="font-hud text-[10px] text-hud-muted mt-1">{achievement.description}</div>
            {achievement.reward && <div className="font-hud text-[10px] text-yellow-400 mt-1">Reward: {achievement.reward}</div>}
          </div>
        ))
      )}
    </div>
  )
}
