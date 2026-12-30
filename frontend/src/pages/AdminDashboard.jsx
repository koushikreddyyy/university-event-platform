import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import io from 'socket.io-client';
import axios from 'axios';

import api, { API_BASE_URL, SOCKET_BASE_URL } from '../lib/api';
import logo from '../assets/unievent-logo.png';

const EVENT_TYPES = [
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

const SEMESTER_OPTIONS = [
  '1st Semester',
  '2nd Semester',
  '3rd Semester',
  '4th Semester',
  '5th Semester',
  '6th Semester',
  '7th Semester',
  '8th Semester',
];

const emptyPolicy = {
  semester: '1st Semester',
  maxCredits: 0,
  ueLimit: 0,
  eeLimit: 0,
};

export default function AdminDashboard() {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const token = localStorage.getItem('token');

  const [tab, setTab] = useState('dashboard');

  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [events, setEvents] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [pendingOrganizers, setPendingOrganizers] = useState([]);
  const [pendingEvents, setPendingEvents] = useState([]);

  const [activeUsers, setActiveUsers] = useState(0);

  const [showUserForm, setShowUserForm] = useState(false);
  const [editUser, setEditUser] = useState(null);

  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    department: '',
    universityId: '',
    phone: '',
  });

  const [search, setSearch] = useState('');
  const [eventSearch, setEventSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('All');

  const [policy, setPolicy] = useState(emptyPolicy);
  const [policies, setPolicies] = useState([]);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [deletingPolicyId, setDeletingPolicyId] = useState(null);
  const [confirmDeletePolicyId, setConfirmDeletePolicyId] = useState(null);
  const [rejectingAchievement, setRejectingAchievement] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchStats = async () => {
    try {
      const res = await api.get('/admin/stats');
      setStats(res.data?.stats || {});
    } catch (err) {
      console.error('Failed to fetch dashboard statistics:', err);
      setStats({});
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await api.get('/admin/users');

      setUsers(
        Array.isArray(res.data?.users)
          ? res.data.users
          : Array.isArray(res.data)
            ? res.data
            : []
      );
    } catch {
      setUsers([]);
    }
  };

  const fetchPendingOrganizers = async () => {
    try {
      const res = await api.get('/admin/organizers/pending');

      setPendingOrganizers(
        Array.isArray(res.data?.organizers)
          ? res.data.organizers
          : []
      );
    } catch {
      setPendingOrganizers([]);
    }
  };

  const fetchPendingEvents = async () => {
    try {
      const res = await api.get('/admin/events/pending');

      setPendingEvents(
        Array.isArray(res.data?.events)
          ? res.data.events
          : []
      );
    } catch {
      setPendingEvents([]);
    }
  };
const fetchEvents = async () => {
  try {
    const res = await api.get('/admin/events');

    setEvents(
      Array.isArray(res.data?.events)
        ? res.data.events
        : []
    );
  } catch (err) {
    console.error('Failed to fetch events:', err);
    setEvents([]);
  }
};

  const fetchFeedback = async () => {
    try {
      const res = await api.get('/admin/feedback');

      setFeedback(
        Array.isArray(res.data?.feedback)
          ? res.data.feedback
          : Array.isArray(res.data)
            ? res.data
            : []
      );
    } catch {
      setFeedback([]);
    }
  };

  const fetchAchievements = async () => {
    try {
      const res = await api.get('/admin/achievements');

      setAchievements(
        Array.isArray(res.data?.achievements)
          ? res.data.achievements
          : Array.isArray(res.data)
            ? res.data
            : []
      );
    } catch {
      setAchievements([]);
    }
  };

const fetchPolicy = async (preferredSemester) => {
  try {
    const res = await api.get('/admin/credit-policy');

    const policyList = Array.isArray(res.data?.policies)
      ? res.data.policies
      : [];

    setPolicies(policyList);

    if (policyList.length > 0) {
      const targetSemester = preferredSemester || policy.semester;
      const existingPolicy =
        policyList.find((p) => p.semester === targetSemester) ||
        policyList[0];

      setPolicy({
        semester: existingPolicy.semester,
        maxCredits: Number(existingPolicy.maxCredits ?? 0),
        ueLimit: Number(existingPolicy.ueLimit ?? 0),
        eeLimit: Number(existingPolicy.eeLimit ?? 0),
      });
    } else {
      setPolicy(emptyPolicy);
    }
  } catch (err) {
    console.error('Failed to fetch credit policies:', err);
  }
};

  useEffect(() => {
    const loadAll = async () => {
      await Promise.all([
        fetchStats(),
        fetchUsers(),
        fetchEvents(),
        fetchFeedback(),
        fetchAchievements(),
        fetchPolicy(),
        fetchPendingOrganizers(),
        fetchPendingEvents(),
      ]);
    };

    loadAll();

    const socket = io(SOCKET_BASE_URL);

    socket.on('activeUsers', (count) => {
      setActiveUsers(count);
    });

    return () => socket.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUserSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editUser) {
        await api.put(`/admin/users/${editUser._id}`, userForm);
        toast.success('User updated!');
      } else {
        await api.post('/admin/users', userForm);
        toast.success('User created!');
      }

      await fetchUsers();

      setShowUserForm(false);
      setEditUser(null);

      setUserForm({
        name: '',
        email: '',
        password: '',
        role: 'student',
        department: '',
        universityId: '',
        phone: '',
      });
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Failed to save user'
      );
    }
  };

  const deleteUser = async (id) => {
    if (!window.confirm('Delete this user?')) return;

    try {
      await api.delete(`/admin/users/${id}`);

      toast.success('User deleted');
      fetchUsers();
    } catch {
      toast.error('Failed to delete user');
    }
  };

  const toggleUser = async (id) => {
    try {
      const res = await api.put(`/admin/users/${id}/toggle-status`);

      toast.success(
        res.data?.message || 'User status updated'
      );

      fetchUsers();
    } catch {
      toast.error('Failed to update user status');
    }
  };

  const verifyOrganizer = async (id, action) => {
    try {
      const res = await api.patch(
        '/admin/organizers/verify',
        {
          userId: id,
          action,
        }
      );

      toast.success(
        res.data?.message ||
          `Organizer ${action === 'approve' ? 'approved' : 'rejected'} successfully`
      );

      await fetchPendingOrganizers();
      await fetchUsers();
      await fetchStats();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          `Failed to ${action} organizer`
      );
    }
  };

  const approveOrganizer = (id) => {
    verifyOrganizer(id, 'approve');
  };

  const rejectOrganizer = (id) => {
    verifyOrganizer(id, 'reject');
  };

  const verifyEvent = async (id, action, rejectionReason = '') => {
    try {
      const res = await api.patch('/admin/events/verify', {
        eventId: id,
        action,
        rejectionReason,
      });

      toast.success(
        res.data?.message ||
          (action === 'approve'
            ? 'Event approved successfully'
            : 'Event rejected successfully')
      );

      await fetchPendingEvents();
      await fetchEvents();
      await fetchStats();
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          `Failed to ${action} event`
      );
    }
  };

  const approveEvent = (id) => {
    verifyEvent(id, 'approve');
  };

  const rejectEvent = (id) => {
    const reason = window.prompt(
      'Enter the reason for rejecting this event:'
    );

    if (reason === null) return;

    verifyEvent(id, 'reject', reason);
  };

  const deleteEvent = async (id) => {
    if (!window.confirm('Delete this event?')) return;

    try {
      await api.delete(`/events/${id}`);

      toast.success('Event deleted');
      fetchEvents();
      fetchStats();
    } catch {
      toast.error('Failed to delete event');
    }
  };

  const exportCSV = async () => {
    try {
      const res = await axios.get(
        `${API_BASE_URL}/admin/export-csv`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          responseType: 'blob',
        }
      );

      const url = window.URL.createObjectURL(
        new Blob([res.data])
      );

      const a = document.createElement('a');
      a.href = url;
      a.download = 'unievent-hub-data.csv';

      document.body.appendChild(a);
      a.click();
      a.remove();

      window.URL.revokeObjectURL(url);

      toast.success('CSV exported successfully!');
    } catch {
      toast.error('Export failed');
    }
  };

  const verifyAchievement = async (id, status, reason = '') => {
    try {
      const payload = { status };
      if (status === 'rejected') {
        if (!reason.trim()) {
          toast.error('Please enter a rejection reason');
          return;
        }
        payload.rejectionReason = reason.trim();
      }

      await api.put(`/admin/achievements/${id}`, payload);

      toast.success(
        status === 'approved'
          ? 'Achievement approved'
          : 'Achievement rejected'
      );

      setRejectingAchievement(null);
      setRejectionReason('');
      fetchAchievements();
      fetchStats();
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Failed to update achievement'
      );
    }
  };

  const handlePolicySemesterChange = (selectedSemester) => {
    const existing = policies.find((p) => p.semester === selectedSemester);
    if (existing) {
      setPolicy({
        semester: existing.semester,
        maxCredits: Number(existing.maxCredits ?? 0),
        ueLimit: Number(existing.ueLimit ?? 0),
        eeLimit: Number(existing.eeLimit ?? 0),
      });
    } else {
      setPolicy({
        semester: selectedSemester,
        maxCredits: 0,
        ueLimit: 0,
        eeLimit: 0,
      });
    }
  };

  const savePolicy = async (e) => {
    e.preventDefault();

    const maxCredits = Number(policy.maxCredits);
    const ueLimit = Number(policy.ueLimit);
    const eeLimit = Number(policy.eeLimit);
    const selectedSemester = String(policy.semester || '').trim();

    if (!selectedSemester) {
      toast.error('Please select a semester');
      return;
    }

    if (
      !Number.isFinite(maxCredits) ||
      !Number.isFinite(ueLimit) ||
      !Number.isFinite(eeLimit) ||
      maxCredits < 0 ||
      ueLimit < 0 ||
      eeLimit < 0
    ) {
      toast.error('Credit limits must be valid non-negative numbers');
      return;
    }

    if (ueLimit + eeLimit > maxCredits) {
      toast.error('Combined UE and EE limits cannot exceed maximum credits');
      return;
    }

    setSavingPolicy(true);

    try {
      await api.put('/admin/credit-policy', {
        semester: selectedSemester,
        maxCredits,
        ueLimit,
        eeLimit,
      });

      toast.success(`Credit policy saved for ${selectedSemester}`);
      await fetchPolicy(selectedSemester);
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Failed to save credit policy'
      );
    } finally {
      setSavingPolicy(false);
    }
  };

  const deletePolicy = async (policyItem) => {
    if (!policyItem?._id) {
      toast.error('Cannot remove this policy because its ID is missing');
      return;
    }

    setDeletingPolicyId(policyItem._id);

    try {
      const res = await api.delete(`/admin/credit-policy/${policyItem._id}`);
      toast.success(
        res.data?.message || `Removed policy for ${policyItem.semester}`
      );
      setConfirmDeletePolicyId(null);
      const nextPreferred =
        policy.semester === policyItem.semester ? '' : policy.semester;
      await fetchPolicy(nextPreferred);
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Failed to remove credit policy'
      );
    } finally {
      setDeletingPolicyId(null);
    }
  };

  const logout = () => {
    localStorage.clear();
    navigate('/');
  };

  const statusColor = (status) => {
    const colors = {
      Draft: '#888',
      'Pending Approval': '#f59e0b',
      pending: '#f59e0b',
      approved: '#22c55e',
      Published: '#22c55e',
      'Registration Closed': '#ef4444',
      Completed: '#8b5cf6',
      Archived: '#666',
      Rejected: '#ef4444',
    };

    return colors[status] || '#888';
  };

  const filteredUsers = useMemo(() => {
    const query = search.toLowerCase();

    return users.filter(
      (u) =>
        u.name?.toLowerCase().includes(query) ||
        u.email?.toLowerCase().includes(query) ||
        u.role?.toLowerCase().includes(query) ||
        u.department?.toLowerCase().includes(query)
    );
  }, [users, search]);

  const filteredEvents = useMemo(() => {
    const query = eventSearch.toLowerCase();

    return events.filter((event) => {
      const matchesSearch =
        event.title?.toLowerCase().includes(query) ||
        event.category?.toLowerCase().includes(query) ||
        event.organizer?.name?.toLowerCase().includes(query);

      const matchesFilter =
        eventFilter === 'All' ||
        event.category === eventFilter ||
        event.eventType === eventFilter;

      return matchesSearch && matchesFilter;
    });
  }, [events, eventSearch, eventFilter]);

  const pendingAchievements = achievements.filter(
    (achievement) =>
      !achievement.status ||
      achievement.status === 'pending'
  );

  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];

  const chartData = months.map((name) => ({
    name,
    events: events.filter((event) => {
      if (!event.createdAt) return false;

      return (
        new Date(event.createdAt).toLocaleString(
          'en-US',
          { month: 'short' }
        ) === name
      );
    }).length,
  }));

  const pieData = [
    {
      name: 'Students',
      value: users.filter(
        (u) => u.role === 'student'
      ).length,
    },
    {
      name: 'Organizers',
      value: users.filter(
        (u) => u.role === 'organizer'
      ).length,
    },
    {
      name: 'Admins',
      value: users.filter(
        (u) => u.role === 'admin'
      ).length,
    },
  ];

  const COLORS = [
    '#3b82f6',
    '#f59e0b',
    '#ef4444',
  ];

  const statCards = [
    {
      label: 'Total Users',
      value: stats.totalUsers || users.length || 0,
      color: '#3b82f6',
      icon: '👥',
    },
    {
      label: 'Total Events',
      value: stats.totalEvents || events.length || 0,
      color: '#22c55e',
      icon: '🎭',
    },
    {
      label: 'Registrations',
      value: stats.totalRegistrations || 0,
      color: '#8b5cf6',
      icon: '🎫',
    },
    {
      label: 'Pending Events',
      value:
        stats.pendingEvents ??
        pendingEvents.length,
      color: '#f59e0b',
      icon: '⏳',
    },
    {
      label: 'Organizers',
      value:
        stats.totalOrganizers ||
        users.filter(
          (u) => u.role === 'organizer'
        ).length ||
        0,
      color: '#ef4444',
      icon: '🎪',
    },
    {
      label: 'Live Users',
      value: activeUsers,
      color: '#22c55e',
      icon: '🟢',
    },
  ];

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0a0a0a',
        display: 'flex',
      }}
    >
      {/* ================= SIDEBAR ================= */}

      <div
        style={{
          width: 240,
          background: '#0d0d0d',
          borderRight: '1px solid #1a1a1a',
          padding: '24px 0',
          position: 'fixed',
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 10,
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
                width: 34,
                height: 34,
                objectFit: 'contain',
              }}
            />

            <div>
              <div
                style={{
                  fontSize: 19,
                  fontWeight: 800,
                  background:
                    'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                UniEvent Hub
              </div>

              <div
                style={{
                  fontSize: 11,
                  color: '#ef4444',
                  marginTop: 2,
                }}
              >
                Admin Panel
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background:
                  'linear-gradient(135deg, #ef4444, #dc2626)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 16,
                color: '#fff',
              }}
            >
              {user.name?.[0]?.toUpperCase() || 'A'}
            </div>

            <div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#fff',
                }}
              >
                {user.name || 'Administrator'}
              </div>

              <div
                style={{
                  fontSize: 11,
                  color: '#ef4444',
                }}
              >
                Super Admin
              </div>
            </div>
          </div>
        </div>

        {/* LIVE USERS */}

        <div
          style={{
            padding: '16px 24px',
            borderBottom: '1px solid #1a1a1a',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: '#22c55e',
                boxShadow:
                  '0 0 6px #22c55e',
              }}
            />

            <span
              style={{
                fontSize: 12,
                color: '#888',
              }}
            >
              Live Users
            </span>

            <span
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: '#22c55e',
                marginLeft: 'auto',
              }}
            >
              {activeUsers}
            </span>
          </div>
        </div>

        {/* NAVIGATION */}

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
              id: 'users',
              icon: '👥',
              label: 'User Management',
            },
            {
              id: 'events',
              icon: '🎭',
              label: 'Event Oversight',
            },
            {
              id: 'pending',
              icon: '⏳',
              label: 'Pending Approval',
            },
            {
              id: 'organizers',
              icon: '🎪',
              label: 'Organizer Approvals',
            },
            {
              id: 'achievements',
              icon: '🏆',
              label: 'Achievements',
            },
            {
              id: 'policy',
              icon: '🎓',
              label: 'Credit Policy',
            },
            {
              id: 'feedback',
              icon: '⭐',
              label: 'Feedback Monitor',
            },
          ].map((item) => (
            <motion.button
              key={item.id}
              whileHover={{ x: 4 }}
              onClick={() => {
                setTab(item.id);
                if (item.id === 'feedback') fetchFeedback();
                if (item.id === 'policy') fetchPolicy();
              }}
              style={{
                width: '100%',
                padding: '12px 24px',
                background:
                  tab === item.id
                    ? 'linear-gradient(135deg, rgba(239,68,68,0.2), rgba(220,38,38,0.1))'
                    : 'transparent',
                border: 'none',
                borderLeft:
                  tab === item.id
                    ? '3px solid #ef4444'
                    : '3px solid transparent',
                color:
                  tab === item.id
                    ? '#ef4444'
                    : '#888',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              {item.icon}
              {item.label}

              {item.id === 'pending' &&
                pendingEvents.length > 0 && (
                  <span
                    style={{
                      marginLeft: 'auto',
                      background: '#ef4444',
                      color: '#fff',
                      borderRadius: '50%',
                      width: 18,
                      height: 18,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 10,
                    }}
                  >
                    {pendingEvents.length}
                  </span>
                )}

              {item.id === 'organizers' &&
                pendingOrganizers.length > 0 && (
                <span
                  style={{
                    marginLeft: 'auto',
                    background: '#f59e0b',
                    color: '#fff',
                    borderRadius: '50%',
                    width: 18,
                    height: 18,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 10,
                  }}
                >
                  {pendingOrganizers.length}
                </span>
              )}

              {item.id === 'achievements' &&
                pendingAchievements.length > 0 && (
                  <span
                    style={{
                      marginLeft: 'auto',
                      background: '#f59e0b',
                      color: '#fff',
                      borderRadius: '50%',
                      width: 18,
                      height: 18,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 10,
                    }}
                  >
                    {pendingAchievements.length}
                  </span>
                )}
            </motion.button>
          ))}
        </nav>

        {/* SIDEBAR ACTIONS */}

        <div
          style={{
            padding: '16px 24px',
            borderTop: '1px solid #1a1a1a',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <motion.button
            whileHover={{ scale: 1.02 }}
            onClick={exportCSV}
            style={{
              width: '100%',
              padding: '10px',
              background:
                'linear-gradient(135deg, #22c55e, #16a34a)',
              border: 'none',
              color: '#fff',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            📥 Export CSV
          </motion.button>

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

      {/* ================= MAIN CONTENT ================= */}

      <div
        style={{
          marginLeft: 240,
          flex: 1,
          padding: 32,
          minWidth: 0,
        }}
      >
        {/* ================= DASHBOARD ================= */}

        {tab === 'dashboard' && (
          <div>
            <h1
              style={{
                fontSize: 28,
                fontWeight: 700,
                marginBottom: 8,
                color: '#fff',
              }}
            >
              Admin Dashboard
            </h1>

            <p
              style={{
                color: '#888',
                marginBottom: 24,
              }}
            >
              UniEvent Hub system overview and
              real-time analytics
            </p>

            {/* STAT CARDS */}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fill, minmax(200px, 1fr))',
                gap: 16,
                marginBottom: 32,
              }}
            >
              {statCards.map((stat, i) => (
                <motion.div
                  key={i}
                  whileHover={{
                    y: -4,
                    scale: 1.02,
                  }}
                  style={{
                    background: '#111',
                    borderRadius: 16,
                    padding: 20,
                    border: `1px solid ${stat.color}33`,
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
                      fontSize: 32,
                      fontWeight: 700,
                      color: stat.color,
                    }}
                  >
                    {stat.value}
                  </div>

                  <div
                    style={{
                      fontSize: 13,
                      color: '#888',
                      marginTop: 4,
                    }}
                  >
                    {stat.label}
                  </div>
                </motion.div>
              ))}
            </div>

            {/* CHARTS */}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'minmax(0, 2fr) minmax(280px, 1fr)',
                gap: 24,
                marginBottom: 32,
              }}
            >
              <div
                style={{
                  background: '#111',
                  borderRadius: 16,
                  padding: 24,
                  border: '1px solid #1a1a1a',
                }}
              >
                <h3
                  style={{
                    fontSize: 16,
                    fontWeight: 600,
                    marginBottom: 20,
                    color: '#fff',
                  }}
                >
                  Event Activity
                </h3>

                {events.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: 40,
                      color: '#888',
                    }}
                  >
                    No events yet — chart will
                    populate as events are created.
                  </div>
                ) : (
                  <ResponsiveContainer
                    width="100%"
                    height={220}
                  >
                    <LineChart data={chartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#1a1a1a"
                      />

                      <XAxis
                        dataKey="name"
                        stroke="#888"
                        fontSize={12}
                      />

                      <YAxis
                        stroke="#888"
                        fontSize={12}
                      />

                      <Tooltip
                        contentStyle={{
                          background: '#1a1a1a',
                          border: '1px solid #333',
                          borderRadius: 8,
                        }}
                      />

                      <Line
                        type="monotone"
                        dataKey="events"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        dot={{
                          fill: '#3b82f6',
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>

              <div
                style={{
                  background: '#111',
                  borderRadius: 16,
                  padding: 24,
                  border: '1px solid #1a1a1a',
                }}
              >
                <h3
                  style={{
                    fontSize: 16,
                    fontWeight: 600,
                    marginBottom: 20,
                    color: '#fff',
                  }}
                >
                  User Distribution
                </h3>

                {users.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: 40,
                      color: '#888',
                    }}
                  >
                    No users yet.
                  </div>
                ) : (
                  <>
                    <ResponsiveContainer
                      width="100%"
                      height={170}
                    >
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={40}
                          outerRadius={70}
                          dataKey="value"
                        >
                          {pieData.map((_, i) => (
                            <Cell
                              key={i}
                              fill={
                                COLORS[
                                  i %
                                    COLORS.length
                                ]
                              }
                            />
                          ))}
                        </Pie>

                        <Tooltip
                          contentStyle={{
                            background: '#1a1a1a',
                            border: '1px solid #333',
                            borderRadius: 8,
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'center',
                        gap: 16,
                        marginTop: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      {pieData.map((d, i) => (
                        <div
                          key={i}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 11,
                            color: '#888',
                          }}
                        >
                          <div
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background:
                                COLORS[i],
                            }}
                          />

                          {d.name}: {d.value}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* QUICK OVERVIEW */}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 16,
                marginBottom: 32,
              }}
            >
              <OverviewCard
                title="Pending Approvals"
                value={pendingEvents.length}
                icon="⏳"
                description="Events waiting for admin approval"
                onClick={() => setTab('pending')}
              />

              <OverviewCard
                title="Achievement Reviews"
                value={pendingAchievements.length}
                icon="🏆"
                description="Previous achievements awaiting verification"
                onClick={() =>
                  setTab('achievements')
                }
              />

              <OverviewCard
                title="Credit Policy"
                value={
                  policies.length > 0
                    ? `${policies.length} sem`
                    : 'Not set'
                }
                icon="🎓"
                description={
                  policies.length > 0
                    ? 'Configured semester credit policies'
                    : 'No semester credit limits set yet'
                }
                onClick={() => setTab('policy')}
              />
            </div>

            {/* RECENT EVENTS */}

            <div
              style={{
                background: '#111',
                borderRadius: 16,
                padding: 24,
                border: '1px solid #1a1a1a',
              }}
            >
              <h3
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  marginBottom: 16,
                  color: '#fff',
                }}
              >
                Recent Events
              </h3>

              {(stats.recentEvents || []).length ===
              0 ? (
                <p
                  style={{
                    color: '#888',
                    textAlign: 'center',
                    padding: 20,
                  }}
                >
                  No events yet.
                </p>
              ) : (
                (stats.recentEvents || []).map(
                  (event) => (
                    <div
                      key={event._id}
                      style={{
                        display: 'flex',
                        justifyContent:
                          'space-between',
                        alignItems: 'center',
                        padding: '12px 0',
                        borderBottom:
                          '1px solid #1a1a1a',
                        gap: 20,
                      }}
                    >
                      <div>
                        <p
                          style={{
                            fontSize: 14,
                            color: '#fff',
                          }}
                        >
                          {event.title}
                        </p>

                        <p
                          style={{
                            fontSize: 12,
                            color: '#888',
                          }}
                        >
                          by{' '}
                          {event.organizer?.name ||
                            event.organizerName ||
                            'Unknown organizer'}
                        </p>
                      </div>

                      <span
                        style={{
                          padding: '3px 10px',
                          background: `${statusColor(
                            event.status
                          )}22`,
                          color: statusColor(
                            event.status
                          ),
                          borderRadius: 20,
                          fontSize: 11,
                        }}
                      >
                        {event.status}
                      </span>
                    </div>
                  )
                )
              )}
            </div>
          </div>
        )}

        {/* ================= USERS ================= */}

        {tab === 'users' && (
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent:
                  'space-between',
                alignItems: 'center',
                marginBottom: 24,
                gap: 15,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <h1
                  style={{
                    fontSize: 28,
                    fontWeight: 700,
                    color: '#fff',
                  }}
                >
                  User Management
                </h1>

                <p
                  style={{
                    color: '#666',
                    fontSize: 13,
                    marginTop: 5,
                  }}
                >
                  Manage students, organizers and
                  administrators
                </p>
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
                onClick={() => {
                  setEditUser(null);
                  setUserForm({
                    name: '',
                    email: '',
                    password: '',
                    role: 'student',
                    department: '',
                    universityId: '',
                    phone: '',
                  });
                  setShowUserForm(true);
                }}
                style={{
                  padding: '10px 20px',
                  background:
                    'linear-gradient(135deg, #ef4444, #dc2626)',
                  border: 'none',
                  color: '#fff',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                ➕ Add User
              </motion.button>
            </div>

            <input
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              placeholder="🔍 Search users..."
              style={inputStyle}
            />

            <div
              style={{
                background: '#111',
                borderRadius: 16,
                overflow: 'auto',
                border: '1px solid #1a1a1a',
              }}
            >
              <table
                style={{
                  width: '100%',
                  minWidth: 850,
                  borderCollapse: 'collapse',
                }}
              >
                <thead>
                  <tr
                    style={{
                      background: '#1a1a1a',
                    }}
                  >
                    {[
                      'Name',
                      'Email',
                      'Role',
                      'Department',
                      'Status',
                      'Actions',
                    ].map((heading) => (
                      <th
                        key={heading}
                        style={tableHeaderStyle}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        style={{
                          padding: 40,
                          textAlign: 'center',
                          color: '#888',
                        }}
                      >
                        No users found.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u, i) => (
                      <tr
                        key={u._id}
                        style={{
                          borderTop:
                            '1px solid #1a1a1a',
                          background:
                            i % 2 === 0
                              ? '#111'
                              : '#0d0d0d',
                        }}
                      >
                        <td style={tableCellStyle}>
                          {u.name}
                        </td>

                        <td
                          style={{
                            ...tableCellStyle,
                            color: '#888',
                          }}
                        >
                          {u.email}
                        </td>

                        <td style={tableCellStyle}>
                          <RoleBadge role={u.role} />
                        </td>

                        <td
                          style={{
                            ...tableCellStyle,
                            color: '#888',
                          }}
                        >
                          {u.department || '-'}
                        </td>

                        <td style={tableCellStyle}>
                          <span
                            style={{
                              padding:
                                '3px 10px',
                              background:
                                u.isActive
                                  ? '#1a3a1a'
                                  : '#3a1a1a',
                              color:
                                u.isActive
                                  ? '#22c55e'
                                  : '#ef4444',
                              borderRadius: 20,
                              fontSize: 11,
                            }}
                          >
                            {u.isActive
                              ? 'Active'
                              : 'Inactive'}
                          </span>
                        </td>

                        <td
                          style={tableCellStyle}
                        >
                          <div
                            style={{
                              display: 'flex',
                              gap: 6,
                            }}
                          >
                            <SmallButton
                              color="#22c55e"
                              bg="#1a3a1a"
                              onClick={() => {
                                setEditUser(u);

                                setUserForm({
                                  name:
                                    u.name || '',
                                  email:
                                    u.email || '',
                                  password: '',
                                  role:
                                    u.role ||
                                    'student',
                                  department:
                                    u.department ||
                                    '',
                                  universityId:
                                    u.universityId ||
                                    '',
                                  phone:
                                    u.phone || '',
                                });

                                setShowUserForm(
                                  true
                                );
                              }}
                            >
                              Edit
                            </SmallButton>

                            <SmallButton
                              color="#f59e0b"
                              bg="#3a2a1a"
                              onClick={() =>
                                toggleUser(u._id)
                              }
                            >
                              {u.isActive
                                ? 'Deactivate'
                                : 'Activate'}
                            </SmallButton>

                            <SmallButton
                              color="#ef4444"
                              bg="#3a1a1a"
                              onClick={() =>
                                deleteUser(u._id)
                              }
                            >
                              Delete
                            </SmallButton>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= EVENTS ================= */}

        {tab === 'events' && (
          <div>
            <h1
              style={{
                fontSize: 28,
                fontWeight: 700,
                marginBottom: 8,
                color: '#fff',
              }}
            >
              Event Oversight
            </h1>

            <p
              style={{
                color: '#666',
                fontSize: 13,
                marginBottom: 24,
              }}
            >
              Review and manage all university
              events.
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'minmax(200px, 1fr) 220px',
                gap: 12,
                marginBottom: 20,
              }}
            >
              <input
                value={eventSearch}
                onChange={(e) =>
                  setEventSearch(e.target.value)
                }
                placeholder="🔍 Search events..."
                style={{
                  ...inputStyle,
                  marginBottom: 0,
                }}
              />

              <select
                value={eventFilter}
                onChange={(e) =>
                  setEventFilter(e.target.value)
                }
                style={selectStyle}
              >
                <option value="All">
                  All Event Types
                </option>

                {EVENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            {filteredEvents.length === 0 ? (
              <EmptyState
                icon="🎭"
                text="No events found"
              />
            ) : (
              <div
                style={{
                  display: 'grid',
                  gap: 16,
                }}
              >
                {filteredEvents.map((event) => (
                  <EventAdminCard
                    key={event._id}
                    event={event}
                    onApprove={approveEvent}
                    onReject={rejectEvent}
                    onDelete={deleteEvent}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= PENDING ================= */}

        {tab === 'pending' && (
          <div>
            <h1
              style={{
                fontSize: 28,
                fontWeight: 700,
                marginBottom: 8,
                color: '#fff',
              }}
            >
              Pending Approval
            </h1>

            <p
              style={{
                color: '#666',
                marginBottom: 24,
                fontSize: 13,
              }}
            >
              Review events submitted by clubs and
              organizers.
            </p>

            <motion.button
              whileHover={{ scale: 1.02 }}
              onClick={fetchPendingEvents}
              style={{
                marginBottom: 20,
                padding: '9px 16px',
                background: '#1a1a3a',
                border: 'none',
                color: '#3b82f6',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              🔄 Refresh Pending Events
            </motion.button>

            {pendingEvents.length === 0 ? (
              <EmptyState
                icon="✅"
                text="No events pending approval!"
              />
            ) : (
              <div
                style={{
                  display: 'grid',
                  gap: 16,
                }}
              >
                {pendingEvents.map((event) => (
                  <motion.div
                    key={event._id}
                    whileHover={{ y: -2 }}
                    style={{
                      background: '#111',
                      borderRadius: 16,
                      padding: 24,
                      border:
                        '1px solid #f59e0b44',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent:
                          'space-between',
                        gap: 20,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <h3
                          style={{
                            fontSize: 18,
                            fontWeight: 600,
                            color: '#fff',
                            marginBottom: 8,
                          }}
                        >
                          {event.title}
                        </h3>

                        <p
                          style={{
                            fontSize: 13,
                            color: '#888',
                            marginBottom: 12,
                          }}
                        >
                          {event.description}
                        </p>
                      </div>

                      <span
                        style={{
                          padding: '5px 12px',
                          height: 'fit-content',
                          background:
                            '#f59e0b22',
                          color: '#f59e0b',
                          borderRadius: 20,
                          fontSize: 11,
                        }}
                      >
                        Pending Approval
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns:
                          'repeat(auto-fit, minmax(180px, 1fr))',
                        gap: 12,
                        marginBottom: 20,
                        fontSize: 12,
                        color: '#666',
                      }}
                    >
                      <span>
                        📅{' '}
                        {formatDate(
                          event.date || event.startDateTime
                        )}
                      </span>

                      <span>
                        📍{' '}
                        {event.venueName ||
                          event.venue ||
                          '-'}
                      </span>

                      <span>
                        👥 Capacity:{' '}
                        {event.capacityLimit ||
                          event.capacity ||
                          '-'}
                      </span>

                      <span>
                        🏷️{' '}
                        {event.eventType ||
                          event.category ||
                          '-'}
                      </span>

                      <span>
                        👤 by{' '}
                        {event.organizer?.name ||
                          event.organizerName ||
                          '-'}
                      </span>

                      <span>
                        ⏰ Deadline:{' '}
                        {formatDate(
                          event.registrationDeadline
                        )}
                      </span>
                    </div>

                    {/* UniEvent classifications */}

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 8,
                        marginBottom: 20,
                      }}
                    >
                      {event.ueCredits > 0 && (
                        <ClassificationBadge>
                          UE {event.ueCredits}
                        </ClassificationBadge>
                      )}

                      {event.eeCredits > 0 && (
                        <ClassificationBadge>
                          EE {event.eeCredits}
                        </ClassificationBadge>
                      )}

                      {event.certificateGroup && (
                        <ClassificationBadge>
                          📜{' '}
                          {
                            event.certificateGroup
                          }
                        </ClassificationBadge>
                      )}
                    </div>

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
                          approveEvent(event._id)
                        }
                        style={{
                          flex: 1,
                          padding: '12px',
                          background:
                            'linear-gradient(135deg, #22c55e, #16a34a)',
                          border: 'none',
                          color: '#fff',
                          borderRadius: 10,
                          cursor: 'pointer',
                          fontSize: 14,
                          fontWeight: 600,
                        }}
                      >
                        ✅ Approve Event
                      </motion.button>

                      <motion.button
                        whileHover={{
                          scale: 1.02,
                        }}
                        onClick={() =>
                          rejectEvent(event._id)
                        }
                        style={{
                          flex: 1,
                          padding: '12px',
                          background:
                            'linear-gradient(135deg, #ef4444, #dc2626)',
                          border: 'none',
                          color: '#fff',
                          borderRadius: 10,
                          cursor: 'pointer',
                          fontSize: 14,
                          fontWeight: 600,
                        }}
                      >
                        ❌ Reject Event
                      </motion.button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= ORGANIZER APPROVALS ================= */}

        {tab === 'organizers' && (
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8,
                gap: 15,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <h1
                  style={{
                    fontSize: 28,
                    fontWeight: 700,
                    color: '#fff',
                    marginBottom: 8,
                  }}
                >
                  Organizer Approvals
                </h1>

                <p
                  style={{
                    color: '#666',
                    fontSize: 13,
                    marginBottom: 24,
                  }}
                >
                  Review organizer accounts before they
                  are allowed to create and manage events.
                </p>
              </div>

              <SmallButton
                color="#3b82f6"
                bg="#1a1a3a"
                onClick={fetchPendingOrganizers}
              >
                🔄 Refresh
              </SmallButton>
            </div>

            {pendingOrganizers.length === 0 ? (
              <EmptyState
                icon="✅"
                text="No organizers are waiting for approval."
              />
            ) : (
              <div
                style={{
                  display: 'grid',
                  gap: 16,
                }}
              >
                {pendingOrganizers.map((organizer) => (
                  <motion.div
                    key={organizer._id}
                    whileHover={{ y: -2 }}
                    style={{
                      background: '#111',
                      borderRadius: 16,
                      padding: 24,
                      border: '1px solid #f59e0b44',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 20,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <h3
                          style={{
                            fontSize: 18,
                            fontWeight: 600,
                            color: '#fff',
                            marginBottom: 8,
                          }}
                        >
                          {organizer.name}
                        </h3>

                        <p
                          style={{
                            fontSize: 13,
                            color: '#888',
                            marginBottom: 12,
                          }}
                        >
                          Organizer account awaiting
                          administrator approval.
                        </p>
                      </div>

                      <span
                        style={{
                          padding: '5px 12px',
                          height: 'fit-content',
                          background: '#3a2a1a',
                          color: '#f59e0b',
                          borderRadius: 20,
                          fontSize: 11,
                        }}
                      >
                        Pending
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns:
                          'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: 12,
                        marginBottom: 20,
                        fontSize: 12,
                        color: '#666',
                      }}
                    >
                      <span>📧 {organizer.email}</span>
                      <span>🆔 {organizer.universityId || '-'}</span>
                      <span>📚 {organizer.department || '-'}</span>
                      <span>📱 {organizer.phone || '-'}</span>
                      <span>🏢 {organizer.organization || '-'}</span>
                      <span>💼 {organizer.designation || '-'}</span>
                      <span>📅 Registered: {formatDate(organizer.createdAt)}</span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        gap: 12,
                      }}
                    >
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        onClick={() => approveOrganizer(organizer._id)}
                        style={{
                          flex: 1,
                          padding: '12px',
                          background:
                            'linear-gradient(135deg, #22c55e, #16a34a)',
                          border: 'none',
                          color: '#fff',
                          borderRadius: 10,
                          cursor: 'pointer',
                          fontSize: 14,
                          fontWeight: 600,
                        }}
                      >
                        ✅ Approve Organizer
                      </motion.button>

                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        onClick={() => rejectOrganizer(organizer._id)}
                        style={{
                          flex: 1,
                          padding: '12px',
                          background:
                            'linear-gradient(135deg, #ef4444, #dc2626)',
                          border: 'none',
                          color: '#fff',
                          borderRadius: 10,
                          cursor: 'pointer',
                          fontSize: 14,
                          fontWeight: 600,
                        }}
                      >
                        ❌ Reject Organizer
                      </motion.button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

                {/* ================= ACHIEVEMENTS ================= */}

        {tab === 'achievements' && (
          <div>
            <h1
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: '#fff',
                marginBottom: 8,
              }}
            >
              Achievement Verification
            </h1>

            <p
              style={{
                color: '#666',
                fontSize: 13,
                marginBottom: 24,
              }}
            >
              Verify previous student achievements
              before they contribute to performance
              totals.
            </p>

            {achievements.length === 0 ? (
              <EmptyState
                icon="🏆"
                text="No previous achievements submitted yet."
              />
            ) : (
              <div
                style={{
                  display: 'grid',
                  gap: 16,
                }}
              >
                {achievements.map((achievement) => (
                  <motion.div
                    key={achievement._id}
                    whileHover={{ y: -2 }}
                    style={{
                      background: '#111',
                      borderRadius: 16,
                      padding: 22,
                      border:
                        '1px solid #1a1a1a',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent:
                          'space-between',
                        gap: 20,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <h3
                          style={{
                            color: '#fff',
                            fontSize: 16,
                            marginBottom: 6,
                          }}
                        >
                          {achievement.eventName ||
                            achievement.title ||
                            'Achievement'}
                        </h3>

                        <p
                          style={{
                            color: '#888',
                            fontSize: 13,
                          }}
                        >
                          Student:{' '}
                          {achievement.student
                            ?.name ||
                            achievement.studentName ||
                            '-'}
                        </p>

                        <p
                          style={{
                            color: '#666',
                            fontSize: 12,
                            marginTop: 4,
                          }}
                        >
                          Organizer:{' '}
                          {achievement.organizer || '-'}
                          {achievement.semester
                            ? ` • ${achievement.semester}`
                            : ''}
                        </p>
                      </div>

                      {(() => {
                        const achStatus =
                          achievement.verificationStatus ||
                          achievement.status ||
                          'pending';
                        return (
                          <span
                            style={{
                              padding: '5px 12px',
                              borderRadius: 20,
                              fontSize: 11,
                              background:
                                achStatus === 'approved'
                                  ? '#1a3a1a'
                                  : achStatus === 'rejected'
                                    ? '#3a1a1a'
                                    : '#3a2a1a',
                              color:
                                achStatus === 'approved'
                                  ? '#22c55e'
                                  : achStatus === 'rejected'
                                    ? '#ef4444'
                                    : '#f59e0b',
                            }}
                          >
                            {achStatus}
                          </span>
                        );
                      })()}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 8,
                        marginTop: 16,
                      }}
                    >
                      {achievement.creditType === 'UE' &&
                        Number(achievement.credits) > 0 && (
                          <ClassificationBadge>
                            UE {achievement.credits}
                          </ClassificationBadge>
                        )}

                      {achievement.creditType === 'EE' &&
                        Number(achievement.credits) > 0 && (
                          <ClassificationBadge>
                            EE {achievement.credits}
                          </ClassificationBadge>
                        )}

                      {!achievement.creditType &&
                        achievement.ueCredits > 0 && (
                          <ClassificationBadge>
                            UE {achievement.ueCredits}
                          </ClassificationBadge>
                        )}

                      {!achievement.creditType &&
                        achievement.eeCredits > 0 && (
                          <ClassificationBadge>
                            EE {achievement.eeCredits}
                          </ClassificationBadge>
                        )}

                      {achievement.certificateGroup &&
                        achievement.certificateGroup !== 'None' && (
                          <ClassificationBadge>
                            📜 {achievement.certificateGroup}
                          </ClassificationBadge>
                        )}
                    </div>

                    {achievement.proofUrl && (
                      <a
                        href={achievement.proofUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-block',
                          marginTop: 16,
                          color: '#3b82f6',
                          fontSize: 12,
                        }}
                      >
                        📎 View Proof
                      </a>
                    )}

                    {(() => {
                      const achStatus =
                        achievement.verificationStatus ||
                        achievement.status ||
                        'pending';
                      if (achStatus !== 'pending') return null;
                      return (
                        <div
                          style={{
                            display: 'flex',
                            gap: 10,
                            marginTop: 18,
                          }}
                        >
                          <SmallButton
                            color="#22c55e"
                            bg="#1a3a1a"
                            onClick={() =>
                              verifyAchievement(achievement._id, 'approved')
                            }
                          >
                            ✅ Approve
                          </SmallButton>

                          <SmallButton
                            color="#ef4444"
                            bg="#3a1a1a"
                            onClick={() => {
                              setRejectingAchievement(achievement);
                              setRejectionReason('');
                            }}
                          >
                            ❌ Reject
                          </SmallButton>
                        </div>
                      );
                    })()}
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= CREDIT POLICY ================= */}

        {tab === 'policy' && (
          <div>
            <h1
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: '#fff',
                marginBottom: 8,
              }}
            >
              Academic Credit Policy
            </h1>

            <p
              style={{
                color: '#666',
                fontSize: 13,
                marginBottom: 24,
              }}
            >
              Configure university-wide semester
              credit limits. Normal club organizers
              should not control these settings.
            </p>

            <div
              style={{
                maxWidth: 700,
                background: '#111',
                borderRadius: 16,
                padding: 28,
                border: '1px solid #1a1a1a',
              }}
            >
              <form onSubmit={savePolicy}>
                <div
                  style={{
                    marginBottom: 18,
                  }}
                >
                  <label style={labelStyle}>
                    Semester
                  </label>

                  <select
                    value={policy.semester}
                    onChange={(e) =>
                      handlePolicySemesterChange(e.target.value)
                    }
                    required
                    style={inputStyle}
                  >
                    <option value="">Select Semester</option>
                    {Array.from(
                      new Set([
                        ...SEMESTER_OPTIONS,
                        ...policies.map((p) => p.semester).filter(Boolean),
                      ])
                    ).map((sem) => {
                      const hasSaved = policies.some(
                        (p) => p.semester === sem
                      );
                      return (
                        <option key={sem} value={sem}>
                          {sem}
                          {hasSaved ? ' (Configured)' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: 16,
                  }}
                >
                  <div>
                    <label style={labelStyle}>
                      Maximum Total Credits
                    </label>

                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={policy.maxCredits}
                      onChange={(e) =>
                        setPolicy({
                          ...policy,
                          maxCredits:
                            e.target.value === ''
                              ? ''
                              : Number(e.target.value),
                        })
                      }
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>
                      UE Credit Limit
                    </label>

                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={policy.ueLimit}
                      onChange={(e) =>
                        setPolicy({
                          ...policy,
                          ueLimit:
                            e.target.value === ''
                              ? ''
                              : Number(e.target.value),
                        })
                      }
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>
                      EE Credit Limit
                    </label>

                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={policy.eeLimit}
                      onChange={(e) =>
                        setPolicy({
                          ...policy,
                          eeLimit:
                            e.target.value === ''
                              ? ''
                              : Number(e.target.value),
                        })
                      }
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 22,
                    padding: 16,
                    background: '#0d0d0d',
                    border: '1px solid #1a1a1a',
                    borderRadius: 12,
                  }}
                >
                  <div
                    style={{
                      color: '#888',
                      fontSize: 12,
                      marginBottom: 8,
                    }}
                  >
                    Policy Preview
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      gap: 20,
                      flexWrap: 'wrap',
                    }}
                  >
                    <PolicyStat
                      label="Maximum"
                      value={policy.maxCredits}
                    />

                    <PolicyStat
                      label="UE Limit"
                      value={policy.ueLimit}
                    />

                    <PolicyStat
                      label="EE Limit"
                      value={policy.eeLimit}
                    />

                    <PolicyStat
                      label="Check"
                      value={
                        Number(policy.ueLimit) + Number(policy.eeLimit) <=
                        Number(policy.maxCredits)
                          ? 'Valid'
                          : 'Exceeds Max'
                      }
                    />
                  </div>
                </div>

                {(() => {
                  const activeSavedPolicy = policies.find(
                    (p) => p.semester === policy.semester
                  );
                  const isConfirmingActive =
                    activeSavedPolicy &&
                    confirmDeletePolicyId === activeSavedPolicy._id;

                  return (
                    <div
                      style={{
                        display: 'flex',
                        gap: 12,
                        marginTop: 20,
                        flexWrap: 'wrap',
                      }}
                    >
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        type="submit"
                        disabled={savingPolicy}
                        style={{
                          flex: 1,
                          minWidth: 180,
                          padding: 13,
                          background:
                            'linear-gradient(135deg, #3b82f6, #6366f1)',
                          border: 'none',
                          color: '#fff',
                          borderRadius: 9,
                          cursor: 'pointer',
                          fontSize: 14,
                          fontWeight: 600,
                          opacity: savingPolicy ? 0.6 : 1,
                        }}
                      >
                        {savingPolicy
                          ? 'Saving...'
                          : '💾 Save Credit Policy'}
                      </motion.button>

                      {activeSavedPolicy &&
                        (isConfirmingActive ? (
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button
                              type="button"
                              disabled={
                                deletingPolicyId === activeSavedPolicy._id
                              }
                              onClick={() => deletePolicy(activeSavedPolicy)}
                              style={{
                                padding: '13px 16px',
                                background: '#ef4444',
                                border: 'none',
                                color: '#fff',
                                borderRadius: 9,
                                cursor: 'pointer',
                                fontSize: 13,
                                fontWeight: 600,
                                opacity:
                                  deletingPolicyId === activeSavedPolicy._id
                                    ? 0.6
                                    : 1,
                              }}
                            >
                              {deletingPolicyId === activeSavedPolicy._id
                                ? 'Removing...'
                                : 'Confirm Remove'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePolicyId(null)}
                              style={{
                                padding: '13px 14px',
                                background: 'transparent',
                                border: '1px solid #333',
                                color: '#aaa',
                                borderRadius: 9,
                                cursor: 'pointer',
                                fontSize: 13,
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeletePolicyId(activeSavedPolicy._id)
                            }
                            style={{
                              padding: '13px 18px',
                              background: 'rgba(239,68,68,0.12)',
                              border: '1px solid rgba(239,68,68,0.4)',
                              color: '#ef4444',
                              borderRadius: 9,
                              cursor: 'pointer',
                              fontSize: 13,
                              fontWeight: 600,
                            }}
                          >
                            🗑 Remove Policy
                          </button>
                        ))}
                    </div>
                  );
                })()}
              </form>
            </div>

            {policies.length > 0 && (
              <div style={{ maxWidth: 700, marginTop: 24 }}>
                <h2 style={{ color: '#fff', fontSize: 16, marginBottom: 12 }}>
                  Saved Semester Policies ({policies.length})
                </h2>
                <div style={{ display: 'grid', gap: 10 }}>
                  {policies.map((p) => {
                    const isConfirming = confirmDeletePolicyId === p._id;
                    const isDeleting = deletingPolicyId === p._id;
                    return (
                      <div
                        key={p._id || p.semester}
                        onClick={() => {
                          setPolicy({
                            semester: p.semester,
                            maxCredits: Number(p.maxCredits ?? 0),
                            ueLimit: Number(p.ueLimit ?? 0),
                            eeLimit: Number(p.eeLimit ?? 0),
                          });
                          setConfirmDeletePolicyId(null);
                        }}
                        style={{
                          background: '#111',
                          border:
                            policy.semester === p.semester
                              ? '1px solid #3b82f6'
                              : '1px solid #1a1a1a',
                          borderRadius: 12,
                          padding: '14px 18px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 12,
                          flexWrap: 'wrap',
                          cursor: 'pointer',
                        }}
                      >
                        <span style={{ color: '#fff', fontWeight: 600 }}>
                          {p.semester}
                        </span>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                          }}
                        >
                          <span style={{ color: '#888', fontSize: 13 }}>
                            Max: {p.maxCredits} • UE: {p.ueLimit} • EE: {p.eeLimit}
                          </span>
                          {isConfirming ? (
                            <>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deletePolicy(p);
                                }}
                                style={{
                                  padding: '6px 12px',
                                  background: '#ef4444',
                                  border: 'none',
                                  color: '#fff',
                                  borderRadius: 8,
                                  cursor: 'pointer',
                                  fontSize: 12,
                                  fontWeight: 600,
                                  opacity: isDeleting ? 0.6 : 1,
                                }}
                              >
                                {isDeleting ? 'Removing...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDeletePolicyId(null);
                                }}
                                style={{
                                  padding: '6px 10px',
                                  background: 'transparent',
                                  border: '1px solid #333',
                                  color: '#aaa',
                                  borderRadius: 8,
                                  cursor: 'pointer',
                                  fontSize: 12,
                                }}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeletePolicyId(p._id);
                              }}
                              style={{
                                padding: '6px 12px',
                                background: 'rgba(239,68,68,0.14)',
                                border: '1px solid rgba(239,68,68,0.45)',
                                color: '#ef4444',
                                borderRadius: 8,
                                cursor: 'pointer',
                                fontSize: 12,
                                fontWeight: 600,
                              }}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= FEEDBACK ================= */}

        {tab === 'feedback' && (
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
                marginBottom: 24,
              }}
            >
              <div>
                <h1
                  style={{
                    fontSize: 28,
                    fontWeight: 700,
                    marginBottom: 8,
                    color: '#fff',
                  }}
                >
                  Feedback Monitor
                </h1>

                <p
                  style={{
                    color: '#666',
                    fontSize: 13,
                  }}
                >
                  Monitor student feedback across university events.
                </p>
              </div>

              <button
                type="button"
                onClick={fetchFeedback}
                style={{
                  padding: '9px 16px',
                  background: '#1a1a1a',
                  border: '1px solid #333',
                  color: '#fff',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 13,
                }}
              >
                ↻ Refresh
              </button>
            </div>

            {feedback.length === 0 ? (
              <EmptyState
                icon="⭐"
                text="No feedback submitted yet."
              />
            ) : (
              <div
                style={{
                  display: 'grid',
                  gap: 16,
                }}
              >
                {feedback.map((f) => (
                  <motion.div
                    key={f._id}
                    whileHover={{ y: -2 }}
                    style={{
                      background: '#111',
                      borderRadius: 16,
                      padding: 20,
                      border:
                        '1px solid #1a1a1a',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent:
                          'space-between',
                        marginBottom: 12,
                        gap: 20,
                      }}
                    >
                      <div>
                        <h3
                          style={{
                            fontSize: 15,
                            fontWeight: 600,
                            color: '#fff',
                          }}
                        >
                          {f.event?.title ||
                            'Event'}
                        </h3>

                        <p
                          style={{
                            fontSize: 12,
                            color: '#888',
                          }}
                        >
                          by{' '}
                          {f.student?.name ||
                            'Student'}{' '}
                          •{' '}
                          {f.student?.email ||
                            ''}
                          {f.createdAt
                            ? ` • ${new Date(f.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}`
                            : ''}
                        </p>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          gap: 4,
                        }}
                      >
                        {[1, 2, 3, 4, 5].map(
                          (s) => (
                            <span
                              key={s}
                              style={{
                                color:
                                  s <=
                                  (f.overallRating ||
                                    0)
                                    ? '#f59e0b'
                                    : '#333',
                                fontSize: 16,
                              }}
                            >
                              ★
                            </span>
                          )
                        )}
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        gap: 16,
                        fontSize: 12,
                        color: '#666',
                        marginBottom: 10,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span>Content: {f.contentRating || 0}/5</span>
                      <span>Organization: {f.organizationRating || 0}/5</span>
                    </div>

                    {f.likedMost && (
                      <p style={{ fontSize: 13, color: '#bbb', marginBottom: 6 }}>
                        Liked most: {f.likedMost}
                      </p>
                    )}

                    {f.improvements && (
                      <p style={{ fontSize: 13, color: '#999', marginBottom: 6 }}>
                        Improvements: {f.improvements}
                      </p>
                    )}

                    {f.suggestions && (
                      <p
                        style={{
                          fontSize: 13,
                          color: '#888',
                          fontStyle: 'italic',
                        }}
                      >
                        "{f.suggestions}"
                      </p>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ================= USER FORM MODAL ================= */}

      <AnimatePresence>
        {showUserForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              padding: 20,
            }}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              style={{
                background: '#111',
                borderRadius: 20,
                padding: 32,
                maxWidth: 480,
                width: '100%',
                border: '1px solid #222',
                maxHeight: '80vh',
                overflowY: 'auto',
              }}
            >
              <h2
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  marginBottom: 24,
                  color: '#fff',
                }}
              >
                {editUser
                  ? 'Edit User'
                  : 'Create New User'}
              </h2>

              <form onSubmit={handleUserSubmit}>
                {[
                  {
                    label: 'Full Name *',
                    key: 'name',
                    type: 'text',
                  },
                  {
                    label: 'Email *',
                    key: 'email',
                    type: 'email',
                  },
                  {
                    label: editUser
                      ? 'New Password (leave blank to keep)'
                      : 'Password *',
                    key: 'password',
                    type: 'password',
                  },
                  {
                    label: 'Department *',
                    key: 'department',
                    type: 'text',
                  },
                  {
                    label: 'University ID *',
                    key: 'universityId',
                    type: 'text',
                  },
                  {
                    label: 'Phone *',
                    key: 'phone',
                    type: 'tel',
                  },
                ].map((field) => (
                  <div
                    key={field.key}
                    style={{
                      marginBottom: 14,
                    }}
                  >
                    <label
                      style={labelStyle}
                    >
                      {field.label}
                    </label>

                    <input
                      type={field.type}
                      value={
                        userForm[field.key]
                      }
                      onChange={(e) =>
                        setUserForm({
                          ...userForm,
                          [field.key]:
                            e.target.value,
                        })
                      }
                      required={
                        field.label.includes(
                          '*'
                        ) && !editUser
                      }
                      style={inputStyle}
                    />
                  </div>
                ))}

                <div
                  style={{
                    marginBottom: 20,
                  }}
                >
                  <label
                    style={labelStyle}
                  >
                    Role *
                  </label>

                  <select
                    value={userForm.role}
                    onChange={(e) =>
                      setUserForm({
                        ...userForm,
                        role: e.target.value,
                      })
                    }
                    style={selectStyle}
                  >
                    {[
                      'student',
                      'organizer',
                      'admin',
                    ].map((role) => (
                      <option
                        key={role}
                        value={role}
                      >
                        {role}
                      </option>
                    ))}
                  </select>
                </div>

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
                    type="submit"
                    style={{
                      flex: 1,
                      padding: '12px',
                      background:
                        'linear-gradient(135deg, #ef4444, #dc2626)',
                      border: 'none',
                      color: '#fff',
                      borderRadius: 8,
                      cursor: 'pointer',
                      fontSize: 14,
                      fontWeight: 600,
                    }}
                  >
                    {editUser
                      ? 'Update User'
                      : 'Create User'}
                  </motion.button>

                  <motion.button
                    whileHover={{
                      scale: 1.02,
                    }}
                    type="button"
                    onClick={() => {
                      setShowUserForm(false);
                      setEditUser(null);
                    }}
                    style={{
                      padding:
                        '12px 20px',
                      background:
                        'transparent',
                      border:
                        '1px solid #333',
                      color: '#888',
                      borderRadius: 8,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= ACHIEVEMENT REJECTION MODAL ================= */}

      <AnimatePresence>
        {rejectingAchievement && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.75)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              padding: 20,
            }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              style={{
                background: '#111',
                border: '1px solid #222',
                borderRadius: 16,
                padding: 24,
                width: '100%',
                maxWidth: 440,
              }}
            >
              <h2 style={{ color: '#fff', fontSize: 18, marginBottom: 8 }}>
                Reject Achievement
              </h2>
              <p style={{ color: '#888', fontSize: 13, marginBottom: 16 }}>
                Provide a reason for rejecting{' '}
                <strong style={{ color: '#fff' }}>
                  {rejectingAchievement.eventName || 'this achievement'}
                </strong>
                .
              </p>
              <textarea
                rows={4}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g., Proof link is inaccessible or does not match event details"
                style={{
                  ...inputStyle,
                  width: '100%',
                  resize: 'vertical',
                  marginBottom: 16,
                }}
              />
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => {
                    setRejectingAchievement(null);
                    setRejectionReason('');
                  }}
                  style={{
                    padding: '10px 16px',
                    borderRadius: 8,
                    border: '1px solid #333',
                    background: 'transparent',
                    color: '#aaa',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() =>
                    verifyAchievement(
                      rejectingAchievement._id,
                      'rejected',
                      rejectionReason
                    )
                  }
                  style={{
                    padding: '10px 16px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#ef4444',
                    color: '#fff',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Confirm Rejection
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* =========================================================
   SMALL REUSABLE COMPONENTS
   ========================================================= */

function OverviewCard({
  title,
  value,
  icon,
  description,
  onClick,
}) {
  return (
    <motion.button
      whileHover={{ y: -3 }}
      onClick={onClick}
      style={{
        textAlign: 'left',
        background: '#111',
        border: '1px solid #1a1a1a',
        borderRadius: 14,
        padding: 18,
        cursor: 'pointer',
        color: '#fff',
      }}
    >
      <div style={{ fontSize: 25 }}>
        {icon}
      </div>

      <div
        style={{
          fontSize: 24,
          fontWeight: 700,
          marginTop: 8,
        }}
      >
        {value}
      </div>

      <div
        style={{
          fontSize: 14,
          fontWeight: 600,
          marginTop: 3,
        }}
      >
        {title}
      </div>

      <div
        style={{
          fontSize: 11,
          color: '#666',
          marginTop: 6,
          lineHeight: 1.5,
        }}
      >
        {description}
      </div>
    </motion.button>
  );
}

function EventAdminCard({
  event,
  onApprove,
  onReject,
  onDelete,
}) {
  const [showDetails, setShowDetails] = useState(false);

  const statusColor = {
    pending: '#f59e0b',
    approved: '#22c55e',
    rejected: '#ef4444',
    cancelled: '#888',

    Draft: '#888',
    'Pending Approval': '#f59e0b',
    Published: '#22c55e',
    Completed: '#8b5cf6',
    Rejected: '#ef4444',
  };

  const color = statusColor[event.status] || '#888';

  // Support both current database and older frontend fields
  const totalSeats = Number(
    event.capacity ?? event.capacityLimit ?? 0
  );

  const availableSeats = Number(
    event.vacancies ?? 0
  );

  const registeredStudents = Math.max(
    0,
    totalSeats - availableSeats
  );

  const eventDate =
    event.date ?? event.startDateTime;

  const organizerName =
    event.organizer?.name ||
    event.organizerName ||
    'Unknown organizer';

  const organization =
    event.organization ||
    event.organizerClub ||
    event.organizerName ||
    'Not specified';

  const eventType =
    event.eventType ||
    event.category ||
    'Event';

  const formatValue = (value) =>
    value || 'Not specified';

  const formatDateTime = (value) => {
    if (!value) return 'Not specified';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return 'Not specified';
    }

    return date.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  return (
    <>
      <motion.div
        whileHover={{ y: -2 }}
        style={{
          background: '#111',
          borderRadius: 16,
          padding: 20,
          border: '1px solid #1a1a1a',
        }}
      >
        {/* EVENT HEADER */}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 20,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: 1, minWidth: 200 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flexWrap: 'wrap',
                marginBottom: 8,
              }}
            >
              <h3
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  color: '#fff',
                }}
              >
                {event.title}
              </h3>

              <span
                style={{
                  padding: '3px 10px',
                  background: `${color}22`,
                  color,
                  borderRadius: 20,
                  fontSize: 11,
                }}
              >
                {event.status}
              </span>

              <span
                style={{
                  padding: '3px 10px',
                  background: '#1a1a3a',
                  color: '#3b82f6',
                  borderRadius: 20,
                  fontSize: 11,
                }}
              >
                {eventType}
              </span>
            </div>

            <p
              style={{
                fontSize: 12,
                color: '#888',
                lineHeight: 1.7,
              }}
            >
              Organizer: {organizerName}
              {' • '}
              {registeredStudents}/{totalSeats} registered
              {' • '}
              {formatDateTime(eventDate)}
            </p>

            <p
              style={{
                fontSize: 12,
                color: '#22c55e',
                marginTop: 6,
              }}
            >
              Available Seats: {availableSeats}
            </p>

            {/* CREDIT BADGES */}

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 7,
                marginTop: 12,
              }}
            >
              {Number(event.ueCredits) > 0 && (
                <ClassificationBadge>
                  UE {event.ueCredits}
                </ClassificationBadge>
              )}

              {Number(event.eeCredits) > 0 && (
                <ClassificationBadge>
                  EE {event.eeCredits}
                </ClassificationBadge>
              )}

              {event.certificateGroup &&
                event.certificateGroup !== 'None' && (
                  <ClassificationBadge>
                    📜 {event.certificateGroup}
                  </ClassificationBadge>
                )}

              {organization && (
                <ClassificationBadge>
                  🏛️ {organization}
                </ClassificationBadge>
              )}
            </div>
          </div>

          {/* ACTION BUTTONS */}

          <div
            style={{
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <SmallButton
              color="#60a5fa"
              bg="#1a1a3a"
              onClick={() => setShowDetails(true)}
            >
              👁 View Details
            </SmallButton>

            {event.status === 'Pending Approval' && (
              <>
                <SmallButton
                  color="#22c55e"
                  bg="#1a3a1a"
                  onClick={() => onApprove(event._id)}
                >
                  ✅ Approve
                </SmallButton>

                <SmallButton
                  color="#ef4444"
                  bg="#3a1a1a"
                  onClick={() => onReject(event._id)}
                >
                  ❌ Reject
                </SmallButton>
              </>
            )}

            <SmallButton
              color="#ef4444"
              bg="#3a1a1a"
              onClick={() => onDelete(event._id)}
            >
              🗑️ Delete
            </SmallButton>
          </div>
        </div>
      </motion.div>

      {/* EVENT DETAILS MODAL */}

      {showDetails && (
        <div
          onClick={() => setShowDetails(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.8)',
            zIndex: 9999,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#111',
              border: '1px solid #333',
              borderRadius: 16,
              width: '100%',
              maxWidth: 700,
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: 24,
            }}
          >
            {/* MODAL HEADER */}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 16,
                alignItems: 'center',
                marginBottom: 20,
              }}
            >
              <h2
                style={{
                  fontSize: 22,
                  color: '#fff',
                }}
              >
                Event Details
              </h2>

              <button
                onClick={() => setShowDetails(false)}
                style={{
                  background: '#222',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  padding: '8px 12px',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>

            {/* DESCRIPTION */}

            <h3
              style={{
                color: '#60a5fa',
                fontSize: 18,
                marginBottom: 10,
              }}
            >
              {event.title}
            </h3>

            <p
              style={{
                color: '#aaa',
                fontSize: 13,
                lineHeight: 1.7,
                marginBottom: 20,
                whiteSpace: 'pre-wrap',
              }}
            >
              {formatValue(event.description)}
            </p>

            {/* EVENT INFORMATION */}

            <h4 style={{ color: '#fff', marginBottom: 10 }}>
              General Information
            </h4>

            <DetailRow
              label="Event Type"
              value={eventType}
            />

            <DetailRow
              label="Organizer"
              value={organizerName}
            />

            <DetailRow
              label="Organization"
              value={organization}
            />

            <DetailRow
              label="Event Date"
              value={formatDateTime(eventDate)}
            />

            <DetailRow
              label="Venue"
              value={formatValue(event.venue)}
            />

            <DetailRow
              label="Registration Deadline"
              value={formatDateTime(event.registrationDeadline)}
            />

            {/* REGISTRATION */}

            <h4
              style={{
                color: '#fff',
                marginTop: 24,
                marginBottom: 10,
              }}
            >
              Registration Information
            </h4>

            <DetailRow
              label="Total Seats"
              value={totalSeats}
            />

            <DetailRow
              label="Registered Students"
              value={registeredStudents}
            />

            <DetailRow
              label="Available Seats"
              value={availableSeats}
            />

            <DetailRow
              label="Registration Fee"
              value={`₹${Number(event.fee ?? event.registrationFee ?? 0)}`}
            />

            <DetailRow
              label="Payment Required"
              value={
                event.paymentRequired ? 'Yes' : 'No'
              }
            />

            {/* CREDITS */}

            <h4
              style={{
                color: '#fff',
                marginTop: 24,
                marginBottom: 10,
              }}
            >
              Academic Classification
            </h4>

            <DetailRow
              label="UE Credits"
              value={event.ueCredits ?? 0}
            />

            <DetailRow
              label="EE Credits"
              value={event.eeCredits ?? 0}
            />

            <DetailRow
              label="Certificate Group"
              value={event.certificateGroup || 'None'}
            />

            {/* ADDITIONAL INFORMATION */}

            <h4
              style={{
                color: '#fff',
                marginTop: 24,
                marginBottom: 10,
              }}
            >
              Additional Information
            </h4>

            <DetailRow
              label="Eligibility"
              value={formatValue(event.eligibility)}
            />

            <DetailRow
              label="Contact"
              value={formatValue(event.contact)}
            />

            {/* RESOURCES */}

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                marginTop: 24,
              }}
            >
              {event.brochureUrl && (
                <a
                  href={event.brochureUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: '#60a5fa',
                    fontSize: 13,
                  }}
                >
                  📄 View Brochure
                </a>
              )}

              {event.rulesUrl && (
                <a
                  href={event.rulesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: '#60a5fa',
                    fontSize: 13,
                  }}
                >
                  📋 View Rules
                </a>
              )}
            </div>

            {/* CLOSE */}

            <button
              onClick={() => setShowDetails(false)}
              style={{
                width: '100%',
                marginTop: 24,
                padding: 12,
                background: '#222',
                color: '#fff',
                border: '1px solid #333',
                borderRadius: 8,
                cursor: 'pointer',
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function RoleBadge({ role }) {
  const styles = {
    admin: {
      color: '#ef4444',
      bg: '#3a1a1a',
    },
    organizer: {
      color: '#f59e0b',
      bg: '#3a2a1a',
    },
    student: {
      color: '#3b82f6',
      bg: '#1a1a3a',
    },
  };

  const style =
    styles[role] || styles.student;

  return (
    <span
      style={{
        padding: '3px 10px',
        background: style.bg,
        color: style.color,
        borderRadius: 20,
        fontSize: 11,
        textTransform: 'capitalize',
      }}
    >
      {role || 'student'}
    </span>
  );
}

function ClassificationBadge({
  children,
}) {
  return (
    <span
      style={{
        padding: '4px 9px',
        background: '#17172b',
        color: '#a5b4fc',
        border:
          '1px solid #30305a',
        borderRadius: 20,
        fontSize: 10,
      }}
    >
      {children}
    </span>
  );
}

function SmallButton({
  children,
  color,
  bg,
  onClick,
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      onClick={onClick}
      style={{
        padding: '6px 10px',
        background: bg,
        border: 'none',
        color,
        borderRadius: 6,
        cursor: 'pointer',
        fontSize: 11,
      }}
    >
      {children}
    </motion.button>
  );
}

function PolicyStat({ label, value }) {
  return (
    <div>
      <div
        style={{
          color: '#666',
          fontSize: 10,
        }}
      >
        {label}
      </div>

      <div
        style={{
          color: '#fff',
          fontSize: 18,
          fontWeight: 700,
          marginTop: 3,
        }}
      >
        {value}
      </div>
    </div>
  );
}

function EmptyState({ icon, text }) {
  return (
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
        {icon}
      </div>

      <p>{text}</p>
    </div>
  );
}

function formatDate(value) {
  if (!value) return '-';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '-';
  }

  return date.toLocaleDateString('en-IN');
}

const inputStyle = {
  width: '100%',
  padding: '12px 16px',
  background: '#111',
  border: '1px solid #222',
  borderRadius: 8,
  color: '#fff',
  fontSize: 14,
  outline: 'none',
  marginBottom: 20,
  boxSizing: 'border-box',
};

const selectStyle = {
  width: '100%',
  padding: '12px 16px',
  background: '#111',
  border: '1px solid #222',
  borderRadius: 8,
  color: '#fff',
  fontSize: 14,
  outline: 'none',
  boxSizing: 'border-box',
};

const labelStyle = {
  display: 'block',
  color: '#888',
  fontSize: 13,
  marginBottom: 6,
};

const tableHeaderStyle = {
  padding: '14px 16px',
  textAlign: 'left',
  fontSize: 12,
  color: '#888',
  fontWeight: 600,
};

const tableCellStyle = {
  padding: '12px 16px',
  fontSize: 13,
  color: '#fff',
};

function DetailRow({ label, value }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '150px minmax(0, 1fr)',
        gap: 12,
        padding: '10px 0',
        borderBottom: '1px solid #222',
      }}
    >
      <span
        style={{
          color: '#888',
          fontSize: 12,
        }}
      >
        {label}
      </span>

      <span
        style={{
          color: '#eee',
          fontSize: 13,
          wordBreak: 'break-word',
        }}
      >
        {value}
      </span>
    </div>
  );
}