'use client'

import { useId, useState } from 'react'
import type { Work } from '@/content/schemas'
import type { Dictionary } from '@/i18n/get-dictionary'
import { WorkCard } from './work-card'

const KINDS = ['all', 'code', 'documentary', 'writing'] as const

export function WorksFilter({
  labels,
  pathPrefix = '',
  works,
}: {
  labels: Dictionary['works']
  pathPrefix?: string
  works: Work[]
}) {
  const name = useId()
  const [kind, setKind] = useState<(typeof KINDS)[number]>('all')
  const filters = KINDS.map((key) => ({
    key,
    count: key === 'all' ? works.length : works.filter((work) => work.type === key).length,
  })).filter(({ count }) => count > 0)

  return (
    <>
      {filters.length > 2 && (
        <fieldset className="work-filters">
          <legend className="sr-only">
            {works[0]?.lang === 'zh' ? '按类型筛选作品' : 'Filter works by type'}
          </legend>
          {filters.map(({ key, count }) => (
            <label key={key}>
              <input
                className="sr-only"
                name={name}
                type="radio"
                value={key}
                checked={kind === key}
                onChange={() => setKind(key)}
              />
              {labels.filters[key]}
              <span>{String(count).padStart(2, '0')}</span>
            </label>
          ))}
        </fieldset>
      )}
      <div className="work-directory">
        {works.map((work, index) =>
          kind === 'all' || work.type === kind ? (
            <WorkCard
              key={work.slug}
              labels={labels}
              pathPrefix={pathPrefix}
              work={work}
              index={index}
            />
          ) : null
        )}
      </div>
    </>
  )
}
