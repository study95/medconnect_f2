import React, { useState, useEffect, useMemo } from 'react'
import { 
  Users, 
  UserPlus, 
  ShieldCheck, 
  ShieldAlert, 
  CheckCircle2, 
  Ban,
  Wallet,
  Phone,
  Mail,
  Copy,
  Check,
  RefreshCw,
  Clock,
  Sparkles,
  Award,
  Layers,
  ArrowUpRight,
  Percent
} from 'lucide-react'
import { toast } from 'react-hot-toast'
import { useAdminAgents, useUpdateAdminAgentStatus } from '../../../features/adminAgent/useAdminAgentQueries'
import AgentCreateModal from '../../../features/adminAgent/components/AgentCreateModal'
import AgentCommissionOverrideModal from '../../../features/adminAgent/components/AgentCommissionOverrideModal'
import AgentStatusActionModal from '../../../features/adminAgent/components/AgentStatusActionModal'
import ListToolbar from '../../../components/admin/ListToolbar'
import TableFooter from '../../../components/admin/TableFooter'
import EmptyState from '../../../components/common/EmptyState'
import { TableSkeleton } from '../../../components/common/Skeletons'
import CompactUlid from '../../../components/common/CompactUlid'
import useTableUrlFilters from '../../../hooks/useTableUrlFilters'

