import { useCallback, useState } from 'react'
import { Toast } from '../../components/common/Toast'
import { ErrorState } from '../../components/common/StateViews'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import { RoomFormModal, RoomLayoutModal } from '../../components/admin/RoomFormModal'
import { useQuery } from '../../hooks/useQuery'
import { useToast } from '../../hooks/useToast'
import { changeRoomStatus, getRooms } from '../../services/catalogService'
import { ROOM_STATUS_LABELS, ROOM_TYPE_LABELS } from '../../utils/room'
import '../../styles/admin.css'

export function AdminRoomsPage() {
  const [toastMessage, showToast] = useToast()
  const [editing, setEditing] = useState(null) // null | 'new' | room
  const [layoutRoom, setLayoutRoom] = useState(null)
  const [maintenanceRoom, setMaintenanceRoom] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  const fetcher = useCallback(() => getRooms(), [])
  const { data, error, loading, reload } = useQuery(fetcher)
  const rooms = Array.isArray(data) ? data : []

  const setStatus = async (room, status) => {
    setBusy(true)
    setActionError('')
    try {
      await changeRoomStatus(room.id, status)
      showToast(
        status === 'ACTIVE'
          ? `Phòng "${room.name}" đã hoạt động trở lại.`
          : `Phòng "${room.name}" đã chuyển sang bảo trì.`
      )
      reload()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusy(false)
      setMaintenanceRoom(null)
    }
  }

  const saved = (message) => {
    setEditing(null)
    setLayoutRoom(null)
    showToast(message)
    reload()
  }

  return (
    <div>
      <div className="admin-title-row">
        <div>
          <h1>Phòng chiếu</h1>
          <p className="admin-muted">Tạo phòng, thiết kế sơ đồ ghế và đặt phòng vào chế độ bảo trì.</p>
        </div>
        <button type="button" className="btn btn-gold btn-sm" onClick={() => setEditing('new')}>
          Thêm phòng
        </button>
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
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tên phòng</th>
                <th>Loại phòng</th>
                <th>Định dạng</th>
                <th>Số ghế</th>
                <th>Trạng thái</th>
                <th className="col-actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={6} className="table-note">
                    Đang tải...
                  </td>
                </tr>
              )}
              {!loading && rooms.length === 0 && (
                <tr>
                  <td colSpan={6} className="table-note">
                    Chưa có phòng chiếu nào.
                  </td>
                </tr>
              )}
              {!loading &&
                rooms.map((room) => (
                  <tr key={room.id}>
                    <td className="cell-title">{room.name}</td>
                    <td>{ROOM_TYPE_LABELS[room.roomType] ?? room.roomType}</td>
                    <td>{room.format}</td>
                    <td>{room.totalSeats}</td>
                    <td>
                      <span className={`status-badge status-${room.status}`}>
                        {ROOM_STATUS_LABELS[room.status] ?? room.status}
                      </span>
                    </td>
                    <td className="col-actions">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(room)}>
                        Sửa
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLayoutRoom(room)}>
                        Sửa sơ đồ ghế
                      </button>
                      {room.status === 'MAINTENANCE' ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setStatus(room, 'ACTIVE')}
                          disabled={busy}
                        >
                          Kích hoạt
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm danger"
                          onClick={() => setMaintenanceRoom(room)}
                          disabled={busy}
                        >
                          Đặt bảo trì
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <RoomFormModal
          room={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={saved}
        />
      )}

      {layoutRoom && (
        <RoomLayoutModal room={layoutRoom} onClose={() => setLayoutRoom(null)} onSaved={saved} />
      )}

      {maintenanceRoom && (
        <ConfirmDialog
          title="Đặt phòng vào bảo trì"
          message={`Phòng "${maintenanceRoom.name}" sẽ không thể xếp suất chiếu mới. Bạn có chắc chắn không?`}
          confirmLabel="Đặt bảo trì"
          busy={busy}
          onCancel={() => setMaintenanceRoom(null)}
          onConfirm={() => setStatus(maintenanceRoom, 'MAINTENANCE')}
        />
      )}

      <Toast message={toastMessage} />
    </div>
  )
}
