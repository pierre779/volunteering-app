import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './stylesheets/calendar.css'
import { API_BASE } from './Opportunities'
import { getCookie } from './SignIn'

// One event, exactly as the backend sends it in eventOBJ (a row of the Events table)
type EventRow = {
  EventID: number
  event_title: string
  event_description: string | null
  location: string
  start_time: string
  end_time: string
}

// One item from POST /api/v1/retrieveApps
type CalendarApplication = {
  applicationID: number
  application_status: string
  date_submitted: string
  eventOBJ: EventRow | undefined // undefined if the event was deleted
}

// An application paired with its event, after we've checked the event exists
type CalendarEntry = {
  applicationId: number
  status: string
  event: EventRow
  start: Date
  end: Date
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const monthFormatter = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })
const dayHeadingFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
})
const shortDateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
})
const timeFormatter = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })

// "2026-12-12" style key for a date in the user's own time zone.
// Events and calendar cells are matched by this key.
function dayKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function addMonths(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1)
}

// Every date shown in the month grid: whole weeks from the Sunday on or before the 1st
// to the Saturday on or after the last day of the month.
function buildMonthGrid(month: Date) {
  const first = startOfMonth(month)
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0)

  const gridStart = new Date(first)
  gridStart.setDate(first.getDate() - first.getDay())

  const gridEnd = new Date(last)
  gridEnd.setDate(last.getDate() + (6 - last.getDay()))

  const days: Date[] = []
  for (const day = new Date(gridStart); day <= gridEnd; day.setDate(day.getDate() + 1)) {
    days.push(new Date(day))
  }
  return days
}

// Picks the pill color for an application status
function statusClass(status: string) {
  const value = status.toLowerCase()

  if (value === 'approved' || value === 'accepted' || value === 'confirmed') {
    return 'cal-status cal-status--approved'
  } else if (value === 'rejected' || value === 'denied' || value === 'cancelled') {
    return 'cal-status cal-status--rejected'
  }
  return 'cal-status'
}

// Asks the backend for every application the signed-in user has made.
// This follows the same pattern as Home.tsx: the email comes from the sign-in cookie.
async function fetchMyApplications(signal: AbortSignal): Promise<CalendarApplication[]> {
  const email = atob(getCookie('email'))

  const response = await fetch(`${API_BASE}/retrieveApps`, {
    method: 'POST',
    body: JSON.stringify({ email }),
    headers: { 'Content-Type': 'application/json' },
    signal,
  })

  if (!response.ok) {
    throw new Error('We could not load your events right now.')
  }
  return (await response.json()) as CalendarApplication[]
}

