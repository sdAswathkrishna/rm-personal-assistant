import { useState } from 'react'
import { NavLink } from 'react-router-dom'

const navSections = [
  {
    label: 'TODAY',
    items: [
      { label: 'Morning Briefing', to: '/' },
      { label: 'Priority Stack', to: '/priority', badge: '4', hot: true },
      { label: 'Inbox', to: '/email', badge: '23' },
      { label: 'Voice Intelligence', to: '/voice-intelligence' },
      { label: 'Avatar Meetings', to: '/avatar-meetings' },
    ]
  },
]

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <nav
      className="bg-bg-sidebar border-r border-border-dim flex flex-col h-screen overflow-y-auto flex-shrink-0 transition-all duration-200"
      style={{ width: collapsed ? 48 : 224, fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif" }}
    >
      {/* Logo + toggle row */}
      <div className={`border-b border-border-dim flex-shrink-0 flex items-center ${collapsed ? 'px-3 py-5 justify-center' : 'px-4 py-5 justify-between'}`}>
        {!collapsed && (
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 rounded-full bg-accent flex-shrink-0" />
              <span className="text-[11px] font-bold tracking-widest text-text-primary uppercase">IDFC FIRST</span>
            </div>
            <p className="text-[10px] text-text-muted tracking-wide">AI Workspace</p>
          </div>
        )}
        <button
          onClick={() => setCollapsed(v => !v)}
          className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/[0.06] text-text-muted hover:text-text-primary transition-colors flex-shrink-0"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            {collapsed ? (
              <>
                <path d="M4 2l4 4-4 4" />
              </>
            ) : (
              <>
                <path d="M8 2L4 6l4 4" />
              </>
            )}
          </svg>
        </button>
      </div>

      {/* Nav sections */}
      {!collapsed && navSections.map(section => (
        <div key={section.label} className="py-3">
          <p className="px-4 mb-1 text-[9px] font-bold text-text-muted tracking-widest uppercase">{section.label}</p>
          {section.items.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center justify-between px-4 py-[7px] text-[12.5px] transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white/[0.07] text-text-primary'
                    : 'text-text-secondary hover:bg-white/[0.04] hover:text-text-primary'
                }`
              }
            >
              <span>{item.label}</span>
              {item.badge && (
                <span className={`text-[10px] rounded-full px-[6px] py-px ${item.hot ? 'bg-accent-muted text-accent' : 'bg-white/[0.06] text-text-muted'}`}>
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </div>
      ))}

      {/* Collapsed state: show dot indicator only */}
      {collapsed && (
        <div className="flex-1 flex flex-col items-center pt-4 gap-3">
          <div className="w-1.5 h-1.5 rounded-full bg-accent" />
        </div>
      )}
    </nav>
  )
}
