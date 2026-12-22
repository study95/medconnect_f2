// SubscriptionContext.jsx — Provides subscription status to all components
import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { getSubscriptionStatus, getHospitalBillingOverview, getUnreadCount, getPopupNotifications } from '../api/subscriptionApi'

if (!window.__SubscriptionContext) {
  window.__SubscriptionContext = createContext(null)
}
const SubscriptionContext = window.__SubscriptionContext

export function SubscriptionProvider({ children }) {
  const { user, isDoctor, isAdmin, isManager, getRoles, isLoggedIn } = useAuth()
  const roles = getRoles ? getRoles() : []
  const isHospital = roles.includes('hospital') || roles.includes('manager') || Boolean(isManager)

  const [subscriptionData, setSubscriptionData] = useState({
    hasAccess: true,
    daysRemaining: null,
    totalDays: null,
    expiryDate: null,
    showWarning: false,
    isTrial: false,
    isExpired: false,
    hasNoPlan: false,
    hasPreviousSubscription: false,
    isPendingVerification: false,
    entityType: null,
    planName: null,
    subscription: null,
    trial: null,
    loaded: false,
  })

  const [unreadCount, setUnreadCount] = useState(0)
  const [popupNotifications, setPopupNotifications] = useState([])
  const [popupDismissed, setPopupDismissed] = useState(false)

  // Load initial subscription status from user data if available
  useEffect(() => {
    if (user?.subscription_status) {
      const ss = user.subscription_status
      const isTrial = Boolean(ss.is_trial)
      const daysRemaining = ss.days_remaining != null ? Number(ss.days_remaining) : null
      const totalDays = ss.total_days != null ? Number(ss.total_days) : null
      const hasAccess = Boolean(ss.has_access)
      const hasPreviousSubscription = Boolean(
        ss.has_previous_subscription ?? (ss.subscription || ss.trial || (daysRemaining !== null && daysRemaining > 0))
      )
      const isPendingVerification = Boolean(ss.is_pending_verification || ss.is_checkout_locked || user.is_checkout_locked)
      const hasNoPlan = !hasAccess && !hasPreviousSubscription && !isPendingVerification
      const isExpired = !hasNoPlan && (!hasAccess || (daysRemaining !== null && daysRemaining <= 0))

      setSubscriptionData({
        hasAccess,
        daysRemaining,
        totalDays,
        expiryDate: ss.expiry_date || null,
        showWarning: hasAccess && (Boolean(ss.show_warning) || (daysRemaining !== null && daysRemaining > 0 && daysRemaining <= 3)),
        isTrial,
        isExpired,
        hasNoPlan,
        hasPreviousSubscription,
        isPendingVerification,
        entityType: isDoctor ? 'doctor' : (isHospital ? 'hospital' : null),
        planName: ss.subscription?.package_name || ss.subscription?.name || (isTrial ? (isHospital ? 'হাসপাতাল ফ্রি ট্রায়াল' : 'ডাক্তার ফ্রি ট্রায়াল') : null),
        subscription: ss.subscription,
        trial: ss.trial,
        loaded: true,
      })
    }
  }, [user, isDoctor, isHospital])

  // Fetch fresh subscription status for either Doctor or Hospital
  const refreshSubscription = useCallback(async () => {
    if (!isLoggedIn || isAdmin) return

    if (isDoctor) {
      try {
        const res = await getSubscriptionStatus()
        const data = res.data?.data
        if (data) {
          const isTrial = Boolean(data.is_trial || (!data.subscription && data.trial) || data.subscription?.plan?.tier === 'free')
          const daysRemaining = data.days_remaining != null ? Number(data.days_remaining) : null
          const totalDays = data.total_days != null ? Number(data.total_days) : null
          const hasAccess = Boolean(data.has_access)
          const hasPreviousSubscription = Boolean(
            data.has_previous_subscription ?? (data.subscription || data.trial || (daysRemaining !== null && daysRemaining > 0))
          )
          const isPendingVerification = Boolean(data.is_checkout_locked || data.pending_payment || data.has_pending_transaction)
          const hasNoPlan = !hasAccess && !hasPreviousSubscription && !isPendingVerification
          const isExpired = !hasNoPlan && (!hasAccess || (daysRemaining !== null && daysRemaining <= 0))

          setSubscriptionData({
            hasAccess,
            daysRemaining,
            totalDays,
            expiryDate: data.expiry_date || null,
            showWarning: hasAccess && (Boolean(data.show_warning) || (daysRemaining !== null && daysRemaining > 0 && daysRemaining <= 3)),
            isTrial,
            isExpired,
            hasNoPlan,
            hasPreviousSubscription,
            isPendingVerification,
            entityType: 'doctor',
            planName: data.subscription?.package?.name || data.subscription?.plan?.name || data.subscription?.package_name || (isTrial ? 'ডাক্তার ফ্রি ট্রায়াল' : null),
            subscription: data.subscription,
            trial: data.trial,
            loaded: true,
          })
        }
      } catch (err) {
        console.error('Failed to fetch doctor subscription status', err)
      }
    } else if (isHospital) {
      try {
        const res = await getHospitalBillingOverview()
        const overview = res?.data || res
        if (overview) {
          const banners = overview.banners || {}
          const status = overview.status || overview.current_plan?.status || 'none'
          const isTrial = Boolean(banners.is_trial) || status === 'trialing' || overview.current_plan?.plan?.tier === 'free'
          const daysRemaining = banners.days_remaining != null ? Number(banners.days_remaining) : null
          const totalDays = banners.total_days != null ? Number(banners.total_days) : null
          const hasPreviousSubscription = Boolean(
            banners.has_previous_subscription ?? (overview.current_plan || status === 'expired' || status === 'canceled')
          )
          const isPendingVerification = Boolean(overview.is_checkout_locked) || Boolean(banners.is_pending_verification) || Boolean(overview.pending_payment)
          const hasNoPlan = (!overview.current_plan && status === 'none') && !hasPreviousSubscription && !isPendingVerification
          const isExpired = !hasNoPlan && (Boolean(banners.is_expired) || status === 'expired' || status === 'canceled' || (daysRemaining !== null && daysRemaining <= 0))
          const hasAccess = (status === 'active' || status === 'trialing') && !isExpired && !hasNoPlan

          setSubscriptionData({
            hasAccess,
            daysRemaining,
            totalDays,
            expiryDate: banners.ends_at ? new Date(banners.ends_at).toLocaleDateString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' }) : null,
            showWarning: hasAccess && (Boolean(banners.is_expiring_soon) || (daysRemaining !== null && daysRemaining > 0 && daysRemaining <= 3)),
            isTrial,
            isExpired,
            hasNoPlan,
            hasPreviousSubscription,
            isPendingVerification,
            entityType: 'hospital',
            planName: overview.current_plan?.plan?.name || (isTrial ? 'হাসপাতাল ফ্রি ট্রায়াল' : null),
            subscription: overview.current_plan,
            trial: isTrial ? overview.current_plan : null,
            loaded: true,
          })
        }
      } catch (err) {
        console.error('Failed to fetch hospital subscription status', err)
      }
    }
  }, [isLoggedIn, isAdmin, isDoctor, isHospital])

  // Fetch unread notification count (only for doctor/hospital legacy consumers; NotificationDropdown owns global React Query state)
  const refreshUnreadCount = useCallback(async () => {
    if (!isLoggedIn || isAdmin) return
    try {
      const res = await getUnreadCount()
      const count = Number(res.data?.unread_count ?? res.data?.count ?? res.data?.data?.unread_count ?? res.data?.data?.count ?? 0)
      setUnreadCount(count)
    } catch (err) {}
  }, [isLoggedIn, isAdmin])

  // Fetch popup notifications on login (providers only; admin receives critical alerts in Bell/Toast)
  const fetchPopups = useCallback(async () => {
    if (!isLoggedIn || isAdmin || popupDismissed) return
    try {
      const res = await getPopupNotifications()
      setPopupNotifications(res.data?.data || [])
    } catch (err) {}
  }, [isLoggedIn, isAdmin, popupDismissed])

  useEffect(() => {
    if (isLoggedIn) {
      refreshSubscription()
      refreshUnreadCount()
      fetchPopups()
    }
  }, [isLoggedIn, refreshSubscription, refreshUnreadCount, fetchPopups])

  const dismissPopups = () => {
    setPopupDismissed(true)
    setPopupNotifications([])
  }

  // Admins and non-provider roles always have access
  const hasActiveSubscription = isAdmin || (!isDoctor && !isHospital) || subscriptionData.hasAccess

  const value = {
    ...subscriptionData,
    hasActiveSubscription,
    isDoctor,
    isHospital,
    refreshSubscription,
    unreadCount,
    refreshUnreadCount,
    popupNotifications,
    dismissPopups,
  }

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  )
}

const defaultSubscription = {
  hasAccess: true,
  daysRemaining: null,
  totalDays: null,
  expiryDate: null,
  showWarning: false,
  isTrial: false,
  isExpired: false,
  hasNoPlan: false,
  hasPreviousSubscription: false,
  isPendingVerification: false,
  entityType: null,
  planName: null,
  subscription: null,
  trial: null,
  loaded: true,
  hasActiveSubscription: true,
  isDoctor: false,
  isHospital: false,
  refreshSubscription: () => {},
  unreadCount: 0,
  refreshUnreadCount: () => {},
  popupNotifications: [],
  dismissPopups: () => {},
}

export function useSubscription() {
  const context = useContext(SubscriptionContext)
  if (!context) {
    return defaultSubscription
  }
  return context
}
