import { CircleAlert, LoaderCircle } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import { api } from '../api/client'
import { useQuery } from '../context/hooks'
import { GRADE_MAX, GRADE_MIN, YEARS } from '../lib/students'
import { toPayload, validateStudent } from '../lib/validation'

function toFormValues(student) {
  return {
    first_name: student?.first_name ?? '',
    last_name: student?.last_name ?? '',
    email: student?.email ?? '',
    group: student?.group ?? '',
    year: String(student?.year ?? 1),
    average_grade: student?.average_grade == null ? '' : String(student.average_grade),
  }
}

function Field({ name, label, error, hint, required, full, children }) {
  return (
    <div className={`field${full ? ' field--full' : ''}${error ? ' field--invalid' : ''}`}>
      <label className="field__label" htmlFor={`f-${name}`}>
        {label}
        {required && (
          <span className="field__req" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p className="field__error" id={`f-${name}-msg`}>
          <CircleAlert size={13} aria-hidden="true" />
          {error}
        </p>
      ) : (
        hint && (
          <p className="field__hint" id={`f-${name}-msg`}>
            {hint}
          </p>
        )
      )}
    </div>
  )
}

export function StudentForm({ initial, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(initial))
  const [submitted, setSubmitted] = useState(false)
  const [serverErrors, setServerErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)
  const formRef = useRef(null)
  const groupsListId = useId()

  // Existing groups as suggestions for the Group field.
  const stats = useQuery('stats', api.stats)
  const groups = stats.data?.by_group?.map((g) => g.group) ?? []

  const clientErrors = useMemo(() => (submitted ? validateStudent(values) : {}), [submitted, values])
  const errors = { ...serverErrors, ...clientErrors }
  const errorCount = Object.keys(errors).length

  function setField(name, value) {
    setValues((prev) => ({ ...prev, [name]: value }))
    if (serverErrors[name]) setServerErrors(({ [name]: _removed, ...rest }) => rest)
  }

  const bind = (name, hasHint = false) => ({
    id: `f-${name}`,
    name,
    value: values[name],
    onChange: (e) => setField(name, e.target.value),
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] || hasHint ? `f-${name}-msg` : undefined,
  })

  const focusField = (name) => formRef.current?.querySelector(`[name="${name}"]`)?.focus()

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitted(true)
    setFormError(null)
    const found = validateStudent(values)
    if (Object.keys(found).length) {
      focusField(Object.keys(found)[0])
      return
    }
    setSaving(true)
    try {
      await onSubmit(toPayload(values))
    } catch (err) {
      const fieldErrors = err.fieldErrors ?? {}
      if (Object.keys(fieldErrors).length) {
        setServerErrors(fieldErrors)
        focusField(Object.keys(fieldErrors)[0])
      } else {
        setFormError(err.message)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <form ref={formRef} className="modal__form" onSubmit={handleSubmit} noValidate>
      <div className="modal__body">
        {(formError || errorCount > 0) && (
          <div className="form-alert" role="alert">
            <CircleAlert size={16} aria-hidden="true" />
            {formError ?? (errorCount === 1 ? 'One field needs your attention.' : `${errorCount} fields need your attention.`)}
          </div>
        )}

        <fieldset className="form-section">
          <legend className="form-section__title">Personal details</legend>
          <div className="form-grid">
            <Field name="first_name" label="First name" required error={errors.first_name}>
              <input className="input" autoComplete="off" maxLength={50} placeholder="Anna" data-autofocus {...bind('first_name')} />
            </Field>
            <Field name="last_name" label="Last name" required error={errors.last_name}>
              <input className="input" autoComplete="off" maxLength={50} placeholder="Kowalska" {...bind('last_name')} />
            </Field>
            <Field name="email" label="Email" required full error={errors.email}>
              <input className="input" type="email" autoComplete="off" placeholder="anna.kowalska@stu.vistula.edu.pl" {...bind('email')} />
            </Field>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section__title">Academic details</legend>
          <div className="form-grid form-grid--3">
            <Field name="group" label="Group" required error={errors.group} hint="e.g. CS-21">
              <input className="input" autoComplete="off" maxLength={20} placeholder="CS-21" list={groupsListId} {...bind('group', true)} />
              <datalist id={groupsListId}>
                {groups.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </Field>
            <Field name="year" label="Year of study" required error={errors.year}>
              <select className="select" {...bind('year')}>
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    Year {y}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              name="average_grade"
              label="Average grade"
              error={errors.average_grade}
              hint={`${GRADE_MIN.toFixed(1)}–${GRADE_MAX.toFixed(1)}, empty if not graded`}
            >
              <input
                className="input"
                type="number"
                inputMode="decimal"
                step="0.01"
                min={GRADE_MIN}
                max={GRADE_MAX}
                placeholder="4.50"
                {...bind('average_grade', true)}
              />
            </Field>
          </div>
        </fieldset>
      </div>

      <footer className="modal__footer">
        <button type="button" className="btn btn--secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving && <LoaderCircle size={16} className="spin" aria-hidden="true" />}
          {initial ? 'Save changes' : 'Add student'}
        </button>
      </footer>
    </form>
  )
}
