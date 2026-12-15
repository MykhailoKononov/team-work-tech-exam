import { LoaderCircle } from 'lucide-react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../api/client'
import { Modal } from '../components/Modal'
import { StudentForm } from '../components/StudentForm'
import { changedFields, fullName } from '../lib/students'
import { EditorContext, useData, useToast } from './hooks'

/**
 * Owns the "Add / Edit student" form and the delete confirmation,
 * so the top bar, the table and the profile page share one implementation.
 */
export function StudentEditorProvider({ children }) {
  const [form, setForm] = useState({ open: false, student: null })
  const [deleting, setDeleting] = useState({ open: false, student: null, busy: false })
  const afterDelete = useRef(null)
  const { invalidate } = useData()
  const toast = useToast()
  const navigate = useNavigate()

  const openCreate = useCallback(() => setForm({ open: true, student: null }), [])
  const openEdit = useCallback((student) => setForm({ open: true, student }), [])
  const closeForm = useCallback(() => setForm((s) => ({ ...s, open: false })), [])

  const confirmDelete = useCallback((student, { onDeleted } = {}) => {
    afterDelete.current = onDeleted ?? null
    setDeleting({ open: true, student, busy: false })
  }, [])
  const closeDelete = useCallback(() => setDeleting((s) => ({ ...s, open: false })), [])

  const editing = form.student

  // Errors are thrown back to the form, which shows field messages next to the inputs.
  async function handleSubmit(payload) {
    if (editing) {
      const changes = changedFields(editing, payload)
      if (!Object.keys(changes).length) {
        closeForm()
        toast({ tone: 'info', title: 'Nothing to save', description: 'No fields were changed.' })
        return
      }
      const updated = await api.updateStudent(editing.id, changes)
      toast({ title: 'Changes saved', description: `${fullName(updated)}’s record is up to date.` })
    } else {
      const created = await api.createStudent(payload)
      toast({
        title: 'Student added',
        description: `${fullName(created)} joined group ${created.group}.`,
        action: { label: 'View profile', onClick: () => navigate(`/students/${created.id}`) },
      })
    }
    invalidate()
    closeForm()
  }

  async function handleDelete() {
    const student = deleting.student
    setDeleting((s) => ({ ...s, busy: true }))
    try {
      await api.deleteStudent(student.id)
      setDeleting({ open: false, student, busy: false })
      afterDelete.current?.()
      invalidate()
      toast({ tone: 'info', title: 'Student deleted', description: `${fullName(student)} was removed from the registry.` })
    } catch (err) {
      setDeleting((s) => ({ ...s, busy: false }))
      toast({ tone: 'error', title: 'Could not delete the student', description: err.message })
    }
  }

  const value = useMemo(() => ({ openCreate, openEdit, confirmDelete }), [openCreate, openEdit, confirmDelete])

  return (
    <EditorContext value={value}>
      {children}

      <Modal
        open={form.open}
        onClose={closeForm}
        size="lg"
        title={editing ? 'Edit student' : 'Add a new student'}
        description={editing ? `Update ${fullName(editing)}’s record.` : 'Fill in the details to enroll a student.'}
      >
        <StudentForm key={editing?.id ?? 'new'} initial={editing} onSubmit={handleSubmit} onCancel={closeForm} />
      </Modal>

      <Modal
        open={deleting.open}
        onClose={closeDelete}
        size="sm"
        title="Delete this student?"
        description={
          deleting.student
            ? `${fullName(deleting.student)} (${deleting.student.email}) will be removed permanently. This can’t be undone.`
            : undefined
        }
      >
        <div className="modal__footer">
          <button type="button" className="btn btn--secondary" onClick={closeDelete} data-autofocus>
            Cancel
          </button>
          <button type="button" className="btn btn--danger" onClick={handleDelete} disabled={deleting.busy}>
            {deleting.busy && <LoaderCircle size={16} className="spin" aria-hidden="true" />}
            Delete student
          </button>
        </div>
      </Modal>
    </EditorContext>
  )
}
