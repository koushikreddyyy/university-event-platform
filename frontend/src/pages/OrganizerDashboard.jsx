import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../lib/api';
import logo from '../assets/unievent-logo.png';

/* =========================================================
   EVENT CATEGORIES
========================================================= */

const categories = [
  'Hackathon',
  'Workshop',
  'Seminar',
  'Webinar',
  'Competition',
  'Cultural',
  'Sports',
  'Technical',
  'Guest Lecture',
  'Club Activity',
  'Conference',
  'Training',
  'Other',
];

/* =========================================================INITIAL EVENT FORM
========================================================= */

const initialForm = {
  title: '',
description: '',
category: 'Technical',
semester: '',

  startDateTime: '',
  endDateTime: '',

  venueName: '',
  buildingName: '',

  capacityLimit: '',
  registrationDeadline: '',

  registrationFee: '',

  /* Academic classification */
  creditType: 'None',
  ueCredits: 0,
  eeCredits: 0,

  /* Certificate classification */
  certificateGroup: 'None',

  /* Organizer details */
  organizerName: '',
  organizerClub: '',

  /* Guest speaker */
  guestSpeakerName: '',
  guestSpeakerDesignation: '',

  prerequisites: '',
  eligibility: '',

  contactEmail: '',
  contactPhone: '',

  tags: '',

  /* Payment */
  paymentRequired: false,
  upiId: '',
  paymentInstructions: '',

  /* Resources */
  brochureUrl: '',
  rulesUrl: '',
};

// Convert the backend Event model into the names used by this dashboard.
// The backend stores date/venue/capacity/fee/eventType, while the form uses
// startDateTime/venueName/capacityLimit/registrationFee/category.
const toDateTimeLocal = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
};

