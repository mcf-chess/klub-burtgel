interface Props { steps: string[]; current: number; onSelect?: (step: number) => void }

export function Steps({ steps, current, onSelect }: Props) {
  return (
    <nav aria-label="Бүртгэлийн алхам">
      <ol className="flex gap-1.5 sm:gap-2">
        {steps.map((name, i) => (
          <li key={name} className="flex-1">
            <button type="button" disabled={!onSelect} onClick={() => onSelect?.(i)}
              aria-label={`${i + 1}-р алхам: ${name}`} aria-current={i === current ? 'step' : undefined}
              className={`w-full border-t-4 pt-2 pb-1 text-left text-sm disabled:cursor-default ${
                i === current ? 'border-blue font-semibold text-ink' : i < current ? 'border-blue text-soft' : 'border-line text-soft'}`}>
              <span className="max-md:hidden">{name}</span>
            </button>
          </li>
        ))}
      </ol>
      {current < steps.length && (
        <p className="mt-1 text-sm text-soft md:hidden">{steps.length} алхмын {current + 1}: <span className="font-semibold text-ink">{steps[current]}</span></p>
      )}
    </nav>
  )
}
