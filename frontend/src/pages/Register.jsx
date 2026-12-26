import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

import api from '../lib/api';
import logo from '../assets/unievent-logo.png';

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student',
    universityId: '',
    department: '',
    phone: '',
    organization: '',
    designation: '',
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (form.password.length < 6) {
      toast.error('Password must contain at least 6 characters');
      return;
    }

    if (form.role === 'organizer' && !form.organization.trim()) {
      toast.error('Please enter your club or organization name');
      return;
    }

    setLoading(true);

    try {
      const res = await api.post('/auth/register', form);

      const role = res.data.user.role;

      // ORGANIZER
      // Organizer accounts must wait for admin approval.
      if (role === 'organizer') {
        toast.success(
          'Registration successful. Your organizer account is awaiting admin approval.'
        );

        navigate('/login');
      }

      // STUDENT
      // Students are automatically approved and logged in.
      else {
        localStorage.setItem('token', res.data.token);

        localStorage.setItem(
          'user',
          JSON.stringify(res.data.user)
        );

        toast.success('Account created successfully!');

        navigate('/student');
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          'Registration failed'
      );
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    {
      label: 'Full Name *',
      name: 'name',
      type: 'text',
      placeholder: 'Your full name',
      required: true,
    },
    {
      label: 'Email Address *',
      name: 'email',
      type: 'email',
      placeholder: 'name@university.edu',
      required: true,
    },
    {
      label: 'University ID',
      name: 'universityId',
      type: 'text',
      placeholder: '24BCE1234',
      required: false,
    },
    {
      label: 'Department',
      name: 'department',
      type: 'text',
      placeholder: 'Computer Science and Engineering',
      required: false,
    },
    {
      label: 'Phone Number',
      name: 'phone',
      type: 'tel',
      placeholder: '+91 9999999999',
      required: false,
    },
  ];

  return (
    <div
      style={{
        minHeight: '100vh',
        background:
          'radial-gradient(circle at top, #101b3a 0%, #0a0a0a 45%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 20px',
      }}
    >
      <motion.div
        initial={{
          opacity: 0,
          y: 30,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration: 0.45,
        }}
        style={{
          width: '100%',
          maxWidth: 500,
          padding: 40,
          background: '#111',
          borderRadius: 20,
          border: '1px solid #1a1a1a',
          boxShadow:
            '0 20px 60px rgba(0,0,0,0.4)',
        }}
      >
        {/* HEADER */}

        <div
          style={{
            textAlign: 'center',
            marginBottom: 32,
          }}
        >
          <img
            src={logo}
            alt="UniEvent Hub"
            style={{
              width: 60,
              height: 60,
              objectFit: 'contain',
              marginBottom: 10,
            }}
          />

          <h2
            style={{
              fontSize: 23,
              fontWeight: 700,
              color: '#fff',
              margin: 0,
            }}
          >
            Create Account
          </h2>

          <p
            style={{
              color: '#888',
              fontSize: 14,
              marginTop: 6,
            }}
          >
            Join UniEvent Hub
          </p>

          <p
            style={{
              color: '#555',
              fontSize: 12,
              marginTop: 5,
            }}
          >
            One Campus. Every Event.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* ROLE SELECTION */}

          <div
            style={{
              marginBottom: 22,
            }}
          >
            <label
              style={{
                display: 'block',
                color: '#888',
                fontSize: 13,
                marginBottom: 8,
              }}
            >
              I am a *
            </label>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(2, 1fr)',
                gap: 8,
              }}
            >
              {['student', 'organizer'].map(
                (role) => (
                  <motion.button
                    key={role}
                    type="button"
                    whileHover={{
                      scale: 1.02,
                    }}
                    whileTap={{
                      scale: 0.98,
                    }}
                    onClick={() =>
                      setForm({
                        ...form,
                        role,
                      })
                    }
                    style={{
                      padding: '11px',
                      background:
                        form.role === role
                          ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)'
                          : '#1a1a1a',
                      border:
                        form.role === role
                          ? 'none'
                          : '1px solid #222',
                      color: '#fff',
                      borderRadius: 8,
                      cursor: 'pointer',
                      fontSize: 13,
                      fontWeight:
                        form.role === role
                          ? 600
                          : 400,
                    }}
                  >
                    {role === 'student'
                      ? '🎓 Student'
                      : '🏛️ Organizer'}
                  </motion.button>
                )
              )}
            </div>
          </div>

          {/* BASIC INFORMATION */}

          {fields.map((field) => (
            <div
              key={field.name}
              style={{
                marginBottom: 14,
              }}
            >
              <label
                style={{
                  display: 'block',
                  color: '#888',
                  fontSize: 13,
                  marginBottom: 6,
                }}
              >
                {field.label}
              </label>

              <input
                type={field.type}
                name={field.name}
                placeholder={field.placeholder}
                value={form[field.name]}
                onChange={handleChange}
                required={field.required}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  background: '#1a1a1a',
                  border: '1px solid #222',
                  borderRadius: 8,
                  color: '#fff',
                  fontSize: 14,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          ))}

          {/* ORGANIZER INFORMATION */}

          {form.role === 'organizer' && (
            <motion.div
              initial={{
                opacity: 0,
                height: 0,
              }}
              animate={{
                opacity: 1,
                height: 'auto',
              }}
              style={{
                padding: 16,
                marginTop: 4,
                marginBottom: 18,
                background: '#141426',
                border:
                  '1px solid #292950',
                borderRadius: 12,
              }}
            >
              <div
                style={{
                  color: '#a5b4fc',
                  fontSize: 12,
                  fontWeight: 600,
                  marginBottom: 12,
                }}
              >
                🏛️ Organizer / Club Details
              </div>

              <div
                style={{
                  marginBottom: 14,
                }}
              >
                <label
                  style={{
                    display: 'block',
                    color: '#888',
                    fontSize: 13,
                    marginBottom: 6,
                  }}
                >
                  Club / Organization Name *
                </label>

                <input
                  type="text"
                  name="organization"
                  placeholder="Example: Coding Club"
                  value={form.organization}
                  onChange={handleChange}
                  required
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    background: '#1a1a1a',
                    border: '1px solid #222',
                    borderRadius: 8,
                    color: '#fff',
                    fontSize: 14,
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    color: '#888',
                    fontSize: 13,
                    marginBottom: 6,
                  }}
                >
                  Designation
                </label>

                <input
                  type="text"
                  name="designation"
                  placeholder="Example: Club Secretary"
                  value={form.designation}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    background: '#1a1a1a',
                    border: '1px solid #222',
                    borderRadius: 8,
                    color: '#fff',
                    fontSize: 14,
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </motion.div>
          )}

          {/* PASSWORD */}

          <div
            style={{
              marginBottom: 14,
            }}
          >
            <label
              style={{
                display: 'block',
                color: '#888',
                fontSize: 13,
                marginBottom: 6,
              }}
            >
              Password *
            </label>

            <input
              type="password"
              name="password"
              placeholder="Enter password"
              value={form.password}
              onChange={handleChange}
              required
              minLength={6}
              autoComplete="new-password"
              style={{
                width: '100%',
                padding: '12px 16px',
                background: '#1a1a1a',
                border: '1px solid #222',
                borderRadius: 8,
                color: '#fff',
                fontSize: 14,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* CONFIRM PASSWORD */}

          <div
            style={{
              marginBottom: 22,
            }}
          >
            <label
              style={{
                display: 'block',
                color: '#888',
                fontSize: 13,
                marginBottom: 6,
              }}
            >
              Confirm Password *
            </label>

            <input
              type="password"
              name="confirmPassword"
              placeholder="Confirm password"
              value={form.confirmPassword}
              onChange={handleChange}
              required
              minLength={6}
              autoComplete="new-password"
              style={{
                width: '100%',
                padding: '12px 16px',
                background: '#1a1a1a',
                border: '1px solid #222',
                borderRadius: 8,
                color: '#fff',
                fontSize: 14,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* ROLE INFORMATION */}

          <div
            style={{
              padding: 12,
              marginBottom: 18,
              background: '#10141f',
              border:
                '1px solid #1e293b',
              borderRadius: 8,
            }}
          >
            <p
              style={{
                margin: 0,
                color: '#64748b',
                fontSize: 11,
                lineHeight: 1.5,
              }}
            >
              {form.role === 'student'
                ? '🎓 Students can discover events, register for events, track their UE/EE credits, certificates and achievements.'
                : '🏛️ Organizers can create and manage their club events, registrations, event details and payment information.'}
            </p>
          </div>

          {/* CREATE ACCOUNT */}

          <motion.button
            whileHover={{
              scale: 1.02,
            }}
            whileTap={{
              scale: 0.98,
            }}
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '14px',
              background:
                'linear-gradient(135deg, #3b82f6, #8b5cf6)',
              border: 'none',
              color: '#fff',
              borderRadius: 10,
              cursor: loading
                ? 'not-allowed'
                : 'pointer',
              fontSize: 16,
              fontWeight: 600,
              opacity: loading ? 0.65 : 1,
            }}
          >
            {loading
              ? 'Creating Account...'
              : 'Create Account'}
          </motion.button>
        </form>

        {/* LOGIN */}

        <p
          style={{
            textAlign: 'center',
            color: '#888',
            fontSize: 14,
            marginTop: 24,
          }}
        >
          Already have an account?{' '}
          <Link
            to="/login"
            style={{
              color: '#3b82f6',
              textDecoration: 'none',
            }}
          >
            Sign in
          </Link>
        </p>

        {/* HOME */}

        <p
          style={{
            textAlign: 'center',
            color: '#666',
            fontSize: 12,
            marginTop: 12,
          }}
        >
          <Link
            to="/"
            style={{
              color: '#666',
              textDecoration: 'none',
            }}
          >
            ← Back to Home
          </Link>
        </p>
      </motion.div>
    </div>
  );
}