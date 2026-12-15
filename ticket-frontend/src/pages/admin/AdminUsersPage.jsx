import { useCallback, useEffect, useState } from 'react'
import { Icon } from '../../components/common/Icons'
import { Toast } from '../../components/common/Toast'
import { ErrorState } from '../../components/common/StateViews'
import { Pagination } from '../../components/common/Pagination'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import { UserRoleModal } from '../../components/admin/UserRoleModal'
import { useAuth } from '../../hooks/useAuth'
import { useQuery } from '../../hooks/useQuery'
import { useToast } from '../../hooks/useToast'
import { getUser } from '../../services/adminSession'
import { listUsers, updateUserRole, updateUserStatus } from '../../services/adminUserService'
import { formatCreatedAt, ROLE_LABELS, USER_STATUS_LABELS } from '../../utils/adminUser'
import '../../styles/admin.css'
import '../../styles/admin-operations-mobile.css'

const PAGE_SIZE = 20
const SELF_HINT = 'Bạn không thể thay đổi tài khoản của chính mình.'

export function AdminUsersPage() {
  const [toastMessage, showToast] = useToast()
  const { user: authUser } = useAuth()
  const currentId = (getUser() || authUser)?.id

  const [text, setText] = useState('')
  const [keyword, setKeyword] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [roleTarget, setRoleTarget] = useState(null)
  const [statusTarget, setStatusTarget] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setKeyword(text.trim())
      setPage(1)
      setActionError('')
    }, 300)
    return () => clearTimeout(timer)
  }, [text])

  const fetcher = useCallback(
    () => listUsers({ role, status, keyword, page, limit: PAGE_SIZE }),
    [role, status, keyword, page]
  )
  const { data, error, loading, reload } = useQuery(fetcher)
  const items = data?.items ?? []

  const changeFilter = (setter) => (e) => {
    setter(e.target.value)
    setPage(1)
    setActionError('')
  }

  const changePage = (next) => {
    setPage(next)
    setActionError('')
  }

  // Runs a mutation, shows server errors inline and refreshes the list on success.
  const run = async (action, successMessage) => {
    setBusy(true)
    setActionError('')
    try {
      await action()
      showToast(successMessage)
      reload()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setRoleTarget(null)
      setStatusTarget(null)
      setBusy(false)
    }
  }

  const locking = statusTarget?.status === 'ACTIVE'

  return (
    <div className="admin-users-page">
      <div className="admin-title-row">
        <div>
          <h1>Người dùng</h1>
          <p className="admin-muted">Đổi vai trò, khóa hoặc mở khóa tài khoản.</p>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="filter-search">
          <Icon name="search" />
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Tìm theo email, họ tên hoặc SĐT"
            aria-label="Tìm người dùng"
          />
        </div>
        <select value={role} onChange={changeFilter(setRole)} aria-label="Lọc theo vai trò">
          <option value="">Mọi vai trò</option>
          {Object.entries(ROLE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select value={status} onChange={changeFilter(setStatus)} aria-label="Lọc theo trạng thái">
          <option value="">Mọi trạng thái</option>
          {Object.entries(USER_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {actionError && (
        <p className="form-banner" role="alert">
          {actionError}
        </p>
      )}

      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <div className="table-wrap" aria-busy={loading}>
          <table className="admin-table admin-users-table" role="table" aria-label="Danh sách người dùng">
            <thead>
              <tr>
                <th>Email</th>
                <th>Họ tên</th>
                <th>SĐT</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
                <th className="col-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={7} className="table-note">
                    Đang tải...
                  </td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={7} className="table-note">
                    Không có người dùng nào khớp với bộ lọc.
                  </td>
                </tr>
              )}
              {!loading &&
                items.map((u) => {
                  const isSelf = currentId != null && u.id === currentId
                  return (
                    <tr key={u.id} className="admin-user-record" role="row">
                      <td className="cell-title user-record-email">{u.email}</td>
                      <td className="user-record-name">{u.fullName}</td>
                      <td className="user-record-phone">{u.phoneNumber}</td>
                      <td className="user-record-role">
                        <span className={`role-badge role-${u.role}`}>{ROLE_LABELS[u.role] ?? u.role}</span>
                      </td>
                      <td className="user-record-status">
                        <span className={`status-badge status-${u.status}`}>
                          {USER_STATUS_LABELS[u.status] ?? u.status}
                        </span>
                      </td>
                      <td className="user-record-created">{formatCreatedAt(u.createdAt)}</td>
                      <td className="col-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setRoleTarget(u)}
                          disabled={isSelf || busy}
                          title={isSelf ? SELF_HINT : undefined}
                        >
                          Đổi vai trò
                        </button>
                        <button
                          type="button"
                          className={`btn btn-ghost btn-sm${u.status === 'ACTIVE' ? ' danger' : ''}`}
                          onClick={() => setStatusTarget(u)}
                          disabled={isSelf || busy}
                          title={isSelf ? SELF_HINT : undefined}
                        >
                          {u.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>
      )}

      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={changePage} />}

      {roleTarget && (
        <UserRoleModal
          user={roleTarget}
          busy={busy}
          onClose={() => setRoleTarget(null)}
          onSubmit={(newRole) =>
            run(
              () => updateUserRole(roleTarget.id, newRole),
              `Đã đổi vai trò của ${roleTarget.email} thành "${ROLE_LABELS[newRole]}".`
            )
          }
        />
      )}

      {statusTarget && (
        <ConfirmDialog
          title={locking ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
          message={
            locking
              ? `Khóa tài khoản ${statusTarget.email}? Người dùng sẽ bị đăng xuất và không thể đăng nhập lại.`
              : `Mở khóa tài khoản ${statusTarget.email}?`
          }
          confirmLabel={locking ? 'Khóa' : 'Mở khóa'}
          tone={locking ? 'danger' : 'default'}
          busy={busy}
          onCancel={() => setStatusTarget(null)}
          onConfirm={() =>
            run(
              () => updateUserStatus(statusTarget.id, locking ? 'LOCKED' : 'ACTIVE'),
              locking ? 'Đã khóa tài khoản.' : 'Đã mở khóa tài khoản.'
            )
          }
        />
      )}

      <Toast message={toastMessage} />
    </div>
  )
}