const normalizeEvent = (event) => {
  const venueParts = String(event.venue || '').split(',').map((part) => part.trim()).filter(Boolean);
  const capacity = Number(event.capacityLimit ?? event.capacity ?? 0);
  const vacancies = event.vacancies == null ? null : Number(event.vacancies);
  const registrationCount = Number(
    event.registrationCount ??
    (vacancies !== null ? Math.max(0, capacity - vacancies) : 0)
  );
  const rawStatus = String(event.status || '');
  const statusMap = {
    approved: 'Published',
    pending: 'Pending Approval',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
    published: 'Published',
    'pending approval': 'Pending Approval',
  };

  return {
    ...event,
    category: event.category || event.eventType || 'Technical',
    startDateTime: event.startDateTime || event.date || '',
    endDateTime: event.endDateTime || '',
    venueName: event.venueName || venueParts[0] || '',
    buildingName: event.buildingName || venueParts.slice(1).join(', '),
    capacityLimit: capacity,
    vacancies: vacancies === null ? Math.max(0, capacity - registrationCount) : vacancies,
    registrationCount,
    registrationDeadline: event.registrationDeadline || '',
    registrationFee: event.registrationFee ?? event.fee ?? 0,
    organizerClub: event.organizerClub || event.organization || '',
    organizerName: event.organizerName || event.organizer?.name || '',
    contactEmail: event.contactEmail || String(event.contact || '').split('|')[0]?.trim() || '',
    contactPhone: event.contactPhone || String(event.contact || '').split('|')[1]?.trim() || '',
    status: statusMap[rawStatus.toLowerCase()] || rawStatus || 'Pending Approval',
  };
};

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function OrganizerDashboard() {
  const navigate = useNavigate();

  const user = JSON.parse(
    localStorage.getItem('user') || '{}'
  );

  const [tab, setTab] = useState('dashboard');

  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] =
    useState(null);

  const [registrations, setRegistrations] =
    useState([]);

  const [editEvent, setEditEvent] =
    useState(null);

  const [loading, setLoading] =
    useState(false);

  const [form, setForm] =
    useState(initialForm);

  /* =======================================================
     FETCH EVENTS
  ======================================================= */

  const fetchEvents = async () => {
    try {
      const res = await api.get('/events/my-events');

      setEvents(
        Array.isArray(res.data?.events)
          ? res.data.events.map(normalizeEvent)
          : []
      );
    } catch {
      setEvents([]);
    }
  };

  useEffect(() => {
    let active = true;
    api
      .get('/events/my-events')
      .then((res) => {
        if (!active) return;
        setEvents(
          Array.isArray(res.data?.events)
            ? res.data.events.map(normalizeEvent)
            : []
        );
      })
      .catch(() => {
        if (active) setEvents([]);
      });
    return () => {
      active = false;
    };
  }, []);

  /* =======================================================
     FETCH REGISTRATIONS
  ======================================================= */

  const fetchRegistrations = async (eventId) => {
    try {
      const res = await api.get(
        `/registrations/event/${eventId}`
      );

      setRegistrations(
        Array.isArray(res.data?.registrations)
          ? res.data.registrations
          : []
      );
    } catch {
      setRegistrations([]);
    }
  };

  /* =======================================================
     RESET FORM
  ======================================================= */

  const resetForm = () => {
    setForm({
      ...initialForm,
      organizerName:
        user.name || '',
      organizerClub:
        user.clubName || '',
    });
  };

  /* =======================================================
     CREATE / UPDATE EVENT
  ======================================================= */

  const handleSubmit = async (e) => {
    e.preventDefault();

    // The UI uses descriptive field names such as category,
    // startDateTime, venueName and capacityLimit. The current
    // backend API expects eventType, date, venue and capacity.
    // Map the UI fields to the backend contract here.
    setLoading(true);

    try {
      const capacity = parseInt(form.capacityLimit, 10) || 0;
      const fee = parseFloat(form.registrationFee) || 0;

      const payload = {
        // Basic information
        title: form.title.trim(),
        description: form.description.trim(),
        eventType: form.category,
        semester: form.semester.trim(),

        // Organizer information
        organization:
          form.organizerClub.trim() ||
          user.organization ||
          user.name ||
          'University Organizer',

        // Schedule / venue
        date: form.startDateTime,
        venue: [
          form.venueName?.trim(),
          form.buildingName?.trim(),
        ]
          .filter(Boolean)
          .join(', '),

        capacity,
        registrationDeadline: form.registrationDeadline,

        // Registration / payment
        fee,
        paymentRequired: Boolean(form.paymentRequired),
        upiId: form.paymentRequired
          ? form.upiId.trim()
          : '',
        paymentInstructions: form.paymentRequired
          ? form.paymentInstructions.trim()
          : '',

        // Academic classification
        ueCredits:
          form.creditType === 'UE'
            ? Number(form.ueCredits) || 0
            : 0,
        eeCredits:
          form.creditType === 'EE'
            ? Number(form.eeCredits) || 0
            : 0,

        // Certificate classification
        certificateGroup:
          form.certificateGroup || 'None',

        // Event details supported by the backend
        eligibility: form.eligibility.trim(),
        contact: [
          form.contactEmail?.trim(),
          form.contactPhone?.trim(),
        ]
          .filter(Boolean)
          .join(' | '),
        brochureUrl: form.brochureUrl.trim(),
        rulesUrl: form.rulesUrl.trim(),
      };

      // Client-side checks so the user gets a useful message
      // before the request reaches the backend validator.
      if (!payload.title) {
        toast.error('Event title is required');
        return;
      }

      if (!payload.description) {
        toast.error('Event description is required');
        return;
      }

      if (!payload.date) {
        toast.error('Start date and time is required');
        return;
      }

      if (!payload.venue) {
        toast.error('Venue is required');
        return;
      }

      if (!payload.capacity || payload.capacity < 1) {
        toast.error('Capacity must be at least 1');
        return;
      }

      if (!payload.registrationDeadline) {
        toast.error('Registration deadline is required');
        return;
      }
      if (!payload.semester) {
  toast.error('Please select an academic semester');
  return;
}

      if (editEvent) {
        // Editing support will use the same backend field mapping.
        await api.put(`/events/${editEvent._id}`, payload);

        toast.success('Event updated successfully!');
      } else {
        await api.post('/events', payload);

        toast.success(
          'Event submitted for approval!'
        );
      }

      await fetchEvents();

      setEditEvent(null);
      resetForm();
      setTab('events');
    } catch (err) {
      console.error('Save event error:', err);

      toast.error(
        err.response?.data?.message ||
          'Failed to save event'
      );
    } finally {
      setLoading(false);
    }
  };

  /* =======================================================
     DELETE EVENT
  ======================================================= */

  const deleteEvent = async (id) => {
    if (
      !window.confirm(
        'Are you sure you want to delete this event?'
      )
    ) {
      return;
    }

    try {
      await api.delete(`/events/${id}`);

      toast.success('Event deleted');

      fetchEvents();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          'Failed to delete event'
      );
    }
  };

  /* =======================================================
     OPEN EDIT
  ======================================================= */

  const openEdit = (rawEvent) => {
    const event = normalizeEvent(rawEvent);
    setEditEvent(event);

    let creditType = 'None';

    if (Number(event.ueCredits) > 0) {
      creditType = 'UE';
    } else if (Number(event.eeCredits) > 0) {
      creditType = 'EE';
    }

    setForm({
      title: event.title || '',
      description: event.description || '',
      category:
        event.category || 'Technical',

      semester: event.semester || '',

      startDateTime:
        toDateTimeLocal(event.startDateTime),

      endDateTime:
        event.endDateTime?.slice(0, 16) || '',

      venueName:
        event.venueName || '',

      buildingName:
        event.buildingName || '',

      capacityLimit:
        event.capacityLimit || '',

      registrationDeadline:
        toDateTimeLocal(event.registrationDeadline),

      registrationFee:
        event.registrationFee || '',

      creditType,

      ueCredits:
        event.ueCredits || 0,

      eeCredits:
        event.eeCredits || 0,

      certificateGroup:
        event.certificateGroup || 'None',

      organizerName:
        event.organizerName ||
        user.name ||
        '',

      organizerClub:
        event.organizerClub ||
        user.clubName ||
        '',

      guestSpeakerName:
        event.guestSpeaker?.name || '',

      guestSpeakerDesignation:
        event.guestSpeaker?.designation || '',

      prerequisites:
        event.prerequisites || '',

      eligibility:
        event.eligibility || '',

      contactEmail:
        event.contactEmail || '',

      contactPhone:
        event.contactPhone || '',

      tags:
        event.tags?.join(', ') || '',

      paymentRequired:
        Boolean(event.paymentRequired),

      upiId:
        event.upiId || '',

      paymentInstructions:
        event.paymentInstructions || '',

      brochureUrl:
        event.brochureUrl || '',

      rulesUrl:
        event.rulesUrl || '',
    });

    setTab('create');
  };

  /* =======================================================
     LOGOUT
  ======================================================= */

  const logout = () => {
    localStorage.clear();
    navigate('/');
  };

  /* =======================================================
     STATUS COLOR
  ======================================================= */

  const statusColor = (status) => {
    return (
      {
        Draft: '#888',
        'Pending Approval': '#f59e0b',
        Published: '#22c55e',
        'Registration Closed':
          '#ef4444',
        Completed: '#8b5cf6',
        Rejected: '#ef4444',
        Cancelled: '#ef4444',
      }[status] || '#888'
    );
  };

  /* =======================================================
     CREDIT LABEL
  ======================================================= */

  const getCreditLabel = (event) => {
    const labels = [];

    if (Number(event?.ueCredits) > 0) {
      labels.push(
        `UE ${event.ueCredits}`
      );
    }

    if (Number(event?.eeCredits) > 0) {
      labels.push(
        `EE ${event.eeCredits}`
      );
    }

    return labels.length
      ? labels.join(' • ')
      : 'No Academic Credit';
  };

  /* =======================================================
     STATISTICS
  ======================================================= */

  const totalRegistrations =
    events.reduce(
      (total, event) =>
        total +
        Number(
          event.registrationCount || 0
        ),
      0
    );

  const publishedEvents =
    events.filter(
      (event) =>
        event.status === 'Published'
    ).length;

  const pendingEvents =
    events.filter(
      (event) =>
        event.status ===
        'Pending Approval'
    ).length;

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0a0a0a',
        display: 'flex',
      }}
    >

      {/* ===================================================
          SIDEBAR
      =================================================== */}

      <div
        style={{
          width: 250,
          background: '#0d0d0d',
          borderRight:
            '1px solid #1a1a1a',
          padding: '24px 0',
          position: 'fixed',
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 50,
        }}
      >

        {/* Logo + User */}

        <div
          style={{
            padding:
              '0 24px 24px',
            borderBottom:
              '1px solid #1a1a1a',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <img
              src={logo}
              alt="UniEvent Hub"
              style={{
                width: 38,
                height: 38,
                objectFit: 'contain',
              }}
            />

            <div>
              <div
                style={{
                  fontSize: 19,
                  fontWeight: 800,
                  background:
                    'linear-gradient(135deg,#f59e0b,#ef4444)',
                  WebkitBackgroundClip:
                    'text',
                  WebkitTextFillColor:
                    'transparent',
                }}
              >
                UniEvent Hub
              </div>

              <div
                style={{
                  fontSize: 10,
                  color: '#666',
                }}
              >
                Organizer Portal
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: 18,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: '50%',
                background:
                  'linear-gradient(135deg,#f59e0b,#ef4444)',
                display: 'flex',
                alignItems:
                  'center',
                justifyContent:
                  'center',
                fontSize: 16,
                color: '#fff',
                fontWeight: 700,
              }}
            >
              {user.name?.[0]?.toUpperCase()}
            </div>

            <div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#fff',
                }}
              >
                {user.name}
              </div>

              <div
                style={{
                  fontSize: 11,
                  color: '#f59e0b',
                }}
              >
                Organizer / Club
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}

        <nav
          style={{
            flex: 1,
            padding: '16px 0',
            overflowY: 'auto',
          }}
        >
          {[
            {
              id: 'dashboard',
              icon: '📊',
              label: 'Dashboard',
            },
            {
              id: 'events',
              icon: '🎭',
              label: 'My Events',
            },
            {
              id: 'create',
              icon: '➕',
              label: 'Create Event',
            },
          ].map((item) => (
            <motion.button
              key={item.id}
              whileHover={{ x: 4 }}
              onClick={() => {
                setTab(item.id);

                if (
                  item.id ===
                  'create'
                ) {
                  setEditEvent(null);
                  resetForm();
                }
              }}
              style={{
                width: '100%',
                padding:
                  '12px 24px',
                background:
                  tab === item.id
                    ? 'linear-gradient(135deg,rgba(245,158,11,0.2),rgba(239,68,68,0.2))'
                    : 'transparent',
                border: 'none',
                borderLeft:
                  tab === item.id
                    ? '3px solid #f59e0b'
                    : '3px solid transparent',
                color:
                  tab === item.id
                    ? '#f59e0b'
                    : '#888',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: 14,
                display: 'flex',
                alignItems:
                  'center',
                gap: 10,
              }}
            >
              {item.icon}{' '}
              {item.label}
            </motion.button>
          ))}
        </nav>

        {/* Logout */}

        <div
          style={{
            padding:
              '16px 24px',
            borderTop:
              '1px solid #1a1a1a',
          }}
        >
          <motion.button
            whileHover={{
              scale: 1.02,
            }}
            onClick={logout}
            style={{
              width: '100%',
              padding: 10,
              background:
                'transparent',
              border:
                '1px solid #333',
              color: '#888',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 13,
            }}
          >
            🚪 Logout
          </motion.button>
        </div>
      </div>

      {/* ===================================================
          MAIN CONTENT
      =================================================== */}

      <div
        style={{
          marginLeft: 250,
          flex: 1,
          padding: 32,
          minWidth: 0,
        }}
      >

        {/* =================================================
            DASHBOARD
        ================================================= */}

        {tab === 'dashboard' && (
          <div>
            <h1
              style={{
                fontSize: 28,
                fontWeight: 700,
                marginBottom: 8,
              }}
            >
              Organizer Dashboard
            </h1>

            <p
              style={{
                color: '#888',
                marginBottom: 24,
              }}
            >
              Welcome back,{' '}
              {user.name}!
            </p>

            {/* Statistics */}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fit,minmax(200px,1fr))',
                gap: 16,
                marginBottom: 32,
              }}
            >
              {[
                {
                  label:
                    'Total Events',
                  value:
                    events.length,
                  color:
                    '#3b82f6',
                  icon: '🎭',
                },
                {
                  label:
                    'Published',
                  value:
                    publishedEvents,
                  color:
                    '#22c55e',
                  icon: '✅',
                },
                {
                  label:
                    'Pending Approval',
                  value:
                    pendingEvents,
                  color:
                    '#f59e0b',
                  icon: '⏳',
                },
                {
                  label:
                    'Total Registrations',
                  value:
                    totalRegistrations,
                  color:
                    '#8b5cf6',
                  icon: '👥',
                },
              ].map(
                (stat, index) => (
                  <motion.div
                    key={index}
                    whileHover={{
                      y: -4,
                    }}
                    style={{
                      background:
                        '#111',
                      borderRadius:
                        16,
                      padding: 20,
                      border:
                        `1px solid ${stat.color}22`,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 28,
                        marginBottom: 8,
                      }}
                    >
                      {stat.icon}
                    </div>

                    <div
                      style={{
                        fontSize: 28,
                        fontWeight: 700,
                        color:
                          stat.color,
                      }}
                    >
                      {stat.value}
                    </div>

                    <div
                      style={{
                        fontSize: 13,
                        color:
                          '#888',
                        marginTop: 4,
                      }}
                    >
                      {stat.label}
                    </div>
                  </motion.div>
                )
              )}
            </div>

            {/* Quick action */}

            <div
              style={{
                background:
                  'linear-gradient(135deg,rgba(245,158,11,0.1),rgba(239,68,68,0.08))',
                border:
                  '1px solid rgba(245,158,11,0.2)',
                borderRadius: 16,
                padding: 24,
                marginBottom: 32,
              }}
            >
              <h2
                style={{
                  fontSize: 20,
                  marginBottom: 8,
                }}
              >
                Create your next event 🚀
              </h2>

              <p
                style={{
                  color: '#888',
                  fontSize: 13,
                  marginBottom: 16,
                }}
              >
                Publish workshops,
                hackathons,
                seminars,
                competitions and
                other university
                activities.
              </p>

              <motion.button
                whileHover={{
                  scale: 1.03,
                }}
                onClick={() => {
                  setEditEvent(null);
                  resetForm();
                  setTab('create');
                }}
                style={{
                  padding:
                    '10px 18px',
                  background:
                    'linear-gradient(135deg,#f59e0b,#ef4444)',
                  border: 'none',
                  color: '#fff',
                  borderRadius: 8,
                  cursor:
                    'pointer',
                  fontWeight: 600,
                }}
              >
                ➕ Create Event
              </motion.button>
            </div>

            {/* Recent events */}

            <h2
              style={{
                fontSize: 20,
                fontWeight: 600,
                marginBottom: 16,
              }}
            >
              Recent Events
            </h2>

            {events.length === 0 ? (
              <div
                style={{
                  textAlign:
                    'center',
                  padding: 60,
                  color:
                    '#888',
                  background:
                    '#111',
                  borderRadius:
                    16,
                }}
              >
                No events created yet.
              </div>
            ) : (
              events
                .slice(0, 5)
                .map((event) => (
                  <motion.div
                    key={event._id}
                    whileHover={{
                      x: 4,
                    }}
                    style={{
                      background:
                        '#111',
                      borderRadius:
                        12,
                      padding: 16,
                      border:
                        '1px solid #1a1a1a',
                      marginBottom:
                        12,
                      display:
                        'flex',
                      justifyContent:
                        'space-between',
                      alignItems:
                        'center',
                    }}
                  >
                    <div>
                      <h3
                        style={{
                          fontSize: 15,
                          fontWeight: 600,
                          color:
                            '#fff',
                        }}
                      >
                        {event.title}
                      </h3>

                      <p
                        style={{
                          fontSize: 12,
                          color:
                            '#888',
                          marginTop: 4,
                        }}
                      >
                        {event.category}
                        {' • '}
                        {event.registrationCount ||
                          0}
                        /
                        {event.capacityLimit ||
                          0}{' '}
                        registered
                      </p>
                    </div>

                    <span
                      style={{
                        padding:
                          '4px 12px',
                        background:
                          `${statusColor(
                            event.status
                          )}22`,
                        color:
                          statusColor(
                            event.status
                          ),
                        borderRadius:
                          20,
                        fontSize: 12,
                      }}
                    >
                      {event.status}
                    </span>
                  </motion.div>
                ))
            )}
          </div>
        )}

        {/* =================================================
            MY EVENTS
        ================================================= */}

        {tab === 'events' && (
          <div>
            <div
              style={{
                display:
                  'flex',
                justifyContent:
                  'space-between',
                alignItems:
                  'center',
                marginBottom:
                  24,
              }}
            >
              <div>
                <h1
                  style={{
                    fontSize: 28,
                    fontWeight: 700,
                  }}
                >
                  My Events
                </h1>

                <p
                  style={{
                    color:
                      '#888',
                    marginTop: 5,
                  }}
                >
                  Create and manage
                  your university
                  events
                </p>
              </div>

              <motion.button
                whileHover={{
                  scale: 1.05,
                }}
                onClick={() => {
                  setEditEvent(
                    null
                  );
                  resetForm();
                  setTab('create');
                }}
                style={{
                  padding:
                    '10px 20px',
                  background:
                    'linear-gradient(135deg,#f59e0b,#ef4444)',
                  border: 'none',
                  color: '#fff',
                  borderRadius: 8,
                  cursor:
                    'pointer',
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                ➕ Create New Event
              </motion.button>
            </div>

            {events.length === 0 ? (
              <div
                style={{
                  textAlign:
                    'center',
                  padding: 80,
                  color:
                    '#888',
                }}
              >
                <div
                  style={{
                    fontSize: 48,
                    marginBottom:
                      16,
                  }}
                >
                  🎭
                </div>

                <p>
                  No events yet.
                  Create your
                  first event!
                </p>
              </div>
            ) : (
              <div
                style={{
                  display:
                    'grid',
                  gap: 16,
                }}
              >
                {events.map(
                  (event) => {
                    const capacity =
                      Number(
                        event.capacityLimit ||
                          0
                      );

                    const registered =
                      Number(event.registrationCount || 0);
                    const seatsLeft =
                      event.vacancies != null
                        ? Math.max(0, Number(event.vacancies))
                        : Math.max(0, capacity - registered);

                    const percentage =
                      capacity > 0
                        ? Math.min(
                            (registered /
                              capacity) *
                              100,
                            100
                          )
                        : 0;

                    return (
                      <motion.div
                        key={
                          event._id
                        }
                        whileHover={{
                          y: -2,
                        }}
                        style={{
                          background:
                            '#111',
                          borderRadius:
                            16,
                          padding: 24,
                          border:
                            '1px solid #1a1a1a',
                        }}
                      >
                        <div
                          style={{
                            display:
                              'flex',
                            justifyContent:
                              'space-between',
                            alignItems:
                              'flex-start',
                            marginBottom:
                              12,
                          }}
                        >
                          <div
                            style={{
                              flex: 1,
                            }}
                          >
                            <div
                              style={{
                                display:
                                  'flex',
                                alignItems:
                                  'center',
                                gap: 8,
                                flexWrap:
                                  'wrap',
                                marginBottom:
                                  8,
                              }}
                            >
                              <h3
                                style={{
                                  fontSize:
                                    18,
                                  fontWeight:
                                    600,
                                  color:
                                    '#fff',
                                }}
                              >
                                {
                                  event.title
                                }
                              </h3>

                              <span
                                style={{
                                  padding:
                                    '3px 10px',
                                  background:
                                    `${statusColor(
                                      event.status
                                    )}22`,
                                  color:
                                    statusColor(
                                      event.status
                                    ),
                                  borderRadius:
                                    20,
                                  fontSize:
                                    11,
                                }}
                              >
                                {
                                  event.status
                                }
                              </span>

                              <span
                                style={{
                                  padding:
                                    '3px 10px',
                                  background:
                                    '#1a1a3a',
                                  color:
                                    '#3b82f6',
                                  borderRadius:
                                    20,
                                  fontSize:
                                    11,
                                }}
                              >
                                {
                                  event.category
                                }
                              </span>

                              {getCreditLabel(
                                event
                              ) !==
                                'No Academic Credit' && (
                                <span
                                  style={{
                                    padding:
                                      '3px 10px',
                                    background:
                                      '#1a1533',
                                    color:
                                      '#a78bfa',
                                    borderRadius:
                                      20,
                                    fontSize:
                                      11,
                                  }}
                                >
                                  🎓{' '}
                                  {getCreditLabel(
                                    event
                                  )}
                                </span>
                              )}

                              {event.certificateGroup &&
                                event.certificateGroup !==
                                  'None' && (
                                  <span
                                    style={{
                                      padding:
                                        '3px 10px',
                                      background:
                                        '#2a1f0d',
                                      color:
                                        '#f59e0b',
                                      borderRadius:
                                        20,
                                      fontSize:
                                        11,
                                    }}
                                  >
                                    🏅{' '}
                                    {
                                      event.certificateGroup
                                    }
                                  </span>
                                )}
                            </div>

                            <p
                              style={{
                                fontSize:
                                  13,
                                color:
                                  '#888',
                                marginBottom:
                                  10,
                              }}
                            >
                              {event.description?.slice(
                                0,
                                150
                              )}
                              {event
                                .description
                                ?.length >
                                150
                                ? '...'
                                : ''}
                            </p>

                            <div
                              style={{
                                display:
                                  'flex',
                                gap: 20,
                                flexWrap:
                                  'wrap',
                                fontSize:
                                  12,
                                color:
                                  '#666',
                              }}
                            >
                              <span>
                                📅{' '}
                                {event.startDateTime
                                  ? new Date(
                                      event.startDateTime
                                    ).toLocaleDateString(
                                      'en-IN'
                                    )
                                  : 'N/A'}
                              </span>

                              <span>
                                📍{' '}
                                {
                                  event.venueName
                                }
                              </span>

                              <span>
                                👥{' '}
                                {registered}
                                /
                                {capacity}
                              </span>

                              <span>
                                🟢{' '}
                                {seatsLeft}{' '}
                                seats left
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Capacity progress */}

                        <div
                          style={{
                            background:
                              '#1a1a1a',
                            borderRadius:
                              4,
                            height: 6,
                            marginBottom:
                              16,
                          }}
                        >
                          <div
                            style={{
                              width: `${percentage}%`,
                              background:
                                'linear-gradient(135deg,#3b82f6,#8b5cf6)',
                              borderRadius:
                                4,
                              height:
                                '100%',
                            }}
                          />
                        </div>

                        {/* Actions */}

                        <div
                          style={{
                            display:
                              'flex',
                            gap: 8,
                            flexWrap:
                              'wrap',
                          }}
                        >
                          <motion.button
                            whileHover={{
                              scale: 1.02,
                            }}
                            onClick={() => {
                              setSelectedEvent(
                                event
                              );

                              fetchRegistrations(
                                event._id
                              );

                              setTab(
                                'registrations'
                              );
                            }}
                            style={{
                              padding:
                                '8px 16px',
                              background:
                                '#1a1a3a',
                              border:
                                'none',
                              color:
                                '#3b82f6',
                              borderRadius:
                                8,
                              cursor:
                                'pointer',
                              fontSize:
                                13,
                            }}
                          >
                            👥 View
                            Registrations
                          </motion.button>

                          <motion.button
                            whileHover={{
                              scale: 1.02,
                            }}
                            onClick={() =>
                              openEdit(
                                event
                              )
                            }
                            style={{
                              padding:
                                '8px 16px',
                              background:
                                '#1a3a1a',
                              border:
                                'none',
                              color:
                                '#22c55e',
                              borderRadius:
                                8,
                              cursor:
                                'pointer',
                              fontSize:
                                13,
                            }}
                          >
                            ✏️ Edit
                          </motion.button>

                          <motion.button
                            whileHover={{
                              scale: 1.02,
                            }}
                            onClick={() =>
                              deleteEvent(
                                event._id
                              )
                            }
                            style={{
                              padding:
                                '8px 16px',
                              background:
                                '#3a1a1a',
                              border:
                                'none',
                              color:
                                '#ef4444',
                              borderRadius:
                                8,
                              cursor:
                                'pointer',
                              fontSize:
                                13,
                            }}
                          >
                            🗑️ Delete
                          </motion.button>
                        </div>
                      </motion.div>
                    );
                  }
                )}
              </div>
            )}
          </div>
        )}

        {/* =================================================
            REGISTRATIONS
        ================================================= */}

        {tab === 'registrations' &&
          selectedEvent && (
            <div>
              <div
                style={{
                  display:
                    'flex',
                  alignItems:
                    'center',
                  gap: 12,
                  marginBottom:
                    24,
                }}
              >
                <motion.button
                  whileHover={{
                    scale: 1.05,
                  }}
                  onClick={() =>
                    setTab('events')
                  }
                  style={{
                    padding:
                      '8px 16px',
                    background:
                      '#111',
                    border:
                      '1px solid #222',
                    color:
                      '#888',
                    borderRadius:
                      8,
                    cursor:
                      'pointer',
                    fontSize:
                      13,
                  }}
                >
                  ← Back
                </motion.button>

                <h1
                  style={{
                    fontSize: 24,
                    fontWeight:
                      700,
                  }}
                >
                  Registrations:{' '}
                  {
                    selectedEvent.title
                  }
                </h1>
              </div>

              {/* Registration statistics */}

              <div
                style={{
                  display:
                    'grid',
                  gridTemplateColumns:
                    'repeat(3,1fr)',
                  gap: 16,
                  marginBottom:
                    24,
                }}
              >
                {[
                  {
                    label:
                      'Total Registered',
                    value:
                      registrations.length,
                    color:
                      '#3b82f6',
                  },
                  {
                    label:
                      'Seats Left',
                    value:
                      selectedEvent.vacancies != null
                        ? Math.max(0, Number(selectedEvent.vacancies))
                        : Math.max(
                            0,
                            Number(selectedEvent.capacityLimit || 0) -
                              registrations.length
                          ),
                    color:
                      '#f59e0b',
                  },
                  {
                    label:
                      'Capacity',
                    value:
                      selectedEvent.capacityLimit ||
                      0,
                    color:
                      '#22c55e',
                  },
                ].map(
                  (stat, index) => (
                    <div
                      key={index}
                      style={{
                        background:
                          '#111',
                        borderRadius:
                          12,
                        padding:
                          16,
                        border:
                          `1px solid ${stat.color}22`,
                        textAlign:
                          'center',
                      }}
                    >
                      <div
                        style={{
                          fontSize:
                            28,
                          fontWeight:
                            700,
                          color:
                            stat.color,
                        }}
                      >
                        {stat.value}
                      </div>

                      <div
                        style={{
                          fontSize:
                            12,
                          color:
                            '#888',
                          marginTop:
                            4,
                        }}
                      >
                        {
                          stat.label
                        }
                      </div>
                    </div>
                  )
                )}
              </div>

              {registrations.length ===
              0 ? (
                <div
                  style={{
                    textAlign:
                      'center',
                    padding: 60,
                    color:
                      '#888',
                  }}
                >
                  No registrations yet
                </div>
              ) : (
                <div
                  style={{
                    background:
                      '#111',
                    borderRadius:
                      16,
                    overflow:
                      'auto',
                    border:
                      '1px solid #1a1a1a',
                  }}
                >
                  <table
                    style={{
                      width:
                        '100%',
                      borderCollapse:
                        'collapse',
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          background:
                            '#1a1a1a',
                        }}
                      >
                        {[
                          'Name',
                          'Email',
                          'Department',
                          'University ID',
                          'Status',
                          'Registered At',
                        ].map(
                          (heading) => (
                            <th
                              key={
                                heading
                              }
                              style={{
                                padding:
                                  '12px 16px',
                                textAlign:
                                  'left',
                                fontSize:
                                  12,
                                color:
                                  '#888',
                              }}
                            >
                              {
                                heading
                              }
                            </th>
                          )
                        )}
                      </tr>
                    </thead>

                    <tbody>
                      {registrations.map(
                        (
                          registration,
                          index
                        ) => {
                          const student =
                            registration.student ||
                            registration.userId ||
                            {};

                          return (
                            <tr
                              key={
                                registration._id
                              }
                              style={{
                                borderTop:
                                  '1px solid #1a1a1a',
                                background:
                                  index %
                                    2 ===
                                  0
                                    ? '#111'
                                    : '#0d0d0d',
                              }}
                            >
                              <td
                                style={{
                                  padding:
                                    '12px 16px',
                                  fontSize:
                                    13,
                                  color:
                                    '#fff',
                                }}
                              >
                                {
                                  student.name
                                }
                              </td>

                              <td
                                style={{
                                  padding:
                                    '12px 16px',
                                  fontSize:
                                    13,
                                  color:
                                    '#888',
                                }}
                              >
                                {
                                  student.email
                                }
                              </td>

                              <td
                                style={{
                                  padding:
                                    '12px 16px',
                                  fontSize:
                                    13,
                                  color:
                                    '#888',
                                }}
                              >
                                {
                                  student.department ||
                                  '-'
                                }
                              </td>

                              <td
                                style={{
                                  padding:
                                    '12px 16px',
                                  fontSize:
                                    13,
                                  color:
                                    '#888',
                                }}
                              >
                                {
                                  student.universityId ||
                                  '-'
                                }
                              </td>

                              <td
                                style={{
                                  padding:
                                    '12px 16px',
                                }}
                              >
                                <span
                                  style={{
                                    padding:
                                      '3px 10px',
                                    background:
                                      '#1a1a3a',
                                    color:
                                      '#3b82f6',
                                    borderRadius:
                                      20,
                                    fontSize:
                                      11,
                                  }}
                                >
                                  Registered
                                </span>
                              </td>

                              <td
                                style={{
                                  padding:
                                    '12px 16px',
                                  fontSize:
                                    12,
                                  color:
                                    '#666',
                                }}
                              >
                                {registration.createdAt
                                  ? new Date(
                                      registration.createdAt
                                    ).toLocaleDateString(
                                      'en-IN'
                                    )
                                  : '-'}
                              </td>
                            </tr>
                          );
                        }
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

        {/* =================================================
            CREATE / EDIT EVENT
        ================================================= */}

        {tab === 'create' && (
          <div>
            <h1
              style={{
                fontSize: 28,
                fontWeight: 700,
                marginBottom: 8,
              }}
            >
              {editEvent
                ? 'Edit Event'
                : 'Create New Event'}
            </h1>

            <p
              style={{
                color: '#888',
                marginBottom: 24,
              }}
            >
              Configure all details before
              submitting your event for approval.
            </p>

            <div
              style={{
                background:
                  '#111',
                borderRadius:
                  20,
                padding: 32,
                border:
                  '1px solid #1a1a1a',
                maxWidth: 850,
              }}
            >
              <form
                onSubmit={
                  handleSubmit
                }
              >

                {/* =========================================
                    BASIC INFORMATION
                ========================================= */}

                <h2
                  style={{
                    fontSize: 18,
                    marginBottom:
                      16,
                  }}
                >
                  Basic Information
                </h2>

                <div
                  style={{
                    display:
                      'grid',
                    gridTemplateColumns:
                      '1fr 1fr',
                    gap: 16,
                  }}
                >
                  {/* Title */}

                  <div
                    style={{
                      gridColumn:
                        '1 / -1',
                    }}
                  >
                    <label
                      style={
                        labelStyle
                      }
                    >
                      Event Title *
                    </label>

                    <input
                      type="text"
                      placeholder="e.g. AI Innovation Hackathon 2026"
                      value={
                        form.title
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          title:
                            e.target
                              .value,
                        })
                      }
                      required
                      style={
                        inputStyle
                      }
                    />
                  </div>

                  {/* Category */}

                  <div>
                    <label
                      style={
                        labelStyle
                      }
                    >
                      Event Type / Category *
                    </label>

                    <select
                      value={
                        form.category
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          category:
                            e.target
                              .value,
                        })
                      }
                      style={
                        inputStyle
                      }
                    >
                      {categories.map(
                        (category) => (
                          <option
                            key={
                              category
                            }
                            value={
                              category
                            }
                          >
                            {
                              category
                            }
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  {/* Organizer */}

                  <div>
                    <label
                      style={
                        labelStyle
                      }
                    >
                      Organizer / Club *
                    </label>

                    <input
                      type="text"
                      placeholder="e.g. CSI Student Chapter"
                      value={
                        form.organizerClub
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          organizerClub:
                            e.target
                              .value,
                        })
                      }
                      required
                      style={
                        inputStyle
                      }
                    />
                  </div>

                  {/* Description */}

                  <div
                    style={{
                      gridColumn:
                        '1 / -1',
                    }}
                  >
                    <label
                      style={
                        labelStyle
                      }
                    >
                      Description *
                    </label>

                    <textarea
                      value={
                        form.description
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          description:
                            e.target
                              .value,
                        })
                      }
                      required
                      placeholder="Describe your event in detail..."
                      style={{
                        ...inputStyle,
                        minHeight:
                          110,
                        resize:
                          'vertical',
                      }}
                    />
                  </div>
                </div>

                {/* =========================================
                    DATE / VENUE
                ========================================= */}

                <h2
                  style={{
                    fontSize: 18,
                    marginTop: 30,
                    marginBottom:
                      16,
                  }}
                >
                  Schedule & Venue
                </h2>

                <div
                  style={{
                    display:
                      'grid',
                    gridTemplateColumns:
                      '1fr 1fr',
                    gap: 16,
                  }}
                >
                                  {/* Academic Semester */}

                  <div>
                    <label style={labelStyle}>
                      Academic Semester *
                    </label>

                    <select
                      value={form.semester}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          semester: e.target.value,
                        })
                      }
                      required
                      style={inputStyle}
                    >
                      <option value="">
                        Select Semester
                      </option>

                      {[
                        '1st Semester',
                        '2nd Semester',
                        '3rd Semester',
                        '4th Semester',
                        '5th Semester',
                        '6th Semester',
                        '7th Semester',
                        '8th Semester',
                      ].map((semester) => (
                        <option
                          key={semester}
                          value={semester}
                        >
                          {semester}
                        </option>
                      ))}
                    </select>
                  </div>
                  {[
                    {
                      label:
                        'Start Date & Time *',
                      key:
                        'startDateTime',
                      type:
                        'datetime-local',
                    },
                    {
                      label:
                        'End Date & Time *',
                      key:
                        'endDateTime',
                      type:
                        'datetime-local',
                    },
                    {
                      label:
                        'Registration Deadline *',
                      key:
                        'registrationDeadline',
                      type:
                        'datetime-local',
                    },
                    {
                      label:
                        'Venue Name *',
                      key:
                        'venueName',
                      type:
                        'text',
                      placeholder:
                        'Main Auditorium',
                    },
                    {
                      label:
                        'Building Name *',
                      key:
                        'buildingName',
                      type:
                        'text',
                      placeholder:
                        'Tech Block A',
                    },
                    {
                      label:
                        'Capacity Limit *',
                      key:
                        'capacityLimit',
                      type:
                        'number',
                      placeholder:
                        '200',
                    },
                  ].map(
                    (field) => (
                      <div
                        key={
                          field.key
                        }
                      >
                        <label
                          style={
                            labelStyle
                          }
                        >
                          {
                            field.label
                          }
                        </label>

                        <input
                          type={
                            field.type
                          }
                          placeholder={
                            field.placeholder
                          }
                          value={
                            form[
                              field.key
                            ]
                          }
                          onChange={(
                            e
                          ) =>
                            setForm({
                              ...form,
                              [field.key]:
                                e
                                  .target
                                  .value,
                            })
                          }
                          required
                          style={
                            inputStyle
                          }
                        />
                      </div>
                    )
                  )}
                </div>

                {/* =========================================
                    CREDIT / CERTIFICATE CLASSIFICATION
                ========================================= */}

                <h2
                  style={{
                    fontSize: 18,
                    marginTop: 30,
                    marginBottom:
                      8,
                  }}
                >
                  Academic & Certificate Classification
                </h2>

                <p
                  style={{
                    color:
                      '#666',
                    fontSize:
                      12,
                    marginBottom:
                      16,
                  }}
                >
                  Academic credits and
                  certificate groups are
                  separate classifications.
                </p>

                <div
                  style={{
                    display:
                      'grid',
                    gridTemplateColumns:
                      '1fr 1fr',
                    gap: 16,
                  }}
                >
                  {/* Credit type */}

                  <div>
                    <label
                      style={
                        labelStyle
                      }
                    >
                      Academic Credit Type
                    </label>

                    <select
                      value={
                        form.creditType
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          creditType:
                            e.target
                              .value,
                        })
                      }
                      style={
                        inputStyle
                      }
                    >
                      <option value="None">
                        No Academic Credit
                      </option>

                      <option value="UE">
                        UE Credit
                      </option>

                      <option value="EE">
                        EE Credit
                      </option>
                    </select>
                  </div>

                  {/* Certificate */}

                  <div>
                    <label
                      style={
                        labelStyle
                      }
                    >
                      Certificate Group
                    </label>

                    <select
                      value={
                        form.certificateGroup
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          certificateGroup:
                            e.target
                              .value,
                        })
                      }
                      style={
                        inputStyle
                      }
                    >
                      <option value="None">
                        No Certificate
                      </option>

                      <option value="Group 1">
                        Group 1
                      </option>

                      <option value="Group 2">
                        Group 2
                      </option>

                      <option value="Group 3">
                        Group 3
                      </option>
                    </select>
                  </div>

                  {/* Credit value */}

                  {form.creditType ===
                    'UE' && (
                    <div>
                      <label
                        style={
                          labelStyle
                        }
                      >
                        UE Credits
                      </label>

                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={
                          form.ueCredits
                        }
                        onChange={(
                          e
                        ) =>
                          setForm({
                            ...form,
                            ueCredits:
                              e
                                .target
                                .value,
                          })
                        }
                        style={
                          inputStyle
                        }
                      />
                    </div>
                  )}

                  {form.creditType ===
                    'EE' && (
                    <div>
                      <label
                        style={
                          labelStyle
                        }
                      >
                        EE Credits
                      </label>

                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={
                          form.eeCredits
                        }
                        onChange={(
                          e
                        ) =>
                          setForm({
                            ...form,
                            eeCredits:
                              e
                                .target
                                .value,
                          })
                        }
                        style={
                          inputStyle
                        }
                      />
                    </div>
                  )}
                </div>

                {/* =========================================
                    FEE / PAYMENT
                ========================================= */}

                <h2
                  style={{
                    fontSize: 18,
                    marginTop: 30,
                    marginBottom:
                      16,
                  }}
                >
                  Registration & Payment
                </h2>

                <div
                  style={{
                    display:
                      'grid',
                    gridTemplateColumns:
                      '1fr 1fr',
                    gap: 16,
                  }}
                >
                  <div>
                    <label
                      style={
                        labelStyle
                      }
                    >
                      Registration Fee (₹)
                    </label>

                    <input
                      type="number"
                      min="0"
                      value={
                        form.registrationFee
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          registrationFee:
                            e.target
                              .value,
                        })
                      }
                      placeholder="0"
                      style={
                        inputStyle
                      }
                    />
                  </div>

                  <div
                    style={{
                      display:
                        'flex',
                      alignItems:
                        'center',
                      gap: 10,
                      paddingTop:
                        25,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={
                        form.paymentRequired
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          paymentRequired:
                            e.target
                              .checked,
                        })
                      }
                    />

                    <label
                      style={{
                        color:
                          '#fff',
                        fontSize:
                          13,
                      }}
                    >
                      Payment required
                    </label>
                  </div>

                  {form.paymentRequired && (
                    <>
                      <div>
                        <label
                          style={
                            labelStyle
                          }
                        >
                          Club UPI ID
                        </label>

                        <input
                          type="text"
                          placeholder="clubname@upi"
                          value={
                            form.upiId
                          }
                          onChange={(
                            e
                          ) =>
                            setForm({
                              ...form,
                              upiId:
                                e
                                  .target
                                  .value,
                            })
                          }
                          style={
                            inputStyle
                          }
                        />
                      </div>

                      <div>
                        <label
                          style={
                            labelStyle
                          }
                        >
                          Payment Instructions
                        </label>

                        <input
                          type="text"
                          placeholder="Pay using the club UPI ID..."
                          value={
                            form.paymentInstructions
                          }
                          onChange={(
                            e
                          ) =>
                            setForm({
                              ...form,
                              paymentInstructions:
                                e
                                  .target
                                  .value,
                            })
                          }
                          style={
                            inputStyle
                          }
                        />
                      </div>
                    </>
                  )}
                </div>

                {/* =========================================
                    ELIGIBILITY / EVENT DETAILS
                ========================================= */}

                <h2
                  style={{
                    fontSize: 18,
                    marginTop: 30,
                    marginBottom:
                      16,
                  }}
                >
                  Eligibility & Details
                </h2>

                <div
                  style={{
                    display:
                      'grid',
                    gap: 16,
                  }}
                >
                  <div>
                    <label
                      style={
                        labelStyle
                      }
                    >
                      Eligibility
                    </label>

                    <textarea
                      value={
                        form.eligibility
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          eligibility:
                            e.target
                              .value,
                        })
                      }
                      placeholder="e.g. Open to all CSE students..."
                      style={{
                        ...inputStyle,
                        minHeight:
                          70,
                        resize:
                          'vertical',
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={
                        labelStyle
                      }
                    >
                      Prerequisites
                    </label>

                    <textarea
                      value={
                        form.prerequisites
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          prerequisites:
                            e.target
                              .value,
                        })
                      }
                      placeholder="Any prerequisites for attending..."
                      style={{
                        ...inputStyle,
                        minHeight:
                          70,
                        resize:
                          'vertical',
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={
                        labelStyle
                      }
                    >
                      Tags
                    </label>

                    <input
                      type="text"
                      value={
                        form.tags
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          tags:
                            e.target
                              .value,
                        })
                      }
                      placeholder="AI, ML, Hackathon, Technology"
                      style={
                        inputStyle
                      }
                    />
                  </div>
                </div>

                {/* =========================================
                    GUEST SPEAKER
                ========================================= */}

                <h2
                  style={{
                    fontSize: 18,
                    marginTop: 30,
                    marginBottom:
                      16,
                  }}
                >
                  Guest Speaker
                </h2>

                <div
                  style={{
                    display:
                      'grid',
                    gridTemplateColumns:
                      '1fr 1fr',
                    gap: 16,
                  }}
                >
                  <div>
                    <label
                      style={
                        labelStyle
                      }
                    >
                      Speaker Name
                    </label>

                    <input
                      type="text"
                      placeholder="Dr. John Doe"
                      value={
                        form.guestSpeakerName
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          guestSpeakerName:
                            e.target
                              .value,
                        })
                      }
                      style={
                        inputStyle
                      }
                    />
                  </div>

                  <div>
                    <label
                      style={
                        labelStyle
                      }
                    >
                      Speaker Designation
                    </label>

                    <input
                      type="text"
                      placeholder="Professor, IIT"
                      value={
                        form.guestSpeakerDesignation
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          guestSpeakerDesignation:
                            e.target
                              .value,
                        })
                      }
                      style={
                        inputStyle
                      }
                    />
                  </div>
                </div>

                {/* =========================================
                    CONTACT
                ========================================= */}

                <h2
                  style={{
                    fontSize: 18,
                    marginTop: 30,
                    marginBottom:
                      16,
                  }}
                >
                  Contact Information
                </h2>

                <div
                  style={{
                    display:
                      'grid',
                    gridTemplateColumns:
                      '1fr 1fr',
                    gap: 16,
                  }}
                >
                  <div>
                    <label
                      style={
                        labelStyle
                      }
                    >
                      Contact Email
                    </label>

                    <input
                      type="email"
                      placeholder="club@university.ac.in"
                      value={
                        form.contactEmail
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          contactEmail:
                            e.target
                              .value,
                        })
                      }
                      style={
                        inputStyle
                      }
                    />
                  </div>

                  <div>
                    <label
                      style={
                        labelStyle
                      }
                    >
                      Contact Phone
                    </label>

                    <input
                      type="tel"
                      placeholder="+91 9999999999"
                      value={
                        form.contactPhone
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          contactPhone:
                            e.target
                              .value,
                        })
                      }
                      style={
                        inputStyle
                      }
                    />
                  </div>
                </div>

                {/* =========================================
                    RESOURCES
                ========================================= */}

                <h2
                  style={{
                    fontSize: 18,
                    marginTop: 30,
                    marginBottom:
                      16,
                  }}
                >
                  Event Resources
                </h2>

                <div
                  style={{
                    display:
                      'grid',
                    gridTemplateColumns:
                      '1fr 1fr',
                    gap: 16,
                  }}
                >
                  <div>
                    <label
                      style={
                        labelStyle
                      }
                    >
                      Brochure URL
                    </label>

                    <input
                      type="url"
                      placeholder="https://..."
                      value={
                        form.brochureUrl
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          brochureUrl:
                            e.target
                              .value,
                        })
                      }
                      style={
                        inputStyle
                      }
                    />
                  </div>

                  <div>
                    <label
                      style={
                        labelStyle
                      }
                    >
                      Rules / Guidelines URL
                    </label>

                    <input
                      type="url"
                      placeholder="https://..."
                      value={
                        form.rulesUrl
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          rulesUrl:
                            e.target
                              .value,
                        })
                      }
                      style={
                        inputStyle
                      }
                    />
                  </div>
                </div>

                {/* =========================================
                    SUBMIT
                ========================================= */}

                <div
                  style={{
                    display:
                      'flex',
                    gap: 12,
                    marginTop:
                      30,
                  }}
                >
                  <motion.button
                    whileHover={{
                      scale: 1.02,
                    }}
                    type="submit"
                    disabled={
                      loading
                    }
                    style={{
                      flex: 1,
                      padding:
                        '14px',
                      background:
                        'linear-gradient(135deg,#f59e0b,#ef4444)',
                      border: 'none',
                      color: '#fff',
                      borderRadius:
                        10,
                      cursor:
                        loading
                          ? 'not-allowed'
                          : 'pointer',
                      fontSize:
                        15,
                      fontWeight:
                        600,
                      opacity:
                        loading
                          ? 0.7
                          : 1,
                    }}
                  >
                    {loading
                      ? 'Saving...'
                      : editEvent
                      ? '💾 Update Event'
                      : '🚀 Submit for Approval'}
                  </motion.button>

                  <motion.button
                    whileHover={{
                      scale: 1.02,
                    }}
                    type="button"
                    onClick={() => {
                      setTab(
                        'events'
                      );
                      setEditEvent(
                        null
                      );
                      resetForm();
                    }}
                    style={{
                      padding:
                        '14px 20px',
                      background:
                        'transparent',
                      border:
                        '1px solid #333',
                      color:
                        '#888',
                      borderRadius:
                        10,
                      cursor:
                        'pointer',
                    }}
                  >
                    Cancel
                  </motion.button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   SHARED FORM STYLES
========================================================= */

const labelStyle = {
  display: 'block',
  color: '#888',
  fontSize: 13,
  marginBottom: 6,
};

const inputStyle = {
  width: '100%',
  padding: '11px 14px',
  background: '#1a1a1a',
  border: '1px solid #222',
  borderRadius: 8,
  color: '#fff',
  fontSize: 13,
  outline: 'none',
  boxSizing: 'border-box',
};