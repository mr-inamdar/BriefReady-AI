import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { MOTION } from '../../styles/tokens'
import type {
  BriefListItem,
  SectionDefinition,
} from '../../types/briefEditor'
import { Badge, Button } from '../ui'

export interface EditorSectionCardProps {
  section: SectionDefinition
  value: string | BriefListItem[]
  isDirty: boolean
  onChangeProse: (next: string) => void
  onChangeList: (next: BriefListItem[]) => void
}

export function EditorSectionCard({
  section,
  value,
  isDirty,
  onChangeProse,
  onChangeList,
}: EditorSectionCardProps) {
  const [isOpen, setIsOpen] = useState(true)
  const [newItemText, setNewItemText] = useState('')

  const items = Array.isArray(value) ? value : []
  const prose = typeof value === 'string' ? value : ''

  const handleAddItem = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = newItemText.trim()
    if (!trimmed) return
    onChangeList([
      ...items,
      {
        id: `${section.key}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: trimmed,
      },
    ])
    setNewItemText('')
  }

  const handleUpdateItem = (id: string, text: string) => {
    onChangeList(items.map((item) => (item.id === id ? { ...item, text } : item)))
  }

  const handleRemoveItem = (id: string) => {
    onChangeList(items.filter((item) => item.id !== id))
  }

  return (
    <section
      id={`section-${section.key}`}
      aria-labelledby={`heading-${section.key}`}
      className="scroll-mt-28 rounded-[24px] bg-white/76 backdrop-blur-2xl border border-white/90 shadow-[0_14px_38px_-16px_rgba(58,15,52,0.12),inset_0_1px_0_rgba(255,255,255,0.95)] transition-all duration-250 hover:shadow-[0_20px_48px_-16px_rgba(58,15,52,0.16),inset_0_1px_0_rgba(255,255,255,1)]"
    >
      {/* Section Header */}
      <div className="flex items-center justify-between gap-4 px-5 sm:px-7 py-5">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="flex items-start gap-3.5 text-left min-w-0 flex-1 cursor-pointer group"
        >
          <span className="font-editorial text-2xl sm:text-[28px] leading-none text-[#EAAA00] pt-0.5 shrink-0">
            {section.number}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id={`heading-${section.key}`}
                className="font-editorial text-2xl sm:text-[28px] leading-tight text-[#3A0F34] group-hover:text-[#704466] transition-colors"
              >
                {section.title}
              </h2>
              {isDirty && (
                <Badge variant="marigold" dot>
                  Edited
                </Badge>
              )}
            </div>
            <p className="mt-1 text-xs text-[#777780]">{section.description}</p>
          </div>
        </button>

        <div className="flex items-center gap-2.5 shrink-0">
          {section.kind === 'list' && (
            <Badge variant="pale">{items.length}</Badge>
          )}
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-label={isOpen ? `Collapse ${section.title}` : `Expand ${section.title}`}
            className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-full bg-[#DDE3E8]/60 border border-white text-[#3A0F34] hover:bg-[#DDE3E8] transition-colors cursor-pointer"
          >
            <motion.span
              animate={{ rotate: isOpen ? 180 : 0 }}
              transition={{ duration: 0.22, ease: MOTION.easeOut }}
              className="inline-flex"
            >
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </motion.span>
          </button>
        </div>
      </div>

      {/* Collapsible Editing Body */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.26, ease: MOTION.easeOut }}
            className="overflow-hidden"
          >
            <div className="px-5 sm:px-7 pb-6 pt-2 border-t border-[#3A0F34]/[0.06]">
              {section.kind === 'prose' ? (
                <textarea
                  aria-label={section.title}
                  value={prose}
                  onChange={(e) => onChangeProse(e.target.value)}
                  rows={4}
                  placeholder={section.placeholder}
                  className="w-full rounded-2xl bg-[#F7F4EF]/75 p-4 text-sm sm:text-[15px] leading-relaxed text-[#211A20] placeholder:text-[#777780]/75 border border-[#3A0F34]/10 focus:bg-white focus:border-[#3A0F34]/35 focus:outline-none focus:shadow-[0_0_0_3px_rgba(58,15,52,0.08)] resize-y transition-all"
                />
              ) : (
                <div className="space-y-3 pt-1">
                  {items.length > 0 && (
                    <ul className="space-y-2">
                      <AnimatePresence initial={false}>
                        {items.map((item, index) => (
                          <motion.li
                            key={item.id}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2, ease: MOTION.easeOut }}
                            className="group/item flex items-center gap-2.5 rounded-2xl bg-[#F7F4EF]/85 border border-[#3A0F34]/[0.08] px-3.5 py-2 focus-within:bg-white focus-within:border-[#3A0F34]/30 transition-all"
                          >
                            <span className="text-[11px] font-semibold text-[#EAAA00] w-5 shrink-0">
                              {String(index + 1).padStart(2, '0')}
                            </span>
                            <input
                              type="text"
                              value={item.text}
                              onChange={(e) => handleUpdateItem(item.id, e.target.value)}
                              aria-label={`${section.title} item ${index + 1}`}
                              className="flex-1 bg-transparent text-sm text-[#211A20] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.id)}
                              aria-label={`Remove item ${index + 1}`}
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#777780] hover:text-rose-700 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </motion.li>
                        ))}
                      </AnimatePresence>
                    </ul>
                  )}

                  {/* Add new requirement / item */}
                  <form onSubmit={handleAddItem} className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    <input
                      type="text"
                      value={newItemText}
                      onChange={(e) => setNewItemText(e.target.value)}
                      placeholder={section.placeholder}
                      aria-label={`New ${section.title} item`}
                      className="flex-1 h-10 rounded-full bg-white/85 px-4 text-sm text-[#211A20] placeholder:text-[#777780]/75 border border-[#3A0F34]/12 focus:bg-white focus:border-[#3A0F34]/40 focus:outline-none focus:shadow-[0_0_0_3px_rgba(58,15,52,0.08)] transition-all"
                    />
                    <Button
                      type="submit"
                      variant="secondary"
                      size="sm"
                      leftIcon={<Plus className="h-3.5 w-3.5 text-[#3A0F34]" />}
                      className="h-10 px-4 shrink-0"
                    >
                      Add Item
                    </Button>
                  </form>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
