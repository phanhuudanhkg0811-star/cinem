import { useCallback, useState } from 'react'
import { Toast } from '../../components/common/Toast'
import { ErrorState } from '../../components/common/StateViews'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import { useQuery } from '../../hooks/useQuery'
import { useToast } from '../../hooks/useToast'
import { createGenre, deleteGenre, getGenres, renameGenre } from '../../services/catalogService'
import '../../styles/admin.css'

export function AdminGenresPage() {
  const [toastMessage, showToast] = useToast()
  const fetcher = useCallback(() => getGenres(), [])
  const { data, error, loading, reload } = useQuery(fetcher)

  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  // Runs a mutation, shows server errors inline and refreshes the list on success.
  const run = async (action, successMessage, onDone) => {
    setBusy(true)
    setActionError('')
    try {
      await action()
      showToast(successMessage)
      onDone?.()
      reload()
    } catch (err) {
      setActionError(err.message)
      setDeleting(null)
    } finally {
      setBusy(false)
    }
  }

  const handleAdd = (e) => {
    e.preventDefault()
    if (!newName.trim()) {
      setActionError('Vui lòng nhập tên thể loại.')
      return
    }
    run(() => createGenre(newName.trim()), 'Đã thêm thể loại.', () => setNewName(''))
  }

  const handleRename = (e) => {
    e.preventDefault()
    if (!editName.trim()) {
      setActionError('Vui lòng nhập tên thể loại.')
      return
    }
    run(() => renameGenre(editingId, editName.trim()), 'Đã đổi tên thể loại.', () => setEditingId(null))
  }

  return (
    <div>
      <div className="admin-title-row">
        <div>
          <h1>Thể loại</h1>
          <p className="admin-muted">Thể loại đang được dùng không thể xóa.</p>
        </div>
      </div>

      <form className="genre-add" onSubmit={handleAdd}>
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Tên thể loại mới"
          aria-label="Tên thể loại mới"
          maxLength={100}
        />
        <button type="submit" className="btn btn-gold btn-sm" disabled={busy}>
          Thêm thể loại
        </button>
      </form>

      {actionError && (
        <p className="form-banner" role="alert">
          {actionError}
        </p>
      )}

      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <div className="table-wrap" aria-busy={loading}>
          <table className="admin-table admin-table--compact">
            <thead>
              <tr>
                <th>Tên thể loại</th>
                <th>Số phim</th>
                <th className="col-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={3} className="table-note">
                    Đang tải...
                  </td>
                </tr>
              )}
              {!loading && (data ?? []).length === 0 && (
                <tr>
                  <td colSpan={3} className="table-note">
                    Chưa có thể loại nào.
                  </td>
                </tr>
              )}
              {!loading &&
                (data ?? []).map((g) => (
                  <tr key={g.id}>
                    <td className="cell-title">
                      {editingId === g.id ? (
                        <form className="inline-edit" onSubmit={handleRename}>
                          <input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            aria-label="Tên thể loại"
                            maxLength={100}
                            autoFocus
                          />
                          <button type="submit" className="btn btn-gold btn-sm" disabled={busy}>
                            Lưu
                          </button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingId(null)}>
                            Hủy
                          </button>
                        </form>
                      ) : (
                        g.name
                      )}
                    </td>
                    <td>{g.movieCount}</td>
                    <td className="col-actions">
                      {editingId !== g.id && (
                        <>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => {
                              setEditingId(g.id)
                              setEditName(g.name)
                              setActionError('')
                            }}
                          >
                            Đổi tên
                          </button>
                          <button type="button" className="btn btn-ghost btn-sm danger" onClick={() => setDeleting(g)}>
                            Xóa
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {deleting && (
        <ConfirmDialog
          title="Xóa thể loại"
          message={`Xóa thể loại "${deleting.name}"? Thao tác này không thể hoàn tác.`}
          confirmLabel="Xóa"
          busy={busy}
          onCancel={() => setDeleting(null)}
          onConfirm={() => run(() => deleteGenre(deleting.id), 'Đã xóa thể loại.', () => setDeleting(null))}
        />
      )}

      <Toast message={toastMessage} />
    </div>
  )
}
