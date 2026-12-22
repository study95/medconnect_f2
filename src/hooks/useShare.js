import { useState, useCallback } from 'react'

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

    // When rich card metadata is provided (Doctor / Hospital), open the ShareModal
    // so users can preview & share the branded Digital Visiting Card PNG + QR or share link.
    if (card) {
      setShareData(payload)
      setShareModalOpen(true)
      return
    }

    // Use native Web Share API if available for simple link shares
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title,
          text: text ? `${title} - ${text}` : title,
          url,
        })
        return
      } catch (err) {
        if (err.name === 'AbortError' || err.name === 'NotAllowedError') {
          return
        }
      }
    }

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
    closeShareModal
  }
}
