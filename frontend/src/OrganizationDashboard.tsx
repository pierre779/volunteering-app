import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import './stylesheets/organization-dashboard.css'

const API_BASE = 'http://localhost:5001/api/v1'

type Category = {
  id: number
  name: string
}

type OrgEvent = {
  id: number
  title: string
  description: string | null
  location: string
  startTime: string
  endTime: string
  maxCapacity: number | null
  currentCapacity: number
  categoryId: number
  category: string
}

type Member = {
  id: number
  email: string
  firstName: string | null
  lastName: string | null
}

type Organization = {
  organizationId: number
  name: string
  description: string | null
  address: string
  contactEmail: string
}

type EventFormState = {
  title: string
  description: string
  location: string
  startTime: string
  endTime: string
  categoryId: string
  maxCapacity: string
}

type Feedback = {
  kind: 'success' | 'error'
  message: string
}

const emptyEventForm: EventFormState = {
  title: '',
  description: '',
  location: '',
  startTime: '',
  endTime: '',
  categoryId: '',
  maxCapacity: '',
}

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: 'numeric',
  minute: '2-digit',
})

function getCookie(name: string): string | null {
  const decodedCookie = decodeURIComponent(document.cookie)
  const splitCookie = decodedCookie.split('; ')
  let result: string | null = null

  splitCookie.forEach((pair) => {
    if (pair.indexOf(name) === 0) {
      result = pair.substring(name.length + 1)
    }
  })

  return result
}

function readSignedInCookie(name: string): string | null {
  const raw = getCookie(name)
  if (raw === null || raw === '') return null

  try {
    const value = atob(raw)
    return value === '' ? null : value
  } catch {
    return null
  }
}

function formatWhen(start: string, end: string) {
  return `${dateFormatter.format(new Date(start))} to ${timeFormatter.format(new Date(end))}`
}

