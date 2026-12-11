// DivisionListPage.jsx — Premium Division Management (Admin)
import { getErrorMessage } from '../../../utils/errorHelper'
import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useDivisions, useAdminLocationMutations } from '../../../hooks/admin/useAdminLocations'
import DeleteModal from '../../../components/admin/DeleteModal'
import ListToolbar from '../../../components/admin/ListToolbar'
import useTableUrlFilters from '../../../hooks/useTableUrlFilters'
import { TableSkeleton } from '../../../components/common/Skeletons'
import EmptyState from '../../../components/common/EmptyState'
import CompactUlid from '../../../components/common/CompactUlid'
import TableFooter from '../../../components/admin/TableFooter'

export default function DivisionListPage() {
  const navigate = useNavigate()
  const [deleteTarget, setDeleteTarget] = useState(null)

  const {
    search,
    setSearch,
    currentPage,
    setCurrentPage,
    perPage,
    setPerPage,
    resetFilters
  } = useTableUrlFilters({
    storageKey: 'admin_divisions_filters'
  })

  // Enterprise TanStack Query Hooks
  const { divisions: items, isLoading: loading, refetch: fetchDivisions } = useDivisions()
  const { deleteDivision: saveDeleteDivision, isDeletingDivision: deleting } = useAdminLocationMutations()

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      const res = await saveDeleteDivision(deleteTarget.id)
      toast.success(res?.data?.message || 'Division deleted successfully')
      setDeleteTarget(null)
    } catch (err) {
      console.error('Failed to delete division', err)
      toast.error(getErrorMessage(err, 'Failed to delete division'))
    }
  }

  const filtered = items.filter(i => 
    i.name?.toLowerCase().includes(search.toLowerCase())
  )

  const paginatedData = filtered.slice((currentPage - 1) * perPage, currentPage * perPage)

  useEffect(() => {
    setCurrentPage(1)
  }, [filtered.length])

  return (
    <div className="admin-container">
      <div className="admin-page-header">
        <div>
          <h2 className="admin-page-title">🗺️ Divisions</h2>
          <p className="admin-page-subtitle">{items.length} administrative division(s)</p>
        </div>
      </div>

      <ListToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search division by name..."
        onRefresh={fetchDivisions}
        refreshing={loading}
        actions={
          <Link to="/admin/divisions/create" className="admin-btn admin-btn-primary" style={{ height: 38, display: 'inline-flex', alignItems: 'center' }}>
            + Add Division
          </Link>
        }
      />
      <div className="admin-card div-list-card">
        <div className="admin-card-header div-card-header" style={{ background: 'var(--admin-bg-alt, #F8FAFC)' }}>
          <h3 className="admin-card-title" style={{ margin: 0 }}>Territorial Database</h3>
          <span className="div-count-badge">
            {filtered.length} Active Regions
          </span>
        </div>

        {loading ? (
          <TableSkeleton rowCount={6} columnWidths={['100px', '60%', '25%']} headers={['ID', 'Division Name', 'Actions']} />
        ) : filtered.length === 0 ? (
          <EmptyState searchQuery={search} onClearSearch={() => setSearch('')} icon="🗺️" title="No divisions found" description="Try a different search term or register a new division." primaryAction={{ label: '+ Add Division', to: '/admin/divisions/create' }} />
        ) : (
          <>
            {/* Mobile Card List View (<= 640px) */}
            <div className="div-mobile-list">
              {paginatedData.map((item, idx) => (
                <div key={item.id} className="div-mobile-item">
                  <div className="div-mobile-left">
                    <div className="div-mobile-index">
                      {(currentPage - 1) * perPage + idx + 1}
                    </div>
                    <div className="div-mobile-info">
                      <div className="div-mobile-name">{item.name}</div>
                      <div className="div-mobile-id">
                        <CompactUlid value={item.public_id || item.id} />
                      </div>
                    </div>
                  </div>
                  <div className="admin-actions div-mobile-actions">
                    <button
                      className="admin-action-btn admin-action-btn-edit"
                      onClick={() => navigate(`/admin/divisions/edit/${item.id}`)}
                      title="Edit Region"
                    >
                      <img src="/icons/edit.png" alt="Edit" />
                    </button>
                    <button
                      className="admin-action-btn admin-action-btn-delete"
                      onClick={() => setDeleteTarget(item)}
                      title="Delete Region"
                    >
                      <img src="/icons/delete.png" alt="Delete" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View (> 640px) */}
            <div className="admin-table-wrapper div-desktop-table">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ width: 100, paddingLeft: 24 }}>ID</th>
                    <th>Division Name</th>
                    <th style={{ textAlign: 'right', paddingRight: 24 }}>Management Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedData.map(item => (
                    <tr key={item.id}>
                      <td style={{ paddingLeft: 24 }}>
                        <CompactUlid value={item.public_id || item.id} />
                      </td>
                      <td>
                        <div style={{ fontWeight: 800, color: 'var(--admin-text, #1E293B)', fontSize: 16 }}>{item.name}</div>
                      </td>
                      <td style={{ textAlign: 'right', paddingRight: 24 }}>
                        <div className="admin-actions" style={{ justifyContent: 'flex-end' }}>
                          <button 
                            className="admin-action-btn admin-action-btn-edit" 
                            onClick={() => navigate(`/admin/divisions/edit/${item.id}`)}
                            title="Edit Region"
                          >
                            <img src="/icons/edit.png" alt="Edit" />
                          </button>
                          <button 
                            className="admin-action-btn admin-action-btn-delete" 
                            onClick={() => setDeleteTarget(item)}
                            title="Delete Region"
                          >
                            <img src="/icons/delete.png" alt="Delete" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <TableFooter
          total={filtered.length}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          perPage={perPage}
          setPerPage={setPerPage}
        />
      </div>

      <DeleteModal 
        show={!!deleteTarget} 
        title="Delete Division" 
        message={`Are you sure you want to permanently delete "${deleteTarget?.name}"? All nested districts, upazilas, and unions will be orphaned or deleted.`} 
        onConfirm={handleDelete} 
        onCancel={() => setDeleteTarget(null)} 
        loading={deleting} 
      />

      <style dangerouslySetInnerHTML={{ __html: `
        .admin-container { animation: fadeIn 0.4s ease-out; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

        .div-count-badge {
          font-size: 12px;
          font-weight: 700;
          color: #059669;
          background: rgba(16, 185, 129, 0.12);
          border: 1px solid rgba(16, 185, 129, 0.25);
          padding: 4px 12px;
          border-radius: 999px;
          white-space: nowrap;
        }

        .div-mobile-list {
          display: none;
        }

        @media (max-width: 640px) {
          .div-list-card {
            border-radius: 14px !important;
            overflow: hidden;
          }
          .div-card-header {
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
            gap: 8px !important;
            padding: 12px 14px !important;
          }
          .div-card-header .admin-card-title {
            font-size: 14px !important;
          }
          .div-count-badge {
            font-size: 11px;
            padding: 3px 10px;
          }
          .div-desktop-table {
            display: none !important;
          }
          .div-mobile-list {
            display: flex !important;
            flex-direction: column;
            gap: 9px;
            padding: 12px;
            background: var(--admin-card-bg, #ffffff);
          }
          .div-mobile-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            padding: 11px 12px;
            border-radius: 12px;
            background: var(--admin-bg, #f8fafc);
            border: 1px solid var(--admin-border, #e2e8f0);
          }
          .div-mobile-left {
            display: flex;
            align-items: center;
            gap: 10px;
            min-width: 0;
            flex: 1;
          }
          .div-mobile-index {
            width: 30px;
            height: 30px;
            border-radius: 9px;
            background: rgba(0, 184, 117, 0.12);
            color: #059669;
            font-size: 12.5px;
            font-weight: 800;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .div-mobile-info {
            min-width: 0;
            flex: 1;
          }
          .div-mobile-name {
            font-size: 14.5px;
            font-weight: 800;
            color: var(--admin-text, #0f172a);
            line-height: 1.25;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .div-mobile-id {
            margin-top: 3px;
            font-size: 11px;
          }
          .div-mobile-actions {
            display: flex;
            align-items: center;
            gap: 6px;
            flex-shrink: 0;
          }
          .div-mobile-actions .admin-action-btn {
            width: 34px !important;
            height: 34px !important;
            border-radius: 9px !important;
          }
        }
      `}} />
    </div>
  )
}
