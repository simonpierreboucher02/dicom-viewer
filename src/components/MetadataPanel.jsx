import { useState, useMemo } from 'react'

// Tag group prefixes
const GROUPS = {
  Patient: ['x0010'],
  Study: ['x0008', 'x0020'],
  Series: ['x0018', 'x00185'],
  Image: ['x0028', 'x7fe0'],
}

function getGroup(tag) {
  for (const [group, prefixes] of Object.entries(GROUPS)) {
    if (prefixes.some((p) => tag.startsWith(p))) return group
  }
  return 'Other'
}

export default function MetadataPanel({ tags }) {
  const [search, setSearch] = useState('')
  const [collapsed, setCollapsed] = useState({})

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return (tags || []).filter(
      (t) =>
        t.tag.toLowerCase().includes(q) ||
        t.keyword.toLowerCase().includes(q) ||
        t.value.toLowerCase().includes(q)
    )
  }, [tags, search])

  const grouped = useMemo(() => {
    const groups = {}
    for (const t of filtered) {
      const g = getGroup(t.tag)
      if (!groups[g]) groups[g] = []
      groups[g].push(t)
    }
    return groups
  }, [filtered])

  const toggleGroup = (name) => {
    setCollapsed((c) => ({ ...c, [name]: !c[name] }))
  }

  if (!tags || tags.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500 text-sm">
        No metadata available
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-gray-700">
        <input
          type="text"
          placeholder="Search tags…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200 placeholder-gray-500 outline-none focus:border-blue-500"
        />
      </div>
      <div className="flex-1 overflow-y-auto min-h-0">
        {Object.entries(grouped).map(([groupName, items]) => (
          <div key={groupName}>
            <button
              onClick={() => toggleGroup(groupName)}
              className="w-full flex items-center gap-2 px-3 py-1.5 bg-gray-800 hover:bg-gray-750 text-xs font-semibold text-gray-400 uppercase tracking-wider sticky top-0 z-10"
            >
              <span>{collapsed[groupName] ? '▶' : '▼'}</span>
              {groupName}
              <span className="ml-auto text-gray-600 normal-case font-normal">
                {items.length} tags
              </span>
            </button>
            {!collapsed[groupName] && (
              <table className="w-full text-xs">
                <tbody>
                  {items.map((t) => (
                    <tr key={t.tag} className="border-b border-gray-800 hover:bg-gray-800/50">
                      <td className="px-3 py-1 text-gray-500 font-mono whitespace-nowrap w-32">
                        ({t.tag.slice(1, 5)},{t.tag.slice(5)})
                      </td>
                      <td className="px-2 py-1 text-blue-300 whitespace-nowrap w-48">
                        {t.keyword !== t.tag ? t.keyword : ''}
                      </td>
                      <td className="px-2 py-1 text-gray-300 break-all">{t.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="text-center text-gray-500 text-sm mt-8">No matching tags</p>
        )}
      </div>
    </div>
  )
}
