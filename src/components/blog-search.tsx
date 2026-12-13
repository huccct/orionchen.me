'use client'

import { Search, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { PublishedPost } from '@/lib/posts'

type Entry = Pick<PublishedPost, 'title' | 'slug' | 'summary' | 'tags' | 'date'>

export function searchPosts(posts: Entry[], query: string) {
  const terms = query.normalize('NFKC').toLowerCase().match(/\S+/g)
  if (!terms) return null
  return posts.filter(({ title, summary, tags }) => {
    const text = [title, summary, ...tags].join(' ').normalize('NFKC').toLowerCase()
    return terms.every((term) => text.includes(term))
  })
}

export function BlogSearch({
  posts,
  pathPrefix,
  children,
}: {
  posts: Entry[]
  pathPrefix: string
  children: ReactNode
}) {
  const en = pathPrefix === '/en'
  const input = useRef<HTMLInputElement>(null)
  const first = useRef<HTMLAnchorElement>(null)
  const [query, setQuery] = useState('')
  const results = searchPosts(posts, query)

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (
        event.key !== '/' ||
        event.defaultPrevented ||
        event.isComposing ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      )
        return
      if (
        event.target instanceof HTMLElement &&
        event.target.closest('input, textarea, [contenteditable]')
      )
        return
      event.preventDefault()
      input.current?.focus()
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  function clear() {
    setQuery('')
    input.current?.focus()
  }

  return (
    <div className="writing-main">
      <search className="bg-card border-border text-muted-foreground focus-within:border-accent focus-within:ring-accent mb-6 flex items-center gap-3 rounded-xs border px-4 focus-within:ring-1">
        <Search aria-hidden="true" size={17} />
        <input
          ref={input}
          type="search"
          aria-keyshortcuts="/"
          aria-label={en ? 'Search article titles, summaries and tags' : '搜索文章标题、摘要或标签'}
          placeholder={en ? 'Search all articles' : '搜索标题、摘要或标签'}
          className="text-foreground placeholder:text-muted-foreground h-12 min-w-0 flex-1 bg-transparent text-base outline-none md:text-sm [&::-webkit-search-cancel-button]:hidden"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return
            if (event.key === 'Escape') {
              event.preventDefault()
              event.stopPropagation()
              if (query) clear()
              else input.current?.blur()
            }
            if (event.key === 'Enter') first.current?.click()
          }}
        />
        {!query ? (
          <kbd aria-hidden="true">/</kbd>
        ) : (
          <button
            type="button"
            aria-label={en ? 'Clear search' : '清空搜索'}
            className="hover:text-accent grid size-11 cursor-pointer place-items-center"
            onClick={clear}
          >
            <X size={17} aria-hidden="true" />
          </button>
        )}
      </search>
      <p role="status" className="text-muted-foreground text-sm">
        {results &&
          (results.length
            ? en
              ? `${results.length} ${results.length === 1 ? 'result' : 'results'}`
              : `找到 ${results.length} 篇文章`
            : en
              ? 'No matches. Try another keyword.'
              : '没有找到文章，换个关键词试试。')}
      </p>
      {results ? (
        <ul>
          {results.map((post, index) => (
            <li key={post.slug} className="border-border border-b">
              <Link
                href={`${pathPrefix}/blog/${post.slug}`}
                ref={index === 0 ? first : null}
                className="text-title hover:text-accent block py-5 wrap-anywhere"
              >
                <div className="text-muted-foreground mb-2 flex flex-wrap gap-x-3 text-xs">
                  <time dateTime={post.date} className="font-mono">
                    {post.date}
                  </time>
                  {post.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
                <h2 className="font-serif text-xl leading-relaxed">{post.title}</h2>
                {post.summary && (
                  <p className="text-summary mt-2 text-[15px] leading-[1.85]">{post.summary}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        children
      )}
    </div>
  )
}
