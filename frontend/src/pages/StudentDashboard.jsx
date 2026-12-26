import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../lib/api';
import logo from '../assets/unievent-logo.png';

/* -------------------------------------------------------
   Event images
------------------------------------------------------- */

const eventImages = {
  Technical:
    'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800',

  Hackathon:
    'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800',

  Workshop:
    'https://images.unsplash.com/photo-1552664730-d307ca884978?w=800',

  Seminar:
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800',

  Webinar:
    'https://images.unsplash.com/photo-1588190347196-6e7e6f4a1d47?w=800',

  Competition:
    'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800',

  Cultural:
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800',

  Sports:
    'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800',

  'Guest Lecture':
    'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=800',

  'Club Activity':
    'https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=800',

  Conference:
    'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800',

  Training:
    'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800',

  Other:
    'https://images.unsplash.com/photo-1505236858219-8359eb29e329?w=800',
};

/* -------------------------------------------------------
   Event categories
------------------------------------------------------- */

const categories = [
  'All',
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

/* -------------------------------------------------------
   Main component
------------------------------------------------------- */

export default function StudentDashboard() {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const [tab, setTab] = useState('events');

  const [events, setEvents] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]);

  const [selectedEvent, setSelectedEvent] = useState(null);

  const [filter, setFilter] = useState('All');
  const [classificationFilter, setClassificationFilter] = useState('All');
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(false);

  const [feedbackForm, setFeedbackForm] = useState({
    overallRating: 0,
    contentRating: 0,
    organizationRating: 0,
    suggestions: '',
    likedMost: '',
    improvements: '',
  });

  const [showFeedback, setShowFeedback] = useState(null);

  /* -------------------------------------------------------
     Student performance state
  ------------------------------------------------------- */

  const [performance, setPerformance] = useState({
    ueCredits: 0,
    eeCredits: 0,
    group1Certificates: 0,
    group2Certificates: 0,
    group3Certificates: 0,
    semesterMaxCredits: 25,
    ueLimit: 19,
    eeLimit: 6,
    earnedUECredits: 0,
    earnedEECredits: 0,
    earnedEventCredits: 0,
    remainingUECredits: 19,
    remainingEECredits: 6,
    remainingEventCredits: 25,
    availablePolicies: [],
    semester: 'Current Semester',
    limitReached: false,
  });

  const [achievements, setAchievements] = useState([]);

  const [showAchievementForm, setShowAchievementForm] =
    useState(false);

  const [showCompletionForm, setShowCompletionForm] = useState(null);
  const [completionProof, setCompletionProof] = useState('');
  const [submittingProof, setSubmittingProof] = useState(false);

const [achievementForm, setAchievementForm] = useState({
  eventName: '',
  organizer: '',
  date: '',
  semester: '',
  creditType: 'None',
  credits: 0,
  certificateGroup: 'None',
  proofUrl: '',
});

  /* -------------------------------------------------------
     Get entity ID
  ------------------------------------------------------- */

  const getEntityId = (value) => {
    if (!value) return '';

    if (typeof value === 'string') return value;

    if (typeof value === 'object') {
      if (value._id) {
        const id = value._id;

        if (typeof id === 'string') return id;

        if (typeof id === 'object' && id.$oid) {
          return id.$oid;
        }

        return String(id);
      }

      if (value.$oid) return value.$oid;
    }

    if (typeof value.toString === 'function') {
      return value.toString();
    }

    return '';
  };

  /* -------------------------------------------------------
     Normalize registration
  ------------------------------------------------------- */

  const normalizeRegistration = (registration) => {
    const event =
      registration?.event &&
      typeof registration.event === 'object'
        ? registration.event
        : registration?.eventId &&
          typeof registration.eventId === 'object'
        ? registration.eventId
        : null;

    const student =
      registration?.student &&
      typeof registration.student === 'object'
        ? registration.student
        : registration?.userId &&
          typeof registration.userId === 'object'
        ? registration.userId
        : null;

    return {
      ...registration,
      event,
      student,
      eventRef: getEntityId(
        event || registration?.eventId || registration?.event
      ),
      studentRef: getEntityId(
        student ||
          registration?.userId ||
          registration?.student
      ),
    };
  };

  /* -------------------------------------------------------
     Fetch data
  ------------------------------------------------------- */

  const fetchEvents = async () => {
    try {
      // Only administrator-approved events are visible to students.
      const res = await api.get('/events/approved');

      const approvedEvents = Array.isArray(res.data?.events)
        ? res.data.events.map((event) => ({
            ...event,
            // Map the current backend field names to the field names
            // already used throughout this dashboard UI.
            category: event.eventType || event.category,
            startDateTime: event.date || event.startDateTime,
            venueName: event.venue || event.venueName,
            capacityLimit:
              event.capacity ?? event.capacityLimit ?? 0,
            registrationCount:
              event.capacity != null && event.vacancies != null
                ? event.capacity - event.vacancies
                : event.registrationCount || 0,
            organizerClub:
              event.organization || event.organizerClub || '',

            // Derive the academic classification used by the
            // dashboard filters from the backend credit values.
            // The backend stores UE and EE as numeric fields,
            // while the UI filter expects 'UE' or 'EE'.
            creditType:
              Number(event.eeCredits) > 0
                ? 'EE'
                : Number(event.ueCredits) > 0
                ? 'UE'
                : 'None',
          }))
        : [];

      setEvents(approvedEvents);
    } catch (error) {
      console.error('Failed to fetch approved events:', error);
      setEvents([]);
    }
  };

  const fetchMyRegistrations = async () => {
    try {
      const res = await api.get('/registrations/my');

      const registrations = Array.isArray(
        res.data?.registrations
      )
        ? res.data.registrations.map(normalizeRegistration)
        : [];

      setMyRegistrations(registrations);
    } catch {
      setMyRegistrations([]);
    }
  };

  /* -------------------------------------------------------
     Performance and achievement data
  ------------------------------------------------------- */

  const fetchPerformance = async (selectedSem) => {
    try {
      const url = selectedSem
        ? `/students/performance?semester=${encodeURIComponent(selectedSem)}`
        : '/students/performance';
      const res = await api.get(url);
      const data = res.data || {};
      const credits = data.credits || {};
      const certificates = data.certificates || {};
      const policy = data.semesterCreditPolicy || {};

      setPerformance((prev) => ({
        ...prev,
        ueCredits: Number(credits.totalUECredits || 0),
        eeCredits: Number(credits.totalEECredits || 0),
        group1Certificates: Number(certificates['Group 1'] || 0),
        group2Certificates: Number(certificates['Group 2'] || 0),
        group3Certificates: Number(certificates['Group 3'] || 0),
        semester: policy.semester || prev.semester,
        semesterMaxCredits: Number(policy.maxCredits ?? prev.semesterMaxCredits),
        ueLimit: Number(policy.ueLimit ?? prev.ueLimit),
        eeLimit: Number(policy.eeLimit ?? prev.eeLimit),
        earnedUECredits: Number(policy.earnedUECredits ?? credits.totalUECredits ?? 0),
        earnedEECredits: Number(policy.earnedEECredits ?? credits.totalEECredits ?? 0),
        earnedEventCredits: Number(policy.earnedEventCredits ?? credits.totalCredits ?? 0),
        remainingUECredits: Number(policy.remainingUECredits ?? Math.max(0, Number(policy.ueLimit ?? prev.ueLimit) - Number(policy.earnedUECredits ?? 0))),
        remainingEECredits: Number(policy.remainingEECredits ?? Math.max(0, Number(policy.eeLimit ?? prev.eeLimit) - Number(policy.earnedEECredits ?? 0))),
        remainingEventCredits: Number(policy.remainingEventCredits ?? Math.max(0, Number(policy.maxCredits ?? prev.semesterMaxCredits) - Number(policy.earnedEventCredits ?? credits.totalCredits ?? 0))),
        availablePolicies: Array.isArray(policy.availablePolicies)
          ? policy.availablePolicies
          : prev.availablePolicies,
        limitReached: Boolean(policy.limitReached),
      }));
    } catch (error) {
      console.error('Failed to fetch student performance:', error);
    }
  };

  const fetchAchievements = async () => {
    try {
      const res = await api.get('/students/achievements');
      const records = Array.isArray(res.data?.achievements)
        ? res.data.achievements
        : [];

      // Normalize backend schema names for the existing dashboard UI.
      setAchievements(records.map((achievement) => ({
        ...achievement,
        date: achievement.eventDate || achievement.date,
        status: achievement.verificationStatus
          ? achievement.verificationStatus.charAt(0).toUpperCase() +
            achievement.verificationStatus.slice(1)
          : achievement.status || 'Pending',
      })));
    } catch (error) {
      console.error('Failed to fetch student achievements:', error);
    }
  };

  useEffect(() => {
    const loadInitial = () => {
      fetchEvents();
      fetchMyRegistrations();
      fetchPerformance();
      fetchAchievements();
    };
    loadInitial();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* -------------------------------------------------------
     Registration
  ------------------------------------------------------- */

  const registerForEvent = async (eventId) => {
    setLoading(true);

    try {
      await api.post(`/registrations/${eventId}`);

      toast.success('🎉 Successfully registered!');

      await fetchEvents();
      await fetchMyRegistrations();
      await fetchPerformance();

      setSelectedEvent(null);
    } catch (err) {
      if (
        err.response?.data?.message ===
        'You have already registered for this event'
      ) {
        fetchEvents();
        fetchMyRegistrations();
      }

      toast.error(
        err.response?.data?.message ||
          'Registration failed'
      );
    }

    setLoading(false);
  };

  /* -------------------------------------------------------
     Cancel registration
  ------------------------------------------------------- */

  const cancelRegistration = async (eventId) => {
    try {
      await api.delete(`/registrations/${eventId}`);

      toast.success('Registration cancelled');

      fetchMyRegistrations();
      fetchEvents();
      fetchPerformance();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          'Failed to cancel'
      );
    }
  };

  /* -------------------------------------------------------
     Feedback
  ------------------------------------------------------- */

  const submitFeedback = async (
    eventId,
    registrationId
  ) => {
    try {
      await api.post(
        `/registrations/${registrationId}/feedback`,
        {
          ...feedbackForm,
          eventId,
        }
      );

      toast.success(
        'Feedback submitted successfully!'
      );

      setShowFeedback(null);

      setFeedbackForm({
        overallRating: 0,
        contentRating: 0,
        organizationRating: 0,
        suggestions: '',
        likedMost: '',
        improvements: '',
      });
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          'Failed to submit feedback'
      );
    }
  };

  /* -------------------------------------------------------
     Previous achievement submission
  ------------------------------------------------------- */

 const submitAchievement = async (e) => {
  e.preventDefault();

  if (!achievementForm.semester) {
    toast.error('Please select a semester');
    return;
  }

  if (!achievementForm.proofUrl.trim()) {
    toast.error('Please provide certificate proof');
    return;
  }

  try {
    new URL(achievementForm.proofUrl);
  } catch {
    toast.error('Please enter a valid proof URL');
    return;
  }

  setSubmittingProof(true);

  try {
    await api.post('/achievements', {
      eventName: achievementForm.eventName,
      organizer: achievementForm.organizer,
      eventDate: achievementForm.date,
      semester: achievementForm.semester,
      creditType: achievementForm.creditType,
      credits: Number(achievementForm.credits || 0),
      certificateGroup: achievementForm.certificateGroup,
      proofUrl: achievementForm.proofUrl.trim(),
      source: 'previous_achievement',
    });

    toast.success('Achievement submitted for verification!');

    setShowAchievementForm(false);

    setAchievementForm({
      eventName: '',
      organizer: '',
      date: '',
      semester: '',
      creditType: 'None',
      credits: 0,
      certificateGroup: 'None',
      proofUrl: '',
    });

    await fetchAchievements();
    await fetchPerformance();
  } catch (err) {
    toast.error(
      err.response?.data?.message ||
        'Failed to submit achievement'
    );
  } finally {
    setSubmittingProof(false);
  }
};

