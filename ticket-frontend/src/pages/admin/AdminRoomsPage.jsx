import { Fragment, useCallback, useState } from 'react'
import { Toast } from '../../components/common/Toast'
import { Icon } from '../../components/common/Icons'
import { ErrorState } from '../../components/common/StateViews'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import { RoomFormModal, RoomLayoutModal } from '../../components/admin/RoomFormModal'
import { RoomMatrixPreview } from '../../components/admin/RoomMatrixPreview'
import { useQuery } from '../../hooks/useQuery'
import { useToast } from '../../hooks/useToast'
import { changeRoomStatus, getRooms } from '../../services/catalogService'
import { ROOM_STATUS_LABELS, ROOM_TYPE_LABELS } from '../../utils/room'
import '../../styles/admin.css'
import '../../styles/admin-catalog-mobile.css'

export function AdminRoomsPage() {
  const [toastMessage, showToast] = useToast()
  const [editing, setEditing] = useState(null) // null | 'new' | room
  const [layoutRoom, setLayoutRoom] = useState(null)
  const [previewRoom, setPreviewRoom] = useState(null)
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
    <div className="admin-catalog-view">
      <div className="admin-title-row">
        <div>
          <h1>Phòng chiếu & Sơ đồ ghế</h1>
          <p className="admin-muted">
            Tạo phòng, thiết kế trực quan sơ đồ ma trận ghế (Standard, VIP, Sweetbox, lối đi) và quản lý bảo trì.
          </p>
        </div>
        <button type="button" className="btn btn-gold btn-sm" onClick={() => setEditing('new')}>
          + Thêm phòng chiếu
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
          <table className="admin-table admin-catalog-table admin-catalog-rooms" role="table" aria-label="Danh sách phòng chiếu">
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
                    Đang tải danh sách phòng chiếu...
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
                  <Fragment key={room.id}>
                    <tr className={previewRoom?.id === room.id ? 'catalog-record is-expanded' : 'catalog-record'} role="row">
                      <td className="cell-title">
                        <button
                          type="button"
                          onClick={() => setPreviewRoom((prev) => (prev?.id === room.id ? null : room))}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: previewRoom?.id === room.id ? 'var(--gold)' : 'var(--text)',
                            fontWeight: 700,
                            cursor: 'pointer',
                            textAlign: 'left',
                            padding: 0,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: 14
                          }}
                          title="Bấm để xem nhanh sơ đồ ghế"
                        >
                          <span>{room.name}</span>
                          <span style={{ fontSize: 10, color: 'var(--gold)', opacity: 0.8 }}>
                            {previewRoom?.id === room.id ? '▲' : '▼'}
                          </span>
                        </button>
                      </td>
                      <td className="catalog-room-type">{ROOM_TYPE_LABELS[room.roomType] ?? room.roomType}</td>
                      <td className="catalog-room-format">{room.format}</td>
                      <td className="catalog-room-seats">{room.totalSeats}<span className="catalog-mobile-label"> ghế</span></td>
                      <td className="catalog-status">
                        <span className={`status-badge status-${room.status}`}>
                          {ROOM_STATUS_LABELS[room.status] ?? room.status}
                        </span>
                      </td>
                      <td className="col-actions">
                        <button
                          type="button"
                          className={`btn btn-sm ${previewRoom?.id === room.id ? 'btn-gold' : 'btn-ghost'}`}
                          onClick={() => setPreviewRoom((prev) => (prev?.id === room.id ? null : room))}
                          title="Xem nhanh sơ đồ ghế thực tế của phòng này"
                          aria-expanded={previewRoom?.id === room.id}
                        >
                          <Icon name={previewRoom?.id === room.id ? 'eye-off' : 'eye'} />
                          {previewRoom?.id === room.id ? 'Ẩn sơ đồ' : 'Xem sơ đồ'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm catalog-edit-seats"
                          onClick={() => setLayoutRoom(room)}
                        >
                          <Icon name="edit" />
                          Thiết kế ghế
                        </button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(room)}>
                          Sửa tên/loại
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
                    {previewRoom?.id === room.id && (
                      <tr className="catalog-room-preview" role="row">
                        <td colSpan={6} role="cell">
                          <RoomMatrixPreview
                            room={room}
                            onEditLayout={(r) => setLayoutRoom(r)}
                            onClose={() => setPreviewRoom(null)}
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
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