export default function Calendar() {
  const today = new Date()

  const [entries, setEntries] = useState<CalendarEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  // The month being shown, and the day whose events are listed beside it
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(new Date()))
  const [selectedKey, setSelectedKey] = useState(() => dayKey(new Date()))

  // Load the user's applications. Runs on first load and again when "Try again" is pressed.
  useEffect(() => {
    const controller = new AbortController()

    fetchMyApplications(controller.signal)
      .then((applications) => {
        // Skip applications whose event no longer exists, then sort by start time
        const loaded: CalendarEntry[] = []
        for (const application of applications) {
          if (application.eventOBJ !== undefined) {
            loaded.push({
              applicationId: application.applicationID,
              status: application.application_status,
              event: application.eventOBJ,
              start: new Date(application.eventOBJ.start_time),
              end: new Date(application.eventOBJ.end_time),
            })
          }
        }
        loaded.sort((a, b) => a.start.getTime() - b.start.getTime())

        setEntries(loaded)
        setLoadError(null)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setLoadError(
          error instanceof Error && error.message !== 'Failed to fetch'
            ? error.message
            : 'Cannot reach the server. Make sure it is running.',
        )
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [reloadToken])

  function retryLoad() {
    setLoading(true)
    setLoadError(null)
    setReloadToken((token) => token + 1)
  }

  // Selecting a day from another month (the grayed-out edge days) also switches to that month
  function selectDay(day: Date) {
    setSelectedKey(dayKey(day))
    setVisibleMonth(startOfMonth(day))
  }

  // Group events by day so each grid cell can look up its own events quickly
  const entriesByDay = new Map<string, CalendarEntry[]>()
  for (const entry of entries) {
    const key = dayKey(entry.start)
    const list = entriesByDay.get(key) ?? []
    list.push(entry)
    entriesByDay.set(key, list)
  }

  const todayKey = dayKey(today)
  const selectedDate = new Date(`${selectedKey}T00:00:00`)
  const selectedEntries = entriesByDay.get(selectedKey) ?? []
  const upcomingCount = entries.filter((entry) => entry.end >= today).length

  // The first event after the selected day, for the "Jump to next event" button
  const nextEntry = entries.find((entry) => dayKey(entry.start) > selectedKey)

  return (
    <main className="cal-page">
      <header className="cal-header">
        <p className="cal-eyebrow">Volunteer</p>
        <h1>My calendar</h1>
        <p className="cal-intro">
          {!loading && !loadError && entries.length > 0
            ? `You're signed up for ${upcomingCount} upcoming ${upcomingCount === 1 ? 'event' : 'events'}. Pick a day to see the details.`
            : 'Every event you apply to shows up here. Pick a day to see the details.'}
        </p>
      </header>

      {loading && <p className="cal-state">Loading your events...</p>}

      {!loading && loadError && (
        <div className="cal-state cal-state--error" role="alert">
          <p>{loadError}</p>
          <button type="button" className="cal-button" onClick={retryLoad}>
            Try again
          </button>
        </div>
      )}

      {!loading && !loadError && entries.length === 0 && (
        <div className="cal-state">
          <p>You haven't signed up for any events yet.</p>
          <Link className="cal-button" to="/home/opportunities">
            Find an opportunity
          </Link>
        </div>
      )}

      {!loading && !loadError && entries.length > 0 && (
        <div className="cal-layout">
          {/* Left: the month grid */}
          <section className="cal-month" aria-label="Month view">
            <div className="cal-month__toolbar">
              <h2>{monthFormatter.format(visibleMonth)}</h2>
              <div className="cal-month__nav">
                <button
                  type="button"
                  className="cal-icon-button"
                  aria-label="Previous month"
                  onClick={() => setVisibleMonth((month) => addMonths(month, -1))}
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="cal-button cal-button--secondary"
                  onClick={() => selectDay(today)}
                >
                  Today
                </button>
                <button
                  type="button"
                  className="cal-icon-button"
                  aria-label="Next month"
                  onClick={() => setVisibleMonth((month) => addMonths(month, 1))}
                >
                  ›
                </button>
              </div>
            </div>

            <div className="cal-grid" role="grid">
              {WEEKDAYS.map((weekday) => (
                <div key={weekday} className="cal-weekday" role="columnheader">
                  {weekday}
                </div>
              ))}

              {buildMonthGrid(visibleMonth).map((day) => {
                const key = dayKey(day)
                const dayEntries = entriesByDay.get(key) ?? []
                const inMonth = day.getMonth() === visibleMonth.getMonth()

                // Build the class list for this cell
                let className = 'cal-day'
                if (!inMonth) className += ' cal-day--outside'
                if (key === todayKey) className += ' cal-day--today'
                if (key === selectedKey) className += ' cal-day--selected'
                if (dayEntries.length > 0) className += ' cal-day--has-events'

                const eventCountLabel =
                  dayEntries.length === 0
                    ? 'no events'
                    : `${dayEntries.length} ${dayEntries.length === 1 ? 'event' : 'events'}`

                return (
                  <button
                    key={key}
                    type="button"
                    className={className}
                    aria-pressed={key === selectedKey}
                    aria-label={`${dayHeadingFormatter.format(day)}, ${eventCountLabel}`}
                    onClick={() => selectDay(day)}
                  >
                    <span className="cal-day__number">{day.getDate()}</span>

                    {/* Up to two event titles fit in a cell; the rest become "+N more" */}
                    {dayEntries.slice(0, 2).map((entry) => (
                      <span key={entry.applicationId} className="cal-chip">
                        {entry.event.event_title}
                      </span>
                    ))}
                    {dayEntries.length > 2 && (
                      <span className="cal-more">+{dayEntries.length - 2} more</span>
                    )}

                    {/* On phones the titles are hidden and a dot shows instead */}
                    {dayEntries.length > 0 && <span className="cal-dot" aria-hidden="true" />}
                  </button>
                )
              })}
            </div>
          </section>

          {/* Right: the events on the selected day */}
          <section className="cal-day-panel" aria-live="polite" aria-label="Selected day">
            <p className="cal-day-panel__label">
              {selectedKey === todayKey ? 'Today' : 'Selected day'}
            </p>
            <h2>{dayHeadingFormatter.format(selectedDate)}</h2>

            {selectedEntries.length === 0 ? (
              <div className="cal-empty">
                <p>No events on this day.</p>
                {nextEntry && (
                  <button
                    type="button"
                    className="cal-button cal-button--secondary"
                    onClick={() => selectDay(nextEntry.start)}
                  >
                    Next event: {shortDateFormatter.format(nextEntry.start)}
                  </button>
                )}
              </div>
            ) : (
              <ul className="cal-event-list">
                {selectedEntries.map((entry) => (
                  <li key={entry.applicationId} className="cal-event">
                    <div className="cal-event__top">
                      <span className="cal-event__time">
                        {timeFormatter.format(entry.start)} – {timeFormatter.format(entry.end)}
                      </span>
                      <span className={statusClass(entry.status)}>{entry.status}</span>
                    </div>

                    <h3>{entry.event.event_title}</h3>

                    <dl className="cal-event__meta">
                      <div>
                        <dt>Where</dt>
                        <dd>{entry.event.location}</dd>
                      </div>
                    </dl>

                    {entry.event.event_description && (
                      <p className="cal-event__description">{entry.event.event_description}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </main>
  )
}