const submitEventCompletion = async (e) => {
  e.preventDefault();

  if (!showCompletionForm?.eventRef) {
    toast.error('Event information is missing');
    return;
  }

  if (!completionProof.trim()) {
    toast.error('Please provide completion proof');
    return;
  }

  try {
    new URL(completionProof);
  } catch {
    toast.error('Please enter a valid proof URL');
    return;
  }

  setSubmittingProof(true);

  try {
    await api.post('/achievements/event-completion', {
      eventId: showCompletionForm.eventRef,
      proofUrl: completionProof.trim(),
    });

    toast.success(
      'Completion proof submitted for admin verification!'
    );

    setShowCompletionForm(null);
    setCompletionProof('');

    await fetchAchievements();
    await fetchMyRegistrations();
    await fetchPerformance();
  } catch (err) {
    toast.error(
      err.response?.data?.message ||
        'Failed to submit completion proof'
    );
  } finally {
    setSubmittingProof(false);
  }
};

  /* -------------------------------------------------------
     Logout
  ------------------------------------------------------- */

  const logout = () => {
    localStorage.clear();
    navigate('/');
  };

  /* -------------------------------------------------------
     Registration checker
  ------------------------------------------------------- */

  const isRegistered = (eventId) => {
    const targetId = getEntityId(eventId);

    return (
      targetId !== '' &&
      myRegistrations.some(
        (registration) =>
          registration.eventRef === targetId
      )
    );
  };

  /* -------------------------------------------------------
     Filtering
  ------------------------------------------------------- */

  const filtered = events.filter((event) => {
    const matchesCategory =
      filter === 'All' ||
      event.category === filter;

    const matchesSearch =
      search === '' ||
      event.title
        ?.toLowerCase()
        .includes(search.toLowerCase());

    const matchesClassification =
      classificationFilter === 'All' ||
      event.creditType === classificationFilter ||
      event.certificateGroup ===
        classificationFilter;

    return (
      matchesCategory &&
      matchesSearch &&
      matchesClassification
    );
  });

  /* -------------------------------------------------------
     Verified achievement credit totals

     Registration alone does not prove event attendance or
     completion, so do not count registered events as earned credits.
  ------------------------------------------------------- */

  const totalUECredits = Number(performance.ueCredits || 0);
  const totalEECredits = Number(performance.eeCredits || 0);

  const totalCredits =
    totalUECredits + totalEECredits;

  // Remaining credit allowances follow the admin-configured semester policy.
  const semesterMaxCredits = Number(performance.semesterMaxCredits || 25);
  const semesterCreditsUsed = Number(
    performance.earnedEventCredits ?? totalCredits
  );
  const remainingCredits = Math.max(
    0,
    Number(
      performance.remainingEventCredits ??
        semesterMaxCredits - semesterCreditsUsed
    )
  );

  /* -------------------------------------------------------
     Certificate totals
  ------------------------------------------------------- */

  const certificateCounts = {
    group1: Number(
      performance.group1Certificates || 0
    ),
    group2: Number(
      performance.group2Certificates || 0
    ),
    group3: Number(
      performance.group3Certificates || 0
    ),
  };

  /* -------------------------------------------------------
     Helpers
  ------------------------------------------------------- */

  const formatDate = (date) => {
    if (!date) return 'N/A';

    return new Date(date).toLocaleDateString(
      'en-IN',
      {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }
    );
  };

  const getCreditLabel = (event) => {
    const parts = [];

    if (event?.ueCredits) {
      parts.push(`UE ${event.ueCredits}`);
    }

    if (event?.eeCredits) {
      parts.push(`EE ${event.eeCredits}`);
    }

    return parts.length
      ? parts.join(' • ')
      : 'No Academic Credit';
  };

  const getCertificateLabel = (event) => {
    if (!event?.certificateGroup) {
      return null;
    }

    if (event.certificateGroup === 'Group 1') {
      return 'Certificate • Group 1';
    }

    if (event.certificateGroup === 'Group 2') {
      return 'Certificate • Group 2';
    }

    if (event.certificateGroup === 'Group 3') {
      return 'Certificate • Group 3';
    }

    return null;
  };

  /* -------------------------------------------------------
     UI
  ------------------------------------------------------- */

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0a0a0a',
        display: 'flex',
      }}
    >

      {/* =====================================================
          SIDEBAR
      ===================================================== */}

      <div
        style={{
          width: 250,
          background: '#0d0d0d',
          borderRight: '1px solid #1a1a1a',
          padding: '24px 0',
          position: 'fixed',
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 50,
        }}
      >
        <div
          style={{
            padding: '0 24px 24px',
            borderBottom: '1px solid #1a1a1a',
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
                    'linear-gradient(135deg,#3b82f6,#8b5cf6)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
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
                One Campus. Every Event.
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
                  'linear-gradient(135deg,#3b82f6,#8b5cf6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 16,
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
                  color: '#888',
                  textTransform: 'capitalize',
                }}
              >
                {user.role}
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
              id: 'events',
              icon: '🎭',
              label: 'Browse Events',
            },
            {
              id: 'myevents',
              icon: '🎫',
              label: 'My Events',
            },
            {
              id: 'performance',
              icon: '📊',
              label: 'My Performance',
            },
            {
              id: 'achievements',
              icon: '🏆',
              label: 'Achievements',
            },
            {
              id: 'profile',
              icon: '👤',
              label: 'Profile',
            },
          ].map((item) => (
            <motion.button
              key={item.id}
              whileHover={{ x: 4 }}
              onClick={() => setTab(item.id)}
              style={{
                width: '100%',
                padding: '12px 24px',
                background:
                  tab === item.id
                    ? 'linear-gradient(135deg,rgba(59,130,246,0.2),rgba(139,92,246,0.2))'
                    : 'transparent',
                border: 'none',
                borderLeft:
                  tab === item.id
                    ? '3px solid #3b82f6'
                    : '3px solid transparent',
                color:
                  tab === item.id
                    ? '#3b82f6'
                    : '#888',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              {item.icon} {item.label}
            </motion.button>
          ))}
        </nav>

        <div
          style={{
            padding: '16px 24px',
            borderTop: '1px solid #1a1a1a',
          }}
        >
          <motion.button
            whileHover={{ scale: 1.02 }}
            onClick={logout}
            style={{
              width: '100%',
              padding: '10px',
              background: 'transparent',
              border: '1px solid #333',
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

      {/* =====================================================
          MAIN CONTENT
      ===================================================== */}

      <div
        style={{
          marginLeft: 250,
          flex: 1,
          padding: 32,
          minWidth: 0,
        }}
      >

        {/* =================================================
            BROWSE EVENTS
        ================================================= */}

        {tab === 'events' && (
          <div>
            <h1
              style={{
                fontSize: 28,
                fontWeight: 700,
                marginBottom: 8,
              }}
            >
              Browse Events
            </h1>

            <p
              style={{
                color: '#888',
                marginBottom: 24,
              }}
            >
              Discover and register for upcoming
              university events
            </p>

            {/* Search */}

            <input
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              placeholder="🔍 Search events..."
              style={{
                width: '100%',
                padding: '12px 16px',
                marginBottom: 14,
                background: '#111',
                border: '1px solid #222',
                borderRadius: 8,
                color: '#fff',
                fontSize: 14,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />

            {/* Category filters */}

            <div
              style={{
                display: 'flex',
                gap: 8,
                marginBottom: 12,
                flexWrap: 'wrap',
              }}
            >
              {categories.map((category) => (
                <motion.button
                  key={category}
                  whileHover={{ scale: 1.05 }}
                  onClick={() =>
                    setFilter(category)
                  }
                  style={{
                    padding: '9px 13px',
                    background:
                      filter === category
                        ? 'linear-gradient(135deg,#3b82f6,#8b5cf6)'
                        : '#111',
                    border:
                      filter === category
                        ? 'none'
                        : '1px solid #222',
                    color: '#fff',
                    borderRadius: 8,
                    cursor: 'pointer',
                    fontSize: 12,
                  }}
                >
                  {category}
                </motion.button>
              ))}
            </div>

            {/* Classification filters */}

            <div
              style={{
                display: 'flex',
                gap: 8,
                marginBottom: 24,
                flexWrap: 'wrap',
                alignItems: 'center',
              }}
            >
              <span
                style={{
                  color: '#666',
                  fontSize: 12,
                  marginRight: 4,
                }}
              >
                Classification:
              </span>

              {[
                'All',
                'UE',
                'EE',
                'Group 1',
                'Group 2',
                'Group 3',
              ].map((classification) => (
                <motion.button
                  key={classification}
                  whileHover={{ scale: 1.04 }}
                  onClick={() =>
                    setClassificationFilter(
                      classification
                    )
                  }
                  style={{
                    padding: '7px 12px',
                    background:
                      classificationFilter ===
                      classification
                        ? '#8b5cf6'
                        : '#111',
                    border: '1px solid #252525',
                    color: '#fff',
                    borderRadius: 20,
                    cursor: 'pointer',
                    fontSize: 11,
                  }}
                >
                  {classification}
                </motion.button>
              ))}
            </div>

            {/* Events */}

            {filtered.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: 80,
                  color: '#888',
                }}
              >
                <div
                  style={{
                    fontSize: 48,
                    marginBottom: 16,
                  }}
                >
                  🎭
                </div>

                <p>No events found</p>
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(auto-fill,minmax(300px,1fr))',
                  gap: 20,
                }}
              >
                {filtered.map((event) => (
                  <motion.div
                    key={event._id}
                    whileHover={{
                      y: -4,
                      boxShadow:
                        '0 8px 32px rgba(59,130,246,0.15)',
                    }}
                    style={{
                      background: '#111',
                      borderRadius: 16,
                      overflow: 'hidden',
                      border: '1px solid #1a1a1a',
                      cursor: 'pointer',
                    }}
                    onClick={() =>
                      setSelectedEvent(event)
                    }
                  >
                    <div
                      style={{
                        height: 160,
                        overflow: 'hidden',
                        position: 'relative',
                      }}
                    >
                      <img
                        src={
                          eventImages[
                            event.category
                          ] ||
                          eventImages.Technical
                        }
                        alt={event.title}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                        }}
                      />

                      <div
                        style={{
                          position: 'absolute',
                          top: 10,
                          right: 10,
                          background: '#3b82f6',
                          padding: '4px 10px',
                          borderRadius: 20,
                          fontSize: 11,
                        }}
                      >
                        {event.category}
                      </div>

                      {isRegistered(event._id) && (
                        <div
                          style={{
                            position: 'absolute',
                            top: 10,
                            left: 10,
                            background: '#22c55e',
                            padding: '4px 10px',
                            borderRadius: 20,
                            fontSize: 11,
                          }}
                        >
                          ✓ Registered
                        </div>
                      )}
                    </div>

                    <div style={{ padding: 16 }}>
                      <h3
                        style={{
                          fontSize: 15,
                          fontWeight: 600,
                          marginBottom: 8,
                          color: '#fff',
                        }}
                      >
                        {event.title}
                      </h3>

                      <p
                        style={{
                          fontSize: 12,
                          color: '#888',
                          marginBottom: 4,
                        }}
                      >
                        📅{' '}
                        {formatDate(
                          event.startDateTime
                        )}
                      </p>

                      <p
                        style={{
                          fontSize: 12,
                          color: '#888',
                          marginBottom: 8,
                        }}
                      >
                        📍 {event.venueName}
                        {event.buildingName
                          ? `, ${event.buildingName}`
                          : ''}
                      </p>

                      <p
                        style={{
                          fontSize: 11,
                          color: '#a78bfa',
                          marginBottom: 10,
                        }}
                      >
                        🎓 {getCreditLabel(event)}
                      </p>

                      {getCertificateLabel(event) && (
                        <p
                          style={{
                            fontSize: 11,
                            color: '#f59e0b',
                            marginBottom: 10,
                          }}
                        >
                          🏅{' '}
                          {getCertificateLabel(event)}
                        </p>
                      )}

                      <div
                        style={{
                          display: 'flex',
                          justifyContent:
                            'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <span
                          style={{
                            fontSize: 12,
                            color:
                              event.registrationCount >=
                              event.capacityLimit
                                ? '#ef4444'
                                : '#22c55e',
                          }}
                        >
                          {event.registrationCount >=
                          event.capacityLimit
                            ? '🔴 Full'
                            : `🟢 ${
                                event.capacityLimit -
                                event.registrationCount
                              } seats left`}
                        </span>

                        <motion.button
                          whileHover={{
                            scale: 1.05,
                          }}
                          whileTap={{
                            scale: 0.95,
                          }}
                          onClick={(e) => {
                            e.stopPropagation();

                            if (
                              !isRegistered(
                                event._id
                              )
                            ) {
                              registerForEvent(
                                event._id
                              );
                            }
                          }}
                          disabled={
                            isRegistered(
                              event._id
                            ) ||
                            event.registrationCount >=
                              event.capacityLimit ||
                            loading
                          }
                          style={{
                            padding:
                              '6px 14px',
                            background:
                              isRegistered(
                                event._id
                              )
                                ? '#1a3a1a'
                                : 'linear-gradient(135deg,#3b82f6,#8b5cf6)',
                            border: 'none',
                            color:
                              isRegistered(
                                event._id
                              )
                                ? '#22c55e'
                                : '#fff',
                            borderRadius: 6,
                            cursor:
                              isRegistered(
                                event._id
                              )
                                ? 'default'
                                : 'pointer',
                            fontSize: 12,
                          }}
                        >
                          {isRegistered(event._id)
                            ? '✓ Registered'
                            : 'Register'}
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* =================================================
            MY EVENTS
        ================================================= */}

        {tab === 'myevents' && (
          <div>
            <h1
              style={{
                fontSize: 28,
                fontWeight: 700,
                marginBottom: 8,
              }}
            >
              My Events
            </h1>

            <p
              style={{
                color: '#888',
                marginBottom: 24,
              }}
            >
              Manage your registered events
            </p>

            {myRegistrations.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: 80,
                  color: '#888',
                }}
              >
                <div
                  style={{
                    fontSize: 48,
                    marginBottom: 16,
                  }}
                >
                  🎫
                </div>

                <p>
                  No registrations yet. Browse
                  events to register!
                </p>
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(auto-fill,minmax(320px,1fr))',
                  gap: 20,
                }}
              >
                {myRegistrations.map((reg) => (
                  <motion.div
                    key={reg._id}
                    whileHover={{ y: -4 }}
                    style={{
                      background: '#111',
                      borderRadius: 16,
                      padding: 24,
                      border:
                        '1px solid #1a1a1a',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent:
                          'space-between',
                        alignItems:
                          'flex-start',
                        marginBottom: 16,
                      }}
                    >
                      <div>
                        <h3
                          style={{
                            fontSize: 15,
                            fontWeight: 600,
                            color: '#fff',
                            marginBottom: 6,
                          }}
                        >
                          {reg.event?.title}
                        </h3>

                        <p
                          style={{
                            fontSize: 12,
                            color: '#888',
                          }}
                        >
                          📅{' '}
                          {formatDate(
                            reg.event
                              ?.startDateTime
                          )}
                        </p>

                        <p
                          style={{
                            fontSize: 12,
                            color: '#888',
                            marginTop: 4,
                          }}
                        >
                          📍{' '}
                          {reg.event?.venueName ||
                            'Online'}
                        </p>
                      </div>

                      <span
                        style={{
                          padding:
                            '4px 10px',
                          background:
                            '#1a1a3a',
                          color: '#3b82f6',
                          borderRadius: 20,
                          fontSize: 11,
                        }}
                      >
                        Registered
                      </span>
                    </div>

                    <div
                      style={{
                        background: '#161616',
                        borderRadius: 10,
                        padding: 14,
                        marginBottom: 16,
                      }}
                    >
                      <div
                        style={{
                          color: '#a78bfa',
                          fontSize: 12,
                          marginBottom: 6,
                        }}
                      >
                        🎓{' '}
                        {getCreditLabel(
                          reg.event
                        )}
                      </div>

                      {getCertificateLabel(
                        reg.event
                      ) && (
                        <div
                          style={{
                            color: '#f59e0b',
                            fontSize: 12,
                          }}
                        >
                          🏅{' '}
                          {getCertificateLabel(
                            reg.event
                          )}
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        gap: 8,
                      }}
                    >
                      {(() => {
  const eventEnd =
    reg.event?.endDateTime ||
    reg.event?.endDate ||
    reg.event?.date ||
    reg.event?.startDateTime;

  const hasEnded =
    eventEnd &&
    !Number.isNaN(new Date(eventEnd).getTime()) &&
    new Date(eventEnd).getTime() < Date.now();

  const existingSubmission = achievements.find(
    (achievement) =>
      getEntityId(achievement.eventId || achievement.event) ===
      reg.eventRef
  );

  if (existingSubmission) {
    return (
      <button
        type="button"
        disabled
        style={{
          flex: 1,
          padding: 8,
          background: '#1a1a1a',
          border: '1px solid #333',
          color: '#a78bfa',
          borderRadius: 8,
          fontSize: 12,
        }}
      >
        Proof: {existingSubmission.status || 'Pending'}
      </button>
    );
  }

  if (!hasEnded) return null;

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      onClick={() => {
        setShowCompletionForm(reg);
        setCompletionProof('');
      }}
      style={{
        flex: 1,
        padding: 8,
        background:
          'linear-gradient(135deg,#3b82f6,#8b5cf6)',
        border: 'none',
        color: '#fff',
        borderRadius: 8,
        cursor: 'pointer',
        fontSize: 12,
      }}
    >
      📄 Submit Proof
    </motion.button>
  );
})()}
                      {reg.event?.status ===
                        'Completed' && (
                        <motion.button
                          whileHover={{
                            scale: 1.02,
                          }}
                          onClick={() =>
                            setShowFeedback(reg)
                          }
                          style={{
                            flex: 1,
                            padding: 8,
                            background:
                              'linear-gradient(135deg,#f59e0b,#d97706)',
                            border: 'none',
                            color: '#fff',
                            borderRadius: 8,
                            cursor: 'pointer',
                            fontSize: 12,
                          }}
                        >
                          ⭐ Give Feedback
                        </motion.button>
                      )}

                      <motion.button
                        whileHover={{
                          scale: 1.02,
                        }}
                        onClick={() =>
                          cancelRegistration(
                            reg.eventRef
                          )
                        }
                        style={{
                          flex: 1,
                          padding: 8,
                          background:
                            'transparent',
                          border:
                            '1px solid #333',
                          color: '#888',
                          borderRadius: 8,
                          cursor: 'pointer',
                          fontSize: 12,
                        }}
                      >
                        Cancel
                      </motion.button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* =================================================
            PERFORMANCE
        ================================================= */}

        {tab === 'performance' && (
          <div>
            <h1
              style={{
                fontSize: 28,
                fontWeight: 700,
                marginBottom: 8,
              }}
            >
              Student Performance
            </h1>

            <p
              style={{
                color: '#888',
                marginBottom: 28,
              }}
            >
              Track your academic credits and
              certificate achievements
            </p>

            {/* Credit cards */}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fit,minmax(220px,1fr))',
                gap: 16,
                marginBottom: 24,
              }}
            >
              {/* UE */}

              <div
                style={{
                  background: '#111',
                  border:
                    '1px solid rgba(59,130,246,0.25)',
                  borderRadius: 16,
                  padding: 24,
                }}
              >
                <div
                  style={{
                    color: '#888',
                    fontSize: 13,
                    marginBottom: 10,
                  }}
                >
                  UE Credits
                </div>

                <div
                  style={{
                    fontSize: 34,
                    fontWeight: 800,
                    color: '#3b82f6',
                  }}
                >
                  {totalUECredits}
                </div>

                <div
                  style={{
                    color: '#666',
                    fontSize: 12,
                    marginTop: 4,
                  }}
                >
                  University Elective
                </div>
              </div>

              {/* EE */}

              <div
                style={{
                  background: '#111',
                  border:
                    '1px solid rgba(139,92,246,0.25)',
                  borderRadius: 16,
                  padding: 24,
                }}
              >
                <div
                  style={{
                    color: '#888',
                    fontSize: 13,
                    marginBottom: 10,
                  }}
                >
                  EE Credits
                </div>

                <div
                  style={{
                    fontSize: 34,
                    fontWeight: 800,
                    color: '#8b5cf6',
                  }}
                >
                  {totalEECredits}
                </div>

                <div
                  style={{
                    color: '#666',
                    fontSize: 12,
                    marginTop: 4,
                  }}
                >
                  Engineering Elective
                </div>
              </div>

              {/* Remaining */}

              <div
                style={{
                  background: '#111',
                  border:
                    '1px solid rgba(34,197,94,0.25)',
                  borderRadius: 16,
                  padding: 24,
                }}
              >
                <div
                  style={{
                    color: '#888',
                    fontSize: 13,
                    marginBottom: 10,
                  }}
                >
                  Remaining Credits
                </div>

                <div
                  style={{
                    fontSize: 34,
                    fontWeight: 800,
                    color: '#22c55e',
                  }}
                >
                  {remainingCredits}
                </div>

                <div
                  style={{
                    color: '#666',
                    fontSize: 12,
                    marginTop: 4,
                  }}
                >
                  Available for events • {performance.semesterMaxCredits} maximum
                </div>
              </div>
            </div>

            {/* Progress */}

            <div
              style={{
                background: '#111',
                border:
                  '1px solid #1a1a1a',
                borderRadius: 16,
                padding: 24,
                marginBottom: 24,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                  marginBottom: 10,
                }}
              >
                <span
                  style={{
                    color: '#fff',
                    fontWeight: 600,
                  }}
                >
                  Semester Credit Progress ({performance.semester})
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {performance.availablePolicies?.length > 1 && (
                    <select
                      value={performance.semester}
                      onChange={(e) => fetchPerformance(e.target.value)}
                      style={{
                        background: '#0d0d0d',
                        color: '#fff',
                        border: '1px solid #2d2d2d',
                        borderRadius: 8,
                        padding: '4px 10px',
                        fontSize: 12,
                      }}
                    >
                      {performance.availablePolicies.map((p) => (
                        <option key={p.semester} value={p.semester}>
                          {p.semester}
                        </option>
                      ))}
                    </select>
                  )}

                  <span
                    style={{
                      color: '#888',
                      fontSize: 13,
                    }}
                  >
                    {semesterCreditsUsed} / {semesterMaxCredits}
                  </span>
                </div>
              </div>

              <div
                style={{
                  height: 12,
                  background: '#222',
                  borderRadius: 20,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${Math.min(
                      100,
                      semesterMaxCredits > 0
                        ? (semesterCreditsUsed / semesterMaxCredits) * 100
                        : 0
                    )}%`,
                    height: '100%',
                    background:
                      'linear-gradient(90deg,#3b82f6,#8b5cf6)',
                    borderRadius: 20,
                    transition: 'width 0.5s ease',
                  }}
                />
              </div>

              <p style={{ color: '#888', fontSize: 12, marginTop: 10 }}>
                UE: {performance.earnedUECredits} / {performance.ueLimit} • EE: {performance.earnedEECredits} / {performance.eeLimit} • Remaining total allowance: {remainingCredits}
              </p>

              {semesterCreditsUsed > semesterMaxCredits && (
                <p
                  style={{
                    color: '#ef4444',
                    fontSize: 12,
                    marginTop: 10,
                  }}
                >
                  ⚠️ Your projected credits
                  exceed the configured semester
                  maximum.
                </p>
              )}
            </div>

            {/* Certificates */}

            <h2
              style={{
                fontSize: 20,
                marginBottom: 16,
              }}
            >
              Certificate Achievements
            </h2>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(3,1fr)',
                gap: 16,
              }}
            >
              {[
                {
                  group: 'Group 1',
                  value:
                    certificateCounts.group1,
                },
                {
                  group: 'Group 2',
                  value:
                    certificateCounts.group2,
                },
                {
                  group: 'Group 3',
                  value:
                    certificateCounts.group3,
                },
              ].map((certificate) => (
                <div
                  key={certificate.group}
                  style={{
                    background: '#111',
                    border:
                      '1px solid #1a1a1a',
                    borderRadius: 14,
                    padding: 22,
                    textAlign: 'center',
                  }}
                >
                  <div
                    style={{
                      fontSize: 30,
                      marginBottom: 8,
                    }}
                  >
                    🏅
                  </div>

                  <div
                    style={{
                      color: '#888',
                      fontSize: 12,
                    }}
                  >
                    {certificate.group}
                  </div>

                  <div
                    style={{
                      fontSize: 30,
                      fontWeight: 800,
                      color: '#f59e0b',
                    }}
                  >
                    {certificate.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =================================================
            ACHIEVEMENTS
        ================================================= */}

        {tab === 'achievements' && (
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent:
                  'space-between',
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <div>
                <h1
                  style={{
                    fontSize: 28,
                    fontWeight: 700,
                  }}
                >
                  Previous Achievements
                </h1>

                <p
                  style={{
                    color: '#888',
                    marginTop: 6,
                  }}
                >
                  Submit achievements from events
                  completed before using UniEvent Hub
                </p>
              </div>

              <motion.button
                whileHover={{ scale: 1.03 }}
                onClick={() =>
                  setShowAchievementForm(true)
                }
                style={{
                  padding: '11px 18px',
                  background:
                    'linear-gradient(135deg,#3b82f6,#8b5cf6)',
                  border: 'none',
                  borderRadius: 9,
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                + Add Achievement
              </motion.button>
            </div>

            <div style={{ marginTop: 28 }}>
              {achievements.length === 0 ? (
                <div
                  style={{
                    background: '#111',
                    border:
                      '1px solid #1a1a1a',
                    borderRadius: 16,
                    padding: 60,
                    textAlign: 'center',
                    color: '#888',
                  }}
                >
                  <div
                    style={{
                      fontSize: 48,
                      marginBottom: 14,
                    }}
                  >
                    🏆
                  </div>

                  <p>
                    No previous achievements
                    submitted yet.
                  </p>
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      'repeat(auto-fill,minmax(300px,1fr))',
                    gap: 16,
                  }}
                >
                  {achievements.map(
                    (achievement) => (
                      <div
                        key={achievement._id}
                        style={{
                          background: '#111',
                          border:
                            '1px solid #1a1a1a',
                          borderRadius: 14,
                          padding: 20,
                        }}
                      >
                        <h3
                          style={{
                            fontSize: 16,
                            color: '#fff',
                            marginBottom: 8,
                          }}
                        >
                          {achievement.eventName}
                        </h3>

                        <p
                          style={{
                            color: '#888',
                            fontSize: 12,
                          }}
                        >
                          Organizer:{' '}
                          {achievement.organizer}
                        </p>

                        <p
                          style={{
                            color: '#888',
                            fontSize: 12,
                            marginTop: 5,
                          }}
                        >
                          Date:{' '}
                          {formatDate(
                            achievement.date
                          )}
                        </p>

                        <div
                          style={{
                            marginTop: 14,
                            display: 'flex',
                            justifyContent:
                              'space-between',
                          }}
                        >
                          <span
                            style={{
                              color: '#a78bfa',
                              fontSize: 12,
                            }}
                          >
                            {achievement.creditType !==
                            'None'
                              ? `${achievement.creditType} • ${achievement.credits} credits`
                              : 'No credits'}
                          </span>

                          <span
                            style={{
                              color:
                                achievement.status ===
                                'Approved'
                                  ? '#22c55e'
                                  : achievement.status ===
                                    'Rejected'
                                  ? '#ef4444'
                                  : '#f59e0b',
                              fontSize: 11,
                            }}
                          >
                            {achievement.status ||
                              'Pending'}
                          </span>
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* =================================================
            PROFILE
        ================================================= */}

        {tab === 'profile' && (
          <div>
            <h1
              style={{
                fontSize: 28,
                fontWeight: 700,
                marginBottom: 24,
              }}
            >
              My Profile
            </h1>

            <div
              style={{
                background: '#111',
                borderRadius: 16,
                padding: 32,
                border:
                  '1px solid #1a1a1a',
                maxWidth: 600,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  marginBottom: 24,
                }}
              >
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    background:
                      'linear-gradient(135deg,#3b82f6,#8b5cf6)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent:
                      'center',
                    fontSize: 28,
                  }}
                >
                  {user.name?.[0]?.toUpperCase()}
                </div>

                <div>
                  <h2
                    style={{
                      fontSize: 20,
                      fontWeight: 600,
                    }}
                  >
                    {user.name}
                  </h2>

                  <p
                    style={{
                      color: '#888',
                      textTransform:
                        'capitalize',
                    }}
                  >
                    {user.role}
                  </p>
                </div>
              </div>

              {[
                ['Email', user.email],
                ['University ID', user.universityId || 'Not provided'],
                ['Department', user.department || 'Not provided'],
                ['Phone', user.phone || 'Not provided'],
                [
                  'UE Credits',
                  totalUECredits,
                ],
                [
                  'EE Credits',
                  totalEECredits,
                ],
                [
                  'Registrations',
                  `${myRegistrations.length} events`,
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  style={{
                    display: 'flex',
                    justifyContent:
                      'space-between',
                    gap: 20,
                    padding: '12px 0',
                    borderBottom:
                      '1px solid #1a1a1a',
                  }}
                >
                  <span
                    style={{
                      color: '#888',
                    }}
                  >
                    {label}
                  </span>

                  <span
                    style={{
                      color: '#fff',
                      textAlign: 'right',
                    }}
                  >
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      {showCompletionForm && (
  <div
    onClick={() => setShowCompletionForm(null)}
    style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2000,
      padding: 20,
    }}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        width: '100%',
        maxWidth: 500,
        background: '#111',
        border: '1px solid #222',
        borderRadius: 18,
        padding: 28,
        boxSizing: 'border-box',
      }}
    >
      <h2 style={{ color: '#fff', marginBottom: 8 }}>
        Submit Event Completion Proof
      </h2>

      <p
        style={{
          color: '#a78bfa',
          fontSize: 14,
          marginBottom: 16,
        }}
      >
        {showCompletionForm.event?.title}
      </p>

      <p
        style={{
          color: '#888',
          fontSize: 13,
          lineHeight: 1.6,
          marginBottom: 20,
        }}
      >
        Submit your participation certificate or completion
        proof. Credits will only be awarded after
        administrator approval.
      </p>

      <form onSubmit={submitEventCompletion}>
        <label
          style={{
            display: 'block',
            color: '#aaa',
            fontSize: 13,
            marginBottom: 8,
          }}
        >
          Certificate / Proof URL *
        </label>

        <input
          type="url"
          value={completionProof}
          onChange={(e) =>
            setCompletionProof(e.target.value)
          }
          placeholder="Paste your certificate link"
          required
          style={{
            width: '100%',
            padding: '12px 14px',
            background: '#1a1a1a',
            border: '1px solid #333',
            borderRadius: 8,
            color: '#fff',
            boxSizing: 'border-box',
            marginBottom: 10,
          }}
        />

        <p
          style={{
            color: '#666',
            fontSize: 11,
            marginBottom: 20,
          }}
        >
          Ensure the administrator can access the link.
        </p>

        <div
          style={{
            display: 'flex',
            gap: 10,
          }}
        >
          <button
            type="submit"
            disabled={submittingProof}
            style={{
              flex: 1,
              padding: 12,
              background:
                'linear-gradient(135deg,#3b82f6,#8b5cf6)',
              border: 'none',
              borderRadius: 8,
              color: '#fff',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            {submittingProof
              ? 'Submitting...'
              : 'Submit for Verification'}
          </button>

          <button
            type="button"
            onClick={() => {
              setShowCompletionForm(null);
              setCompletionProof('');
            }}
            style={{
              flex: 1,
              padding: 12,
              background: 'transparent',
              border: '1px solid #333',
              borderRadius: 8,
              color: '#aaa',
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  </div>
)}
      {/* =====================================================
          EVENT DETAIL MODAL
      ===================================================== */}

      <AnimatePresence>
        {selectedEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              inset: 0,
              background:
                'rgba(0,0,0,0.8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent:
                'center',
              zIndex: 1000,
              padding: 20,
            }}
            onClick={() =>
              setSelectedEvent(null)
            }
          >
            <motion.div
              initial={{
                scale: 0.9,
                y: 20,
              }}
              animate={{
                scale: 1,
                y: 0,
              }}
              exit={{
                scale: 0.9,
                y: 20,
              }}
              style={{
                background: '#111',
                borderRadius: 20,
                padding: 32,
                maxWidth: 600,
                width: '100%',
                border:
                  '1px solid #222',
                maxHeight: '85vh',
                overflowY: 'auto',
              }}
              onClick={(e) =>
                e.stopPropagation()
              }
            >
              <img
                src={
                  eventImages[
                    selectedEvent.category
                  ] ||
                  eventImages.Technical
                }
                alt={selectedEvent.title}
                style={{
                  width: '100%',
                  height: 200,
                  objectFit: 'cover',
                  borderRadius: 12,
                  marginBottom: 20,
                }}
              />

              <div
                style={{
                  display: 'flex',
                  justifyContent:
                    'space-between',
                  alignItems:
                    'flex-start',
                  gap: 12,
                  marginBottom: 16,
                }}
              >
                <h2
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                  }}
                >
                  {selectedEvent.title}
                </h2>

                <span
                  style={{
                    background:
                      '#3b82f6',
                    padding:
                      '4px 12px',
                    borderRadius: 20,
                    fontSize: 12,
                    whiteSpace:
                      'nowrap',
                  }}
                >
                  {
                    selectedEvent.category
                  }
                </span>
              </div>

              <p
                style={{
                  color: '#888',
                  marginBottom: 18,
                  lineHeight: 1.6,
                }}
              >
                {
                  selectedEvent.description
                }
              </p>

              {/* Credit / certificate badges */}

              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  flexWrap: 'wrap',
                  marginBottom: 18,
                }}
              >
                {selectedEvent.ueCredits > 0 && (
                  <span
                    style={{
                      padding:
                        '7px 12px',
                      background:
                        'rgba(59,130,246,0.12)',
                      border:
                        '1px solid rgba(59,130,246,0.3)',
                      color: '#60a5fa',
                      borderRadius: 20,
                      fontSize: 12,
                    }}
                  >
                    🎓 UE Credits:{' '}
                    {
                      selectedEvent.ueCredits
                    }
                  </span>
                )}

                {selectedEvent.eeCredits > 0 && (
                  <span
                    style={{
                      padding:
                        '7px 12px',
                      background:
                        'rgba(139,92,246,0.12)',
                      border:
                        '1px solid rgba(139,92,246,0.3)',
                      color: '#a78bfa',
                      borderRadius: 20,
                      fontSize: 12,
                    }}
                  >
                    🎓 EE Credits:{' '}
                    {
                      selectedEvent.eeCredits
                    }
                  </span>
                )}

                {selectedEvent
                  .certificateGroup && (
                  <span
                    style={{
                      padding:
                        '7px 12px',
                      background:
                        'rgba(245,158,11,0.12)',
                      border:
                        '1px solid rgba(245,158,11,0.3)',
                      color: '#fbbf24',
                      borderRadius: 20,
                      fontSize: 12,
                    }}
                  >
                    🏅{' '}
                    {
                      selectedEvent.certificateGroup
                    }
                  </span>
                )}
              </div>

              {[
                [
                  '📅 Start',
                  selectedEvent.startDateTime
                    ? new Date(
                        selectedEvent.startDateTime
                      ).toLocaleString(
                        'en-IN'
                      )
                    : 'N/A',
                ],

                [
                  '🏁 End',
                  selectedEvent.endDateTime
                    ? new Date(
                        selectedEvent.endDateTime
                      ).toLocaleString(
                        'en-IN'
                      )
                    : 'N/A',
                ],

                [
                  '📍 Venue',
                  `${selectedEvent.venueName || 'N/A'}${
                    selectedEvent.buildingName
                      ? `, ${selectedEvent.buildingName}`
                      : ''
                  }`,
                ],

                [
                  '👥 Capacity',
                  `${selectedEvent.registrationCount || 0}/${selectedEvent.capacityLimit || 0} registered`,
                ],

                [
                  '🟢 Vacancies',
                  Math.max(
                    0,
                    (selectedEvent.capacityLimit ||
                      0) -
                      (selectedEvent.registrationCount ||
                        0)
                  ),
                ],

                [
                  '⏰ Deadline',
                  selectedEvent.registrationDeadline
                    ? new Date(
                        selectedEvent.registrationDeadline
                      ).toLocaleString(
                        'en-IN'
                      )
                    : 'N/A',
                ],

                ...(selectedEvent.guestSpeaker
                  ?.name
                  ? [
                      [
                        '🎤 Speaker',
                        `${selectedEvent.guestSpeaker.name} - ${selectedEvent.guestSpeaker.designation || ''}`,
                      ],
                    ]
                  : []),

                ...(selectedEvent.prerequisites
                  ? [
                      [
                        '📋 Prerequisites',
                        selectedEvent.prerequisites,
                      ],
                    ]
                  : []),

                ...(selectedEvent.contactEmail
                  ? [
                      [
                        '📧 Contact',
                        selectedEvent.contactEmail,
                      ],
                    ]
                  : []),

                ...(selectedEvent.organizerName
                  ? [
                      [
                        '🏛️ Organizer',
                        selectedEvent.organizerName,
                      ],
                    ]
                  : []),
              ].map(
                ([label, value]) => (
                  <div
                    key={label}
                    style={{
                      display: 'flex',
                      gap: 12,
                      padding:
                        '9px 0',
                      borderBottom:
                        '1px solid #1a1a1a',
                      fontSize: 14,
                    }}
                  >
                    <span
                      style={{
                        color: '#888',
                        minWidth: 120,
                      }}
                    >
                      {label}
                    </span>

                    <span
                      style={{
                        color: '#fff',
                      }}
                    >
                      {value}
                    </span>
                  </div>
                )
              )}

              <div
                style={{
                  display: 'flex',
                  gap: 12,
                  marginTop: 24,
                }}
              >
                <motion.button
                  whileHover={{
                    scale: 1.02,
                  }}
                  whileTap={{
                    scale: 0.98,
                  }}
                  onClick={() =>
                    registerForEvent(
                      selectedEvent._id
                    )
                  }
                  disabled={
                    isRegistered(
                      selectedEvent._id
                    ) ||
                    selectedEvent.registrationCount >=
                      selectedEvent.capacityLimit ||
                    loading
                  }
                  style={{
                    flex: 1,
                    padding: 14,
                    background:
                      isRegistered(
                        selectedEvent._id
                      )
                        ? '#1a3a1a'
                        : 'linear-gradient(135deg,#3b82f6,#8b5cf6)',
                    border: 'none',
                    color:
                      isRegistered(
                        selectedEvent._id
                      )
                        ? '#22c55e'
                        : '#fff',
                    borderRadius: 10,
                    cursor:
                      'pointer',
                    fontSize: 15,
                    fontWeight: 600,
                  }}
                >
                  {isRegistered(
                    selectedEvent._id
                  )
                    ? '✓ Already Registered'
                    : loading
                    ? 'Registering...'
                    : 'Register Now'}
                </motion.button>

                <motion.button
                  whileHover={{
                    scale: 1.02,
                  }}
                  onClick={() =>
                    setSelectedEvent(null)
                  }
                  style={{
                    padding:
                      '14px 20px',
                    background:
                      'transparent',
                    border:
                      '1px solid #333',
                    color: '#888',
                    borderRadius: 10,
                    cursor:
                      'pointer',
                  }}
                >
                  Close
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================
          FEEDBACK MODAL
      ===================================================== */}

      <AnimatePresence>
        {showFeedback && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            style={{
              position: 'fixed',
              inset: 0,
              background:
                'rgba(0,0,0,0.8)',
              display: 'flex',
              alignItems:
                'center',
              justifyContent:
                'center',
              zIndex: 1000,
              padding: 20,
            }}
          >
            <motion.div
              initial={{
                scale: 0.9,
              }}
              animate={{
                scale: 1,
              }}
              style={{
                background: '#111',
                borderRadius: 20,
                padding: 32,
                maxWidth: 480,
                width: '100%',
                border:
                  '1px solid #222',
                maxHeight: '80vh',
                overflowY:
                  'auto',
              }}
            >
              <h2
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  marginBottom: 8,
                }}
              >
                Event Feedback
              </h2>

              <p
                style={{
                  color: '#888',
                  marginBottom: 24,
                  fontSize: 14,
                }}
              >
                {showFeedback.event?.title}
              </p>

              {[
                {
                  label:
                    'Overall Experience *',
                  key: 'overallRating',
                },
                {
                  label:
                    'Content Quality *',
                  key: 'contentRating',
                },
                {
                  label:
                    'Organization *',
                  key: 'organizationRating',
                },
              ].map((field) => (
                <div
                  key={field.key}
                  style={{
                    marginBottom: 16,
                  }}
                >
                  <label
                    style={{
                      display:
                        'block',
                      color: '#888',
                      fontSize: 13,
                      marginBottom: 8,
                    }}
                  >
                    {field.label}
                  </label>

                  <div
                    style={{
                      display: 'flex',
                      gap: 4,
                    }}
                  >
                    {[1, 2, 3, 4, 5].map(
                      (star) => (
                        <span
                          key={star}
                          onClick={() =>
                            setFeedbackForm(
                              {
                                ...feedbackForm,
                                [field.key]:
                                  star,
                              }
                            )
                          }
                          style={{
                            fontSize: 28,
                            cursor:
                              'pointer',
                            color:
                              star <=
                              feedbackForm[
                                field.key
                              ]
                                ? '#f59e0b'
                                : '#333',
                          }}
                        >
                          ★
                        </span>
                      )
                    )}
                  </div>
                </div>
              ))}

              {[
                {
                  label:
                    'What did you like most?',
                  key: 'likedMost',
                },
                {
                  label:
                    'Suggestions for improvement',
                  key: 'improvements',
                },
                {
                  label:
                    'Additional comments',
                  key: 'suggestions',
                },
              ].map((field) => (
                <div
                  key={field.key}
                  style={{
                    marginBottom: 14,
                  }}
                >
                  <label
                    style={{
                      display:
                        'block',
                      color: '#888',
                      fontSize: 13,
                      marginBottom: 6,
                    }}
                  >
                    {field.label}
                  </label>

                  <textarea
                    value={
                      feedbackForm[
                        field.key
                      ]
                    }
                    onChange={(e) =>
                      setFeedbackForm({
                        ...feedbackForm,
                        [field.key]:
                          e.target.value,
                      })
                    }
                    style={{
                      width: '100%',
                      padding:
                        '10px 14px',
                      background:
                        '#1a1a1a',
                      border:
                        '1px solid #222',
                      borderRadius: 8,
                      color: '#fff',
                      fontSize: 13,
                      outline:
                        'none',
                      resize:
                        'vertical',
                      minHeight: 70,
                      boxSizing:
                        'border-box',
                    }}
                  />
                </div>
              ))}

              <div
                style={{
                  display: 'flex',
                  gap: 12,
                }}
              >
                <motion.button
                  whileHover={{
                    scale: 1.02,
                  }}
                  onClick={() =>
                    submitFeedback(
                      showFeedback.eventRef,
                      showFeedback._id
                    )
                  }
                  disabled={
                    !feedbackForm.overallRating ||
                    !feedbackForm.contentRating ||
                    !feedbackForm.organizationRating
                  }
                  style={{
                    flex: 1,
                    padding: 12,
                    background:
                      'linear-gradient(135deg,#f59e0b,#d97706)',
                    border: 'none',
                    color: '#fff',
                    borderRadius: 8,
                    cursor:
                      'pointer',
                    fontSize: 14,
                    fontWeight: 600,
                  }}
                >
                  Submit Feedback
                </motion.button>

                <motion.button
                  whileHover={{
                    scale: 1.02,
                  }}
                  onClick={() =>
                    setShowFeedback(null)
                  }
                  style={{
                    padding:
                      '12px 20px',
                    background:
                      'transparent',
                    border:
                      '1px solid #333',
                    color: '#888',
                    borderRadius: 8,
                    cursor:
                      'pointer',
                  }}
                >
                  Cancel
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================
          ACHIEVEMENT MODAL
      ===================================================== */}

      <AnimatePresence>
        {showAchievementForm && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            style={{
              position: 'fixed',
              inset: 0,
              background:
                'rgba(0,0,0,0.8)',
              display: 'flex',
              alignItems:
                'center',
              justifyContent:
                'center',
              zIndex: 1000,
              padding: 20,
            }}
            onClick={() =>
              setShowAchievementForm(
                false
              )
            }
          >
            <motion.div
              initial={{
                scale: 0.9,
              }}
              animate={{
                scale: 1,
              }}
              onClick={(e) =>
                e.stopPropagation()
              }
              style={{
  background: '#111',
  borderRadius: 20,
  padding: 28,
  maxWidth: 500,
  width: '100%',
  border: '1px solid #222',

  // Modal scrolling fix
  maxHeight: '85vh',
  overflowY: 'auto',
  boxSizing: 'border-box',
  overscrollBehavior: 'contain',
}}
            >
              <h2
                style={{
                  fontSize: 21,
                  marginBottom: 8,
                }}
              >
                Add Previous Achievement
              </h2>

              <p
                style={{
                  color: '#888',
                  fontSize: 13,
                  marginBottom: 24,
                }}
              >
                Your submission will be verified
                before being added to your official
                performance record.
              </p>

              <form
                onSubmit={submitAchievement}
              >
                {[
                  {
                    label:
                      'Event Name *',
                    key: 'eventName',
                    type: 'text',
                  },
                  {
                    label:
                      'Organizer / Club *',
                    key: 'organizer',
                    type: 'text',
                  },
                  {
                    label:
                      'Event Date *',
                    key: 'date',
                    type: 'date',
                  },
                ].map((field) => (
                  <div
                    key={field.key}
                    style={{
                      marginBottom: 14,
                    }}
                  >
                    <label
                      style={{
                        display:
                          'block',
                        color: '#888',
                        fontSize: 13,
                        marginBottom: 6,
                      }}
                    >
                      {field.label}
                    </label>

                    <input
                      type={
                        field.type
                      }
                      value={
                        achievementForm[
                          field.key
                        ]
                      }
                      onChange={(e) =>
                        setAchievementForm(
                          {
                            ...achievementForm,
                            [field.key]:
                              e.target
                                .value,
                          }
                        )
                      }
                      required
                      style={{
                        width: '100%',
                        padding:
                          '11px 14px',
                        background:
                          '#1a1a1a',
                        border:
                          '1px solid #222',
                        borderRadius: 8,
                        color: '#fff',
                        boxSizing:
                          'border-box',
                        outline:
                          'none',
                      }}
                    />
                  </div>
                ))}
                <div style={{ marginBottom: 14 }}>
  <label
    style={{
      display: 'block',
      color: '#888',
      fontSize: 13,
      marginBottom: 6,
    }}
  >
    Academic Semester *
  </label>

  <select
    value={achievementForm.semester}
    onChange={(e) =>
      setAchievementForm({
        ...achievementForm,
        semester: e.target.value,
      })
    }
    required
    style={{
      width: '100%',
      padding: '11px 14px',
      background: '#1a1a1a',
      border: '1px solid #222',
      borderRadius: 8,
      color: '#fff',
    }}
  >
    <option value="">Select Semester</option>

    {Array.from({ length: 8 }, (_, index) => {
      const semester = index + 1;

      const suffix =
        semester === 1
          ? 'st'
          : semester === 2
          ? 'nd'
          : semester === 3
          ? 'rd'
          : 'th';

      const label = `${semester}${suffix} Semester`;

      return (
        <option key={label} value={label}>
          {label}
        </option>
      );
    })}
  </select>
</div>

<div style={{ marginBottom: 14 }}>
  <label
    style={{
      display: 'block',
      color: '#888',
      fontSize: 13,
      marginBottom: 6,
    }}
  >
    Certificate / Proof URL *
  </label>

  <input
    type="url"
    value={achievementForm.proofUrl}
    onChange={(e) =>
      setAchievementForm({
        ...achievementForm,
        proofUrl: e.target.value,
      })
    }
    placeholder="Paste Google Drive or certificate link"
    required
    style={{
      width: '100%',
      padding: '11px 14px',
      background: '#1a1a1a',
      border: '1px solid #222',
      borderRadius: 8,
      color: '#fff',
      boxSizing: 'border-box',
    }}
  />

  <p
    style={{
      color: '#666',
      fontSize: 11,
      marginTop: 6,
    }}
  >
    Make sure the administrator has permission to view the proof.
  </p>
</div>

                <div
                  style={{
                    marginBottom: 14,
                  }}
                >
                  <label
                    style={{
                      display:
                        'block',
                      color: '#888',
                      fontSize: 13,
                      marginBottom: 6,
                    }}
                  >
                    Credit Type
                  </label>

                  <select
                    value={
                      achievementForm.creditType
                    }
                    onChange={(e) =>
                      setAchievementForm(
                        {
                          ...achievementForm,
                          creditType:
                            e.target
                              .value,
                        }
                      )
                    }
                    style={{
                      width: '100%',
                      padding:
                        '11px 14px',
                      background:
                        '#1a1a1a',
                      border:
                        '1px solid #222',
                      borderRadius: 8,
                      color: '#fff',
                    }}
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

                {achievementForm.creditType !==
                  'None' && (
                  <div
                    style={{
                      marginBottom: 14,
                    }}
                  >
                    <label
                      style={{
                        display:
                          'block',
                        color: '#888',
                        fontSize: 13,
                        marginBottom: 6,
                      }}
                    >
                      Credits
                    </label>

                    <input
                      type="number"
                      min="0"
                      value={
                        achievementForm.credits
                      }
                      onChange={(e) =>
                        setAchievementForm(
                          {
                            ...achievementForm,
                            credits:
                              Number(
                                e.target
                                  .value
                              ),
                          }
                        )
                      }
                      style={{
                        width: '100%',
                        padding:
                          '11px 14px',
                        background:
                          '#1a1a1a',
                        border:
                          '1px solid #222',
                        borderRadius: 8,
                        color: '#fff',
                        boxSizing:
                          'border-box',
                      }}
                    />
                  </div>
                )}

                <div
                  style={{
                    marginBottom: 20,
                  }}
                >
                  <label
                    style={{
                      display:
                        'block',
                      color: '#888',
                      fontSize: 13,
                      marginBottom: 6,
                    }}
                  >
                    Certificate Group
                  </label>

                  <select
                    value={
                      achievementForm.certificateGroup
                    }
                    onChange={(e) =>
                      setAchievementForm(
                        {
                          ...achievementForm,
                          certificateGroup:
                            e.target
                              .value,
                        }
                      )
                    }
                    style={{
                      width: '100%',
                      padding:
                        '11px 14px',
                      background:
                        '#1a1a1a',
                      border:
                        '1px solid #222',
                      borderRadius: 8,
                      color: '#fff',
                    }}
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

                <div
                  style={{
                    display: 'flex',
                    gap: 10,
                  }}
                >
                  <motion.button
                    whileHover={{
                      scale: 1.02,
                    }}
                    type="submit"
                    style={{
                      flex: 1,
                      padding: 13,
                      background:
                        'linear-gradient(135deg,#3b82f6,#8b5cf6)',
                      border: 'none',
                      color: '#fff',
                      borderRadius: 9,
                      cursor:
                        'pointer',
                      fontWeight: 600,
                    }}
                  >
                    Submit for Verification
                  </motion.button>

                  <button
                    type="button"
                    onClick={() =>
                      setShowAchievementForm(
                        false
                      )
                    }
                    style={{
                      padding:
                        '13px 18px',
                      background:
                        'transparent',
                      border:
                        '1px solid #333',
                      color: '#888',
                      borderRadius: 9,
                      cursor:
                        'pointer',
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}