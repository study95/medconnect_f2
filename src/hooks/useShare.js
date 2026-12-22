import { useState, useCallback } from 'react'

export function buildShareMessage(data) {
  const title = (data?.card?.name || data?.title || 'Doctor Booklet').trim()
  const url = data?.url || (typeof window !== 'undefined' ? window.location.href : '')
  const card = data?.card

  let details = ''
  if (card?.type === 'doctor') {
    const parts = [card.degree, card.subtitle]
      .map((s) => (s || '').trim())
      .filter(Boolean)
    details = parts.join(' • ')
  } else if (card?.type === 'hospital') {
    const parts = [
      card.location,
      card.hotline ? `হটলাইন: ${card.hotline}` : '',
    ]
      .map((s) => (s || '').trim())
      .filter(Boolean)
    details = parts.join(' • ')
  } else if (data?.text) {
    details = String(data.text).trim()
  }

  const textWithoutUrl = [title, details].filter(Boolean).join('\n')
  const fullText = [title, details, url].filter(Boolean).join('\n')

  return { title, details, url, textWithoutUrl, fullText }
}

export default function useShare() {
  const [shareModalOpen, setShareModalOpen] = useState(false)
  const [shareData, setShareData] = useState(null)

  const triggerShare = useCallback(async (data) => {
    const title = data?.title || 'Doctor Booklet'
    const text = data?.text || ''
    const url = data?.url || window.location.href
    const image = data?.image || ''
    const card = data?.card || null

    const payload = { title, text, url, image, card }
    const formatted = buildShareMessage(payload)

    // Use native mobile share sheet directly when supported (clean & simple, no cluttered modal)
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: formatted.title,
          text: formatted.textWithoutUrl,
          url: formatted.url,
        })
        return
      } catch (err) {
        if (err?.name === 'AbortError' || err?.name === 'NotAllowedError') {
          return
        }
      }
    }

    // Fallback: clean minimal ShareModal for desktop or browsers without Web Share API
    setShareData(payload)
    setShareModalOpen(true)
  }, [])

  const closeShareModal = useCallback(() => {
    setShareModalOpen(false)
  }, [])

  return {
    triggerShare,
    shareModalOpen,
    shareData,
    closeShareModal,
  }
}