export default function AgentDirectoryPage() {
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [commissionAgent, setCommissionAgent] = useState(null)
  const [statusModalState, setStatusModalState] = useState({ open: false, agent: null, targetStatus: 'suspended' })
  const [showFilters, setShowFilters] = useState(false)
  const [actionInProgress, setActionInProgress] = useState(null)

  // Enterprise URL & session-synchronized filters
  const {
    filters,
    setFilter,
    resetFilters,
    search,
    setSearch,
    debouncedSearch,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    hasActiveFilters,
  } = useTableUrlFilters({
    initialFilters: {
      statusFilter: '',
    },
    aliases: {
      statusFilter: ['status'],
    },
    storageKey: 'admin_agents_filters',
    defaultPerPage: 15,
  })

  const { statusFilter } = filters
  const setStatusFilter = (val) => setFilter('statusFilter', val)

  const queryParams = useMemo(() => {
    const params = { page: currentPage, per_page: perPage }
    if (statusFilter) params.status = statusFilter
    if (debouncedSearch && debouncedSearch.trim()) params.search = debouncedSearch.trim()
    return params
  }, [currentPage, perPage, statusFilter, debouncedSearch])

  const {
    agents,
    total,
    isLoading: loading,
    isFetching: refreshing,
    isError,
    error,
    refetch: fetchAgents,
  } = useAdminAgents(queryParams)

  const updateStatusMutation = useUpdateAdminAgentStatus()

  useEffect(() => {
    if (isError) {
      console.error('Failed to load agents:', error)
      toast.error(error?.response?.data?.message || 'Failed to fetch field agents list.', {
        id: 'admin-agents-error',
      })
    }
  }, [isError, error])

  const handleToggleStatus = (agent) => {
    const newStatus = agent.status === 'active' ? 'suspended' : 'active'
    setStatusModalState({ open: true, agent, targetStatus: newStatus })
  }

  const handleConfirmStatusUpdate = async (reasonText) => {
    const { agent, targetStatus } = statusModalState
    if (!agent) return
    setActionInProgress(agent.id)
    try {
      await updateStatusMutation.mutateAsync({
        id: agent.id,
        status: targetStatus,
        reason: reasonText || (targetStatus === 'suspended' ? 'Suspended by admin governance' : null),
      })
      toast.success(
        targetStatus === 'active'
          ? `Agent ${agent.agent_code} successfully activated!`
          : `Agent ${agent.agent_code} suspended.`
      )
      setStatusModalState({ open: false, agent: null, targetStatus: 'suspended' })
    } catch (err) {
      console.error('Failed to toggle agent status:', err)
      toast.error(err?.response?.data?.message || 'Failed to update agent status.')
    } finally {
      setActionInProgress(null)
    }
  }

  const clearFilters = () => {
    resetFilters()
  }

  // Calculate live stats
  const stats = useMemo(() => {
    const totalCount = total || agents.length
    const activeCount = agents.filter(a => a.status === 'active').length
    const suspendedCount = agents.filter(a => a.status === 'suspended').length
    const withWalletsCount = agents.filter(a => Boolean(a.ledger_account_id || a.ledger_account)).length

    return { totalCount, activeCount, suspendedCount, withWalletsCount }
  }, [total, agents])

  const getInitials = (name) => {
    if (!name) return 'AG'
    const parts = name.trim().split(' ')
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
    return name.slice(0, 2).toUpperCase()
  }

  return (
    <div className="admin-container ag-page-container" style={{ animation: 'fadeIn 0.3s ease-out' }}>
      {/* ── Page Header ── */}
      <div className="admin-page-header ag-page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="ag-header-icon" style={{ 
              fontSize: 22, 
              width: 44, 
              height: 44, 
              borderRadius: 12, 
              background: 'linear-gradient(135deg, rgba(0, 184, 117, 0.15) 0%, rgba(2, 132, 199, 0.15) 100%)',
              border: '1px solid rgba(0, 184, 117, 0.3)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              💼
            </span>
            <div style={{ minWidth: 0 }}>
              <h2 className="admin-page-title ag-header-title" style={{ color: 'var(--admin-text)', margin: 0, fontSize: 24, fontWeight: 800 }}>
                Field Agent Directory
              </h2>
              <p className="admin-page-subtitle ag-header-sub" style={{ color: 'var(--admin-text-muted)', margin: '4px 0 0', fontSize: 13 }}>
                Governance, liability ledger accounts, commission tiers, and territory performance
              </p>
            </div>
          </div>
        </div>

        <div className="admin-page-actions ag-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            onClick={() => setCreateModalOpen(true)}
            className="admin-btn admin-btn-primary ag-add-btn"
            style={{
              height: 42,
              padding: '0 20px',
              borderRadius: 10,
              fontWeight: 700,
              fontSize: 13,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              boxShadow: '0 4px 14px rgba(0, 184, 117, 0.3)',
            }}
          >
            <UserPlus size={16} />
            <span>+ Add New Agent</span>
          </button>
        </div>
      </div>

      {/* ── KPI Metric Stat Cards ── */}
      <div className="ag-kpi-grid" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 16,
        marginBottom: 20,
      }}>
        {/* Total Agents */}
        <div className="admin-card ag-kpi-card" style={{ padding: '18px 20px', borderRadius: 14, margin: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <span className="ag-kpi-label" style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Total Agents
            </span>
            <div className="ag-kpi-icon" style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(59, 130, 246, 0.1)', color: '#3B82F6', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Users size={18} />
            </div>
          </div>
          <div className="ag-kpi-val" style={{ fontSize: 28, fontWeight: 900, color: 'var(--admin-text)', marginTop: 8, letterSpacing: '-0.02em' }}>
            {stats.totalCount}
          </div>
          <div className="ag-kpi-sub" style={{ fontSize: 12, color: 'var(--admin-text-muted)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
            <span>Registered field workforce</span>
          </div>
        </div>

        {/* Active Agents */}
        <div className="admin-card ag-kpi-card" style={{ padding: '18px 20px', borderRadius: 14, margin: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <span className="ag-kpi-label" style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Active Agents
            </span>
            <div className="ag-kpi-icon" style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(16, 185, 129, 0.1)', color: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="ag-kpi-val" style={{ fontSize: 28, fontWeight: 900, color: '#10B981', marginTop: 8, letterSpacing: '-0.02em' }}>
            {stats.activeCount}
          </div>
          <div className="ag-kpi-sub" style={{ fontSize: 12, color: 'var(--admin-text-muted)', marginTop: 4 }}>
            <span>Authorized to submit providers</span>
          </div>
        </div>

        {/* Suspended Agents */}
        <div className="admin-card ag-kpi-card" style={{ padding: '18px 20px', borderRadius: 14, margin: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <span className="ag-kpi-label" style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Suspended
            </span>
            <div className="ag-kpi-icon" style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Ban size={18} />
            </div>
          </div>
          <div className="ag-kpi-val" style={{ fontSize: 28, fontWeight: 900, color: stats.suspendedCount > 0 ? '#EF4444' : 'var(--admin-text)', marginTop: 8, letterSpacing: '-0.02em' }}>
            {stats.suspendedCount}
          </div>
          <div className="ag-kpi-sub" style={{ fontSize: 12, color: 'var(--admin-text-muted)', marginTop: 4 }}>
            <span>Access temporarily blocked</span>
          </div>
        </div>

        {/* Ledger Wallets */}
        <div className="admin-card ag-kpi-card" style={{ padding: '18px 20px', borderRadius: 14, margin: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <span className="ag-kpi-label" style={{ fontSize: 12, fontWeight: 700, color: 'var(--admin-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Ledger Wallets
            </span>
            <div className="ag-kpi-icon" style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(139, 92, 246, 0.1)', color: '#8B5CF6', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Wallet size={18} />
            </div>
          </div>
          <div className="ag-kpi-val" style={{ fontSize: 28, fontWeight: 900, color: '#8B5CF6', marginTop: 8, letterSpacing: '-0.02em' }}>
            {stats.withWalletsCount}
          </div>
          <div className="ag-kpi-sub" style={{ fontSize: 12, color: 'var(--admin-text-muted)', marginTop: 4 }}>
            <span>Auto-linked double-entry accounts</span>
          </div>
        </div>
      </div>

      {/* ── Enterprise Toolbar ── */}
      <ListToolbar
        className="ag-list-toolbar"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search agent by code, name, phone, email, or NID..."
        onRefresh={() => fetchAgents(true)}
        refreshing={refreshing || loading}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters(p => !p)}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        activeFilters={[
          statusFilter && { 
            key: 'status', 
            label: `Status: ${statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)}`, 
            onRemove: () => setStatusFilter('') 
          },
        ].filter(Boolean)}
      >
        <div className="ag-filter-field" style={{ minWidth: 160 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--admin-text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Status Filter
          </label>
          <select
            className="status-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              width: '100%',
              height: 40,
              background: 'var(--admin-card-bg)',
              border: '1px solid var(--admin-border)',
              color: 'var(--admin-text)',
              borderRadius: 8,
              padding: '0 12px',
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            <option value="">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
          </select>
        </div>
      </ListToolbar>

      {/* ── Main Table Card ── */}
      <div className="admin-card ag-list-card" style={{ overflow: 'hidden', marginTop: 16 }}>
        <div
          className="admin-card-header ag-card-header"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid var(--admin-border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h3 className="admin-card-title" style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--admin-text)' }}>
              Registered Agents
            </h3>
            <span style={{
              fontSize: 11,
              fontWeight: 800,
              background: 'rgba(0, 184, 117, 0.1)',
              color: '#00B875',
              padding: '3px 8px',
              borderRadius: 6,
            }}>
              {total} Total
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 12, color: 'var(--admin-text-muted)' }}>
              Showing Page {currentPage}
            </span>
          </div>
        </div>

        <div className="admin-card-body" style={{ padding: 0 }}>
          {loading && agents.length === 0 ? (
            <TableSkeleton
              rowCount={6}
              columnWidths={['160px', '220px', '200px', '180px', '130px', '110px', '120px']}
              headers={['Agent Code', 'Agent Identity', 'Contact Info', 'Liability Wallet', 'Commission Tier', 'Status', 'Actions']}
            />
          ) : agents.length === 0 ? (
            <EmptyState
              hasFilters={Boolean(statusFilter || search)}
              searchQuery={search}
              onClearFilters={clearFilters}
              onClearSearch={() => setSearch('')}
              icon="💼"
              title="No field agents found"
              description={search || statusFilter ? 'Try adjusting your search criteria or resetting filters.' : 'Get started by creating your first field sales agent.'}
              action={
                !search && !statusFilter && (
                  <button
                    onClick={() => setCreateModalOpen(true)}
                    className="admin-btn admin-btn-primary"
                    style={{ marginTop: 14 }}
                  >
                    <UserPlus size={16} /> + Add First Agent
                  </button>
                )
              }
            />
          ) : (
            <>
            {/* Mobile Agent Cards (≤ 640px) */}
            <div className="ag-mobile-list">
              {agents.map((agent) => {
                const isBusy = actionInProgress === agent.id
                const isActive = agent.status === 'active'
                const ws = agent.wallet_summary || {}
                const available = Number(ws.available_balance || 0)
                const pending = Number(ws.pending_payouts || 0)
                const earned = Number(ws.lifetime_earnings || 0)
                const fmt = (val) => val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

                return (
                  <div
                    key={agent.id}
                    className="ag-mobile-item"
                    style={{ borderLeft: `3.5px solid ${isActive ? '#10B981' : '#EF4444'}` }}
                  >
                    <div className="ag-mobile-top">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                        <div className="ag-mobile-avatar">
                          {getInitials(agent.user?.name)}
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div className="ag-mobile-name">
                            {agent.user?.name || 'Unnamed Agent'}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 3 }}>
                            <span className="ag-code-pill">
                              {agent.public_id || agent.agent_code}
                            </span>
                            {agent.nid_number && (
                              <span style={{ fontSize: 10.5, color: 'var(--admin-text-muted)', fontWeight: 600 }}>
                                NID: {agent.nid_number}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span
                        className="ag-status-pill"
                        style={{
                          background: isActive ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                          color: isActive ? '#059669' : '#DC2626',
                          borderColor: isActive ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)',
                        }}
                      >
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: isActive ? '#10B981' : '#EF4444' }} />
                        {isActive ? 'Active' : 'Suspended'}
                      </span>
                    </div>

                    {/* Wallet & Tier Box */}
                    <div className="ag-mobile-metrics">
                      <div className="ag-metric-box">
                        <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                          Wallet Balance
                        </div>
                        <div style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 14, fontWeight: 800, color: available > 0 ? '#059669' : 'var(--admin-text)', marginTop: 2 }}>
                          ৳{fmt(available)}
                        </div>
                        <div style={{ fontSize: 10, fontWeight: 600, color: pending > 0 ? '#D97706' : 'var(--admin-text-muted)', marginTop: 1 }}>
                          {pending > 0 ? `Pending: ৳${fmt(pending)}` : earned > 0 ? `Earned: ৳${fmt(earned)}` : 'No earnings yet'}
                        </div>
                      </div>

                      <div className="ag-metric-box">
                        <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--admin-text-muted)', textTransform: 'uppercase' }}>
                          Commission Tier
                        </div>
                        <div style={{ marginTop: 4 }}>
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 4,
                            fontSize: 10.5, fontWeight: 700, padding: '2px 7px', borderRadius: 6,
                            background: 'rgba(2, 132, 199, 0.1)', color: '#0284C7',
                            border: '1px solid rgba(2, 132, 199, 0.2)', textTransform: 'uppercase'
                          }}>
                            <Award size={11} />
                            {agent.rule_tier_id || 'standard_tier'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Contact Chips */}
                    <div className="ag-mobile-chips">
                      {agent.user?.phone && (
                        <a href={`tel:${agent.user.phone}`} className="ag-chip">
                          <Phone size={11} color="#00B875" /> {agent.user.phone}
                        </a>
                      )}
                      {agent.user?.email && (
                        <span className="ag-chip">
                          <Mail size={11} /> {agent.user.email}
                        </span>
                      )}
                      <span className="ag-chip">
                        Added {agent.created_at ? new Date(agent.created_at).toLocaleDateString() : 'Recently'}
                      </span>
                    </div>

                    {/* Action Buttons */}
                    <div className="ag-mobile-footer">
                      <button
                        type="button"
                        onClick={() => setCommissionAgent(agent)}
                        className="ag-mobile-action-btn"
                        style={{
                          background: 'rgba(2, 132, 199, 0.08)',
                          color: '#0284C7',
                          borderColor: 'rgba(2, 132, 199, 0.25)',
                        }}
                      >
                        <Percent size={13} />
                        <span>Commission</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleStatus(agent)}
                        className="ag-mobile-action-btn"
                        style={{
                          background: isActive ? 'rgba(239, 68, 68, 0.06)' : 'rgba(16, 185, 129, 0.1)',
                          color: isActive ? '#EF4444' : '#059669',
                          borderColor: isActive ? 'rgba(239, 68, 68, 0.3)' : 'rgba(16, 185, 129, 0.3)',
                          opacity: isBusy ? 0.6 : 1,
                        }}
                      >
                        {isBusy ? (
                          <RefreshCw size={13} className="animate-spin" />
                        ) : isActive ? (
                          <Ban size={13} />
                        ) : (
                          <CheckCircle2 size={13} />
                        )}
                        <span>{isActive ? 'Suspend' : 'Activate'}</span>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="admin-table-wrapper ag-desktop-table">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ paddingLeft: 20 }}>Agent Code</th>
                    <th>Agent Identity</th>
                    <th>Contact Info</th>
                    <th>Wallet Balance</th>
                    <th>Commission Tier</th>
                    <th style={{ textAlign: 'center' }}>Status</th>
                    <th style={{ textAlign: 'right', paddingRight: 20 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {agents.map((agent) => {
                    const isBusy = actionInProgress === agent.id
                    const isActive = agent.status === 'active'

                    return (
                      <tr key={agent.id} style={{ transition: 'background 0.15s' }}>
                        {/* Agent Code */}
                        <td style={{ paddingLeft: 20 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{
                              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                              fontSize: 13,
                              fontWeight: 800,
                              color: '#00B875',
                              background: 'rgba(0, 184, 117, 0.08)',
                              border: '1px solid rgba(0, 184, 117, 0.2)',
                              padding: '3px 8px',
                              borderRadius: 6,
                              display: 'inline-block'
                            }}>
                              {agent.public_id || agent.agent_code}
                            </span>
                          </div>
                          {agent.nid_number && (
                            <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', marginTop: 4 }}>
                              NID: {agent.nid_number}
                            </div>
                          )}
                        </td>

                        {/* Agent Identity */}
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{
                              width: 38,
                              height: 38,
                              borderRadius: 10,
                              background: 'linear-gradient(135deg, #00B875 0%, #0284c7 100%)',
                              color: '#ffffff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 800,
                              fontSize: 13,
                              flexShrink: 0,
                              boxShadow: '0 2px 6px rgba(0, 184, 117, 0.25)',
                            }}>
                              {getInitials(agent.user?.name)}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: 'var(--admin-text)', fontSize: 14 }}>
                                {agent.user?.name || 'Unnamed Agent'}
                              </div>
                              <div style={{ fontSize: 11, color: 'var(--admin-text-muted)', marginTop: 2 }}>
                                Added {agent.created_at ? new Date(agent.created_at).toLocaleDateString() : 'Recently'}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Contact Info */}
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                            {agent.user?.phone ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--admin-text)' }}>
                                <Phone size={13} color="#00B875" />
                                <a href={`tel:${agent.user.phone}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                                  {agent.user.phone}
                                </a>
                              </div>
                            ) : (
                              <span style={{ fontSize: 12, color: 'var(--admin-text-muted)' }}>No phone</span>
                            )}
                            {agent.user?.email && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--admin-text-muted)' }}>
                                <Mail size={12} />
                                <span>{agent.user.email}</span>
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Wallet Balance */}
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {(() => {
                            const ws = agent.wallet_summary || {}
                            const available = Number(ws.available_balance || 0)
                            const pending = Number(ws.pending_payouts || 0)
                            const earned = Number(ws.lifetime_earnings || 0)
                            const fmt = (val) => val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

                            return (
                              <div
                                title={`Account: ${agent.ledger_account?.account_number || `ACC-AGT-${agent.id}`} | Total Earned: ৳${fmt(earned)}`}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  background: available > 0 ? 'rgba(0, 184, 117, 0.06)' : 'var(--admin-bg)',
                                  border: available > 0 ? '1px solid rgba(0, 184, 117, 0.22)' : '1px solid var(--admin-border)',
                                  padding: '5px 10px',
                                  borderRadius: 8,
                                }}
                              >
                                <Wallet size={14} color={available > 0 ? '#059669' : '#94A3B8'} style={{ flexShrink: 0 }} />
                                <div>
                                  <div style={{
                                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                    fontSize: 13,
                                    fontWeight: 800,
                                    color: available > 0 ? '#059669' : 'var(--admin-text)',
                                    lineHeight: 1.2,
                                  }}>
                                    ৳{fmt(available)}
                                  </div>
                                  <div style={{
                                    fontSize: 10.5,
                                    fontWeight: 600,
                                    color: pending > 0 ? '#D97706' : 'var(--admin-text-muted)',
                                    marginTop: 2,
                                    lineHeight: 1.15,
                                  }}>
                                    {pending > 0
                                      ? `Pending: ৳${fmt(pending)}`
                                      : earned > 0
                                        ? `Total Earned: ৳${fmt(earned)}`
                                        : 'No earnings yet'}
                                  </div>
                                </div>
                              </div>
                            )
                          })()}
                        </td>

                        {/* Commission Tier */}
                        <td>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: 11.5,
                            fontWeight: 700,
                            padding: '4px 10px',
                            borderRadius: 6,
                            background: 'rgba(2, 132, 199, 0.08)',
                            color: '#0284C7',
                            border: '1px solid rgba(2, 132, 199, 0.2)',
                            textTransform: 'uppercase',
                          }}>
                            <Award size={13} />
                            {agent.rule_tier_id || 'standard_tier'}
                          </span>
                        </td>

                        {/* Status */}
                        <td style={{ textAlign: 'center' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '4px 10px',
                              borderRadius: 20,
                              fontSize: 11.5,
                              fontWeight: 700,
                              background: isActive ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                              color: isActive ? '#059669' : '#DC2626',
                              border: isActive ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid rgba(239, 68, 68, 0.25)',
                            }}
                          >
                            <span style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: isActive ? '#10B981' : '#EF4444',
                              boxShadow: isActive ? '0 0 6px #10B981' : 'none'
                            }} />
                            {isActive ? 'Active' : 'Suspended'}
                          </span>
                        </td>

                        {/* Actions */}
                        <td style={{ textAlign: 'right', paddingRight: 20 }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                            <button
                              type="button"
                              onClick={() => setCommissionAgent(agent)}
                              className="admin-btn admin-btn-sm"
                              title="Set custom agent commission overrides"
                              style={{
                                height: 32,
                                padding: '0 10px',
                                fontSize: 12,
                                fontWeight: 700,
                                borderRadius: 8,
                                background: 'rgba(2, 132, 199, 0.08)',
                                color: '#0284C7',
                                border: '1px solid rgba(2, 132, 199, 0.25)',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                              }}
                            >
                              <Percent size={12} />
                              <span>Commission</span>
                            </button>
                            <button
                              disabled={isBusy}
                              onClick={() => handleToggleStatus(agent)}
                              className="admin-btn admin-btn-sm"
                              style={{
                                height: 32,
                                padding: '0 12px',
                                fontSize: 12,
                                fontWeight: 700,
                                borderRadius: 8,
                                background: isActive ? 'transparent' : 'rgba(16, 185, 129, 0.1)',
                                color: isActive ? '#EF4444' : '#059669',
                                border: isActive ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(16, 185, 129, 0.3)',
                                cursor: isBusy ? 'not-allowed' : 'pointer',
                                transition: 'all 0.15s ease',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                              }}
                              onMouseEnter={(e) => {
                                if (!isBusy) {
                                  e.currentTarget.style.background = isActive ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.2)'
                                }
                              }}
                              onMouseLeave={(e) => {
                                if (!isBusy) {
                                  e.currentTarget.style.background = isActive ? 'transparent' : 'rgba(16, 185, 129, 0.1)'
                                }
                              }}
                            >
                              {isBusy ? (
                                <RefreshCw size={12} className="animate-spin" />
                              ) : isActive ? (
                                <Ban size={12} />
                              ) : (
                                <CheckCircle2 size={12} />
                              )}
                              <span>{isActive ? 'Suspend' : 'Activate'}</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>

        {/* ── Table Footer & Pagination ── */}
        {!loading && agents.length > 0 && (
          <TableFooter
            total={total}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            perPage={perPage}
            setPerPage={setPerPage}
          />
        )}
      </div>

      {/* ── Create Agent Modal ── */}
      <AgentCreateModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={() => fetchAgents(true)}
      />

      {/* ── Agent-Wise Custom Commission Override Modal ── */}
      <AgentCommissionOverrideModal
        agent={commissionAgent}
        isOpen={Boolean(commissionAgent)}
        onClose={() => setCommissionAgent(null)}
        onSaved={() => fetchAgents(true)}
      />

      {/* ── Suspend / Activate Agent Reason Popup Modal ── */}
      <AgentStatusActionModal
        agent={statusModalState.agent}
        targetStatus={statusModalState.targetStatus}
        isOpen={statusModalState.open}
        submitting={actionInProgress === statusModalState.agent?.id}
        onClose={() => setStatusModalState({ open: false, agent: null, targetStatus: 'suspended' })}
        onConfirm={handleConfirmStatusUpdate}
      />

      <style dangerouslySetInnerHTML={{ __html: `
        .ag-mobile-list {
          display: none !important;
        }

        @media (max-width: 640px) {
          .ag-page-header {
            gap: 12px !important;
            margin-bottom: 14px !important;
          }
          .ag-header-icon {
            width: 38px !important;
            height: 38px !important;
            font-size: 18px !important;
            border-radius: 10px !important;
          }
          .ag-header-title {
            font-size: 18px !important;
          }
          .ag-header-sub {
            font-size: 12px !important;
          }
          .ag-header-actions {
            width: 100%;
          }
          .ag-add-btn {
            width: 100% !important;
            height: 38px !important;
          }
          .admin-content .ag-page-container .ag-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 10px !important;
            margin-bottom: 14px !important;
          }
          .ag-kpi-card {
            padding: 12px !important;
            border-radius: 12px !important;
          }
          .ag-kpi-label {
            font-size: 10.5px !important;
          }
          .ag-kpi-icon {
            width: 28px !important;
            height: 28px !important;
            border-radius: 8px !important;
          }
          .ag-kpi-val {
            font-size: 22px !important;
            margin-top: 6px !important;
          }
          .ag-kpi-sub {
            font-size: 10.5px !important;
            line-height: 1.3;
          }
          .ag-list-toolbar .list-toolbar-primary {
            gap: 8px !important;
          }
          .ag-list-toolbar .list-toolbar-actions {
            width: 100% !important;
            margin-left: 0 !important;
            flex-wrap: nowrap !important;
            gap: 8px !important;
          }
          .ag-list-toolbar .list-toolbar-filter-btn {
            flex: 1 1 auto !important;
            justify-content: center !important;
            height: 36px !important;
            padding: 0 12px !important;
            font-size: 12.5px !important;
          }
          .ag-list-toolbar .list-toolbar-refresh-btn {
            width: 36px !important;
            height: 36px !important;
            padding: 0 !important;
            justify-content: center !important;
            flex-shrink: 0 !important;
          }
          .ag-list-toolbar .list-toolbar-filters-panel {
            margin-top: 10px !important;
            padding: 10px !important;
            border-top: none !important;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
            border-radius: 10px;
          }
          .ag-list-toolbar .ag-filter-field {
            width: 100% !important;
            min-width: 0 !important;
          }
          .ag-list-toolbar .ag-filter-field select {
            height: 36px !important;
            font-size: 12.5px !important;
          }
          .ag-list-card {
            margin-top: 12px !important;
            border-radius: 14px !important;
          }
          .ag-card-header {
            padding: 12px 14px !important;
            flex-direction: row !important;
            align-items: center !important;
          }
          .ag-desktop-table {
            display: none !important;
          }
          .ag-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
            background: var(--admin-card-bg, #ffffff);
          }
          .ag-mobile-item {
            display: flex;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
            border-radius: 12px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .ag-mobile-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
          }
          .ag-mobile-avatar {
            width: 38px;
            height: 38px;
            border-radius: 10px;
            background: linear-gradient(135deg, #00B875 0%, #0284c7 100%);
            color: #ffffff;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 800;
            font-size: 13px;
            flex-shrink: 0;
          }
          .ag-mobile-name {
            font-size: 14px;
            font-weight: 800;
            color: var(--admin-text, #0f172a);
            line-height: 1.25;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .ag-code-pill {
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 11px;
            font-weight: 800;
            color: #00B875;
            background: rgba(0, 184, 117, 0.1);
            border: 1px solid rgba(0, 184, 117, 0.22);
            padding: 1px 6px;
            border-radius: 5px;
          }
          .ag-status-pill {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            padding: 3px 9px;
            border-radius: 999px;
            border: 1px solid transparent;
            font-size: 11px;
            font-weight: 700;
            white-space: nowrap;
            flex-shrink: 0;
          }
          .ag-mobile-metrics {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
          }
          .ag-metric-box {
            padding: 8px 10px;
            border-radius: 9px;
            background: var(--admin-card-bg, #ffffff);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .ag-mobile-chips {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 5px;
          }
          .ag-chip {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 11px;
            font-weight: 600;
            color: var(--admin-text, #334155);
            background: var(--admin-card-bg, #ffffff);
            border: 1px solid var(--admin-border, #e2e8f0);
            padding: 2px 8px;
            border-radius: 999px;
            max-width: 100%;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            text-decoration: none;
          }
          .ag-mobile-footer {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
            padding-top: 8px;
            border-top: 1px dashed var(--admin-border, #e2e8f0);
          }
          .ag-mobile-action-btn {
            height: 36px;
            border-radius: 9px;
            border: 1px solid transparent;
            font-size: 12px;
            font-weight: 700;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            cursor: pointer;
            width: 100%;
          }
        }
      `}} />
    </div>
  )
}