function toDateTimeLocalValue(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function memberName(member: Member) {
  const fullName = [member.firstName, member.lastName].filter(Boolean).join(' ').trim()
  return fullName === '' ? member.email : fullName
}

function spotsLabel(event: OrgEvent) {
  if (event.maxCapacity === null) return 'Open to all'
  return `${event.currentCapacity}/${event.maxCapacity} filled`
}

export default function OrganizationDashboard() {
  const email = readSignedInCookie('email')
  const password = readSignedInCookie('password')
  const signedIn = email !== null && password !== null

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  const [organization, setOrganization] = useState<Organization | null>(null)
  const [events, setEvents] = useState<OrgEvent[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [currentUserId, setCurrentUserId] = useState<number | null>(null)

  const [showEventForm, setShowEventForm] = useState(false)
  const [editingEventId, setEditingEventId] = useState<number | null>(null)
  const [eventForm, setEventForm] = useState<EventFormState>(emptyEventForm)
  const [eventBusy, setEventBusy] = useState(false)
  const [eventFeedback, setEventFeedback] = useState<Feedback | null>(null)

  const [memberEmail, setMemberEmail] = useState('')
  const [memberBusy, setMemberBusy] = useState(false)
  const [memberFeedback, setMemberFeedback] = useState<Feedback | null>(null)
  const [removingMemberId, setRemovingMemberId] = useState<number | null>(null)
  const [deletingEventId, setDeletingEventId] = useState<number | null>(null)

  useEffect(() => {
    if (!signedIn || email === null || password === null) {
      setLoading(false)
      setLoadError(null)
      return
    }

    const controller = new AbortController()

    async function loadDashboard() {
      try {
        const response = await fetch(`${API_BASE}/organization/dashboard`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
          signal: controller.signal,
        })

        const body = (await response.json().catch(() => null)) as
          | {
              message?: string
              user?: { id: number }
              organization?: Organization
              events?: OrgEvent[]
              members?: Member[]
              categories?: Category[]
            }
          | null

        if (!response.ok) {
          throw new Error(body?.message ?? 'Could not load the organization dashboard.')
        }

        setCurrentUserId(body?.user?.id ?? null)
        setOrganization(body?.organization ?? null)
        setEvents(body?.events ?? [])
        setMembers(body?.members ?? [])
        setCategories(body?.categories ?? [])
        setLoadError(null)
      } catch (error) {
        if (controller.signal.aborted) return
        setOrganization(null)
        setEvents([])
        setMembers([])
        setCategories([])
        setLoadError(
          error instanceof Error && error.message !== 'Failed to fetch'
            ? error.message
            : 'Cannot reach the organization server. Make sure it is running.',
        )
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadDashboard()
    return () => controller.abort()
  }, [signedIn, email, password, reloadToken])

  function retryLoad() {
    setLoading(true)
    setLoadError(null)
    setReloadToken((token) => token + 1)
  }

  function openCreateForm() {
    setEditingEventId(null)
    setEventForm({
      ...emptyEventForm,
      categoryId: categories[0] ? String(categories[0].id) : '',
    })
    setEventFeedback(null)
    setShowEventForm(true)
  }

  function openEditForm(event: OrgEvent) {
    setEditingEventId(event.id)
    setEventForm({
      title: event.title,
      description: event.description ?? '',
      location: event.location,
      startTime: toDateTimeLocalValue(event.startTime),
      endTime: toDateTimeLocalValue(event.endTime),
      categoryId: String(event.categoryId),
      maxCapacity: event.maxCapacity === null ? '' : String(event.maxCapacity),
    })
    setEventFeedback(null)
    setShowEventForm(true)
  }

  function closeEventForm() {
    setShowEventForm(false)
    setEditingEventId(null)
    setEventForm(emptyEventForm)
  }

  async function submitEventForm(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (email === null || password === null) return

    setEventBusy(true)
    setEventFeedback(null)

    const payload = {
      email,
      password,
      title: eventForm.title,
      description: eventForm.description,
      location: eventForm.location,
      startTime: eventForm.startTime,
      endTime: eventForm.endTime,
      categoryId: Number(eventForm.categoryId),
      maxCapacity: eventForm.maxCapacity === '' ? null : Number(eventForm.maxCapacity),
    }

    try {
      const response = await fetch(
        editingEventId === null
          ? `${API_BASE}/organization/events`
          : `${API_BASE}/organization/events/${editingEventId}`,
        {
          method: editingEventId === null ? 'POST' : 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      )

      const body = (await response.json().catch(() => null)) as { message?: string } | null

      if (!response.ok) {
        setEventFeedback({
          kind: 'error',
          message: body?.message ?? 'Something went wrong. Please try again.',
        })
        return
      }

      closeEventForm()
      setEventFeedback({
        kind: 'success',
        message: editingEventId === null ? 'Event created.' : 'Event updated.',
      })
      setReloadToken((token) => token + 1)
    } catch {
      setEventFeedback({
        kind: 'error',
        message: 'Cannot reach the server. Check your connection and try again.',
      })
    } finally {
      setEventBusy(false)
    }
  }

  async function deleteEvent(eventId: number) {
    if (email === null || password === null) return

    setDeletingEventId(eventId)
    setEventFeedback(null)

    try {
      const response = await fetch(`${API_BASE}/organization/events/${eventId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const body = (await response.json().catch(() => null)) as { message?: string } | null

      if (!response.ok) {
        setEventFeedback({
          kind: 'error',
          message: body?.message ?? 'Could not delete that event.',
        })
        return
      }

      if (editingEventId === eventId) closeEventForm()
      setEventFeedback({ kind: 'success', message: 'Event deleted.' })
      setReloadToken((token) => token + 1)
    } catch {
      setEventFeedback({
        kind: 'error',
        message: 'Cannot reach the server. Check your connection and try again.',
      })
    } finally {
      setDeletingEventId(null)
    }
  }

  async function addMember(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (email === null || password === null) return

    setMemberBusy(true)
    setMemberFeedback(null)

    try {
      const response = await fetch(`${API_BASE}/organization/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, memberEmail }),
      })

      const body = (await response.json().catch(() => null)) as { message?: string } | null

      if (!response.ok) {
        setMemberFeedback({
          kind: 'error',
          message: body?.message ?? 'Could not add that member.',
        })
        return
      }

      setMemberEmail('')
      setMemberFeedback({ kind: 'success', message: 'Member added.' })
      setReloadToken((token) => token + 1)
    } catch {
      setMemberFeedback({
        kind: 'error',
        message: 'Cannot reach the server. Check your connection and try again.',
      })
    } finally {
      setMemberBusy(false)
    }
  }

  async function removeMember(memberId: number) {
    if (email === null || password === null) return

    setRemovingMemberId(memberId)
    setMemberFeedback(null)

    try {
      const response = await fetch(`${API_BASE}/organization/members/${memberId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const body = (await response.json().catch(() => null)) as { message?: string } | null

      if (!response.ok) {
        setMemberFeedback({
          kind: 'error',
          message: body?.message ?? 'Could not remove that member.',
        })
        return
      }

      setMemberFeedback({ kind: 'success', message: 'Member removed.' })
      setReloadToken((token) => token + 1)
    } catch {
      setMemberFeedback({
        kind: 'error',
        message: 'Cannot reach the server. Check your connection and try again.',
      })
    } finally {
      setRemovingMemberId(null)
    }
  }

  return (
    <main className="org-page">
      <header className="org-header">
        <p className="org-eyebrow">Organization</p>
        <h1>Organization dashboard</h1>
        <p className="org-intro">
          Manage the events your organization hosts and the members who help run them.
        </p>
        <nav className="org-nav" aria-label="Organization shortcuts">
          <Link to="/opportunities">Volunteer opportunities</Link>
          <Link to="/signin">Sign in</Link>
        </nav>
      </header>

      {!signedIn && (
        <div className="org-notice" role="status">
          You need to be signed in as an organization member to use this page.{' '}
          <Link to="/signin">Sign in</Link>
        </div>
      )}

      {signedIn && loading && <p className="org-state">Loading organization dashboard...</p>}

      {signedIn && !loading && loadError && (
        <div className="org-state org-state--error" role="alert">
          <p>{loadError}</p>
          <button type="button" className="org-button" onClick={retryLoad}>
            Try again
          </button>
        </div>
      )}

      {signedIn && !loading && !loadError && organization && (
        <>
          <section className="org-summary" aria-label="Organization details">
            <h2>{organization.name}</h2>
            {organization.description && <p>{organization.description}</p>}
            <p className="org-summary__meta">
              {organization.address} · {organization.contactEmail}
            </p>
          </section>

          <section className="org-section" aria-labelledby="org-events-heading">
            <div className="org-section__header">
              <h2 id="org-events-heading">Hosted events</h2>
              {!showEventForm && (
                <button type="button" className="org-button" onClick={openCreateForm}>
                  Add event
                </button>
              )}
            </div>

            {eventFeedback && (
              <p
                className={`org-feedback org-feedback--${eventFeedback.kind}`}
                role="status"
              >
                {eventFeedback.message}
              </p>
            )}

            {showEventForm && (
              <form className="org-form" onSubmit={(event) => void submitEventForm(event)}>
                <h3>{editingEventId === null ? 'New event' : 'Edit event'}</h3>

                <div className="org-field">
                  <label htmlFor="org-event-title">Title</label>
                  <input
                    id="org-event-title"
                    value={eventForm.title}
                    onChange={(event) =>
                      setEventForm((previous) => ({ ...previous, title: event.target.value }))
                    }
                    required
                  />
                </div>

                <div className="org-field">
                  <label htmlFor="org-event-description">Description</label>
                  <textarea
                    id="org-event-description"
                    value={eventForm.description}
                    onChange={(event) =>
                      setEventForm((previous) => ({
                        ...previous,
                        description: event.target.value,
                      }))
                    }
                  />
                </div>

                <div className="org-field">
                  <label htmlFor="org-event-location">Location</label>
                  <input
                    id="org-event-location"
                    value={eventForm.location}
                    onChange={(event) =>
                      setEventForm((previous) => ({
                        ...previous,
                        location: event.target.value,
                      }))
                    }
                    required
                  />
                </div>

                <div className="org-form__row">
                  <div className="org-field">
                    <label htmlFor="org-event-start">Start</label>
                    <input
                      id="org-event-start"
                      type="datetime-local"
                      value={eventForm.startTime}
                      onChange={(event) =>
                        setEventForm((previous) => ({
                          ...previous,
                          startTime: event.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                  <div className="org-field">
                    <label htmlFor="org-event-end">End</label>
                    <input
                      id="org-event-end"
                      type="datetime-local"
                      value={eventForm.endTime}
                      onChange={(event) =>
                        setEventForm((previous) => ({
                          ...previous,
                          endTime: event.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="org-form__row">
                  <div className="org-field">
                    <label htmlFor="org-event-category">Category</label>
                    <select
                      id="org-event-category"
                      value={eventForm.categoryId}
                      onChange={(event) =>
                        setEventForm((previous) => ({
                          ...previous,
                          categoryId: event.target.value,
                        }))
                      }
                      required
                    >
                      <option value="" disabled>
                        Select a category
                      </option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="org-field">
                    <label htmlFor="org-event-capacity">Max capacity</label>
                    <input
                      id="org-event-capacity"
                      type="number"
                      min={1}
                      placeholder="Leave blank for open"
                      value={eventForm.maxCapacity}
                      onChange={(event) =>
                        setEventForm((previous) => ({
                          ...previous,
                          maxCapacity: event.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="org-form__actions">
                  <button type="submit" className="org-button" disabled={eventBusy}>
                    {eventBusy
                      ? 'Saving...'
                      : editingEventId === null
                        ? 'Create event'
                        : 'Save changes'}
                  </button>
                  <button
                    type="button"
                    className="org-button org-button--secondary"
                    disabled={eventBusy}
                    onClick={closeEventForm}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {events.length === 0 ? (
              <p className="org-state">No events yet. Add one to get started.</p>
            ) : (
              <ul className="org-list">
                {events.map((event) => (
                  <li key={event.id} className="org-card">
                    <div className="org-card__top">
                      <span className="org-tag">{event.category}</span>
                      <span className="org-spots">{spotsLabel(event)}</span>
                    </div>
                    <h3>{event.title}</h3>
                    <dl className="org-meta">
                      <div>
                        <dt>When</dt>
                        <dd>{formatWhen(event.startTime, event.endTime)}</dd>
                      </div>
                      <div>
                        <dt>Where</dt>
                        <dd>{event.location}</dd>
                      </div>
                    </dl>
                    {event.description && (
                      <p className="org-description">{event.description}</p>
                    )}
                    <div className="org-actions">
                      <button
                        type="button"
                        className="org-button org-button--secondary"
                        onClick={() => openEditForm(event)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="org-button org-button--danger"
                        disabled={deletingEventId === event.id}
                        onClick={() => void deleteEvent(event.id)}
                      >
                        {deletingEventId === event.id ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="org-section" aria-labelledby="org-members-heading">
            <div className="org-section__header">
              <h2 id="org-members-heading">Members</h2>
            </div>

            {memberFeedback && (
              <p
                className={`org-feedback org-feedback--${memberFeedback.kind}`}
                role="status"
              >
                {memberFeedback.message}
              </p>
            )}

            <form className="org-form" onSubmit={(event) => void addMember(event)}>
              <h3>Add a member</h3>
              <div className="org-field">
                <label htmlFor="org-member-email">Account email</label>
                <input
                  id="org-member-email"
                  type="email"
                  value={memberEmail}
                  onChange={(event) => setMemberEmail(event.target.value)}
                  placeholder="teammate@email.com"
                  required
                />
              </div>
              <div className="org-form__actions">
                <button type="submit" className="org-button" disabled={memberBusy}>
                  {memberBusy ? 'Adding...' : 'Add member'}
                </button>
              </div>
            </form>

            <ul className="org-member-list">
              {members.map((member) => (
                <li key={member.id} className="org-member">
                  <div className="org-member__info">
                    <strong>
                      {memberName(member)}
                      {member.id === currentUserId ? ' (you)' : ''}
                    </strong>
                    <span>{member.email}</span>
                  </div>
                  <button
                    type="button"
                    className="org-button org-button--secondary"
                    disabled={removingMemberId === member.id}
                    onClick={() => void removeMember(member.id)}
                  >
                    {removingMemberId === member.id
                      ? 'Removing...'
                      : member.id === currentUserId
                        ? 'Leave'
                        : 'Remove'}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </main>
  )
}
