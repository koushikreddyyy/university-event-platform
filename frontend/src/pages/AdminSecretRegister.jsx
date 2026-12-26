import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

import api from '../lib/api';
import logo from '../assets/unievent-logo.png';

export default function AdminSecretRegister() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    universityId: '',
    department: '',
    phone: '',
    password: '',
    confirmPassword: '',
    adminSecret: '',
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

    setLoading(true);

    try {
      const res = await api.post('/admin/register', {
        name: form.name,
        email: form.email,
        universityId: form.universityId,
        department: form.department,
        phone: form.phone,
        password: form.password,
        adminSecret: form.adminSecret,
      });

      toast.success('Admin account created successfully!');

      // Do not automatically store a token.
      // The admin should log in normally after creation.
      navigate('/login');
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          'Admin registration failed'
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
      placeholder: 'Admin Name',
    },
    {
      label: 'Email Address *',
      name: 'email',
      type: 'email',
      placeholder: 'admin@university.edu',
    },
    {
      label: 'University ID *',
      name: 'universityId',
      type: 'text',
      placeholder: 'Admin ID',
    },
    {
      label: 'Department *',
      name: 'department',
      type: 'text',
      placeholder: 'CSE',
    },
    {
      label: 'Phone Number *',
      name: 'phone',
      type: 'tel',
      placeholder: 'Phone number',
    },
    {
      label: 'Password *',
      name: 'password',
      type: 'password',
      placeholder: 'Enter password',
    },
    {
      label: 'Confirm Password *',
      name: 'confirmPassword',
      type: 'password',
      placeholder: 'Confirm password',
    },
    {
      label: 'Administrator Secret *',
      name: 'adminSecret',
      type: 'password',
      placeholder: 'Enter administrator secret',
    },
  ];

  return (
    <div
      style={{
        minHeight: '100vh',
        background:
          'radial-gradient(circle at top, #241010 0%, #0a0a0a 45%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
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
          maxWidth: 440,
          padding: 40,
          background: '#111',
          borderRadius: 20,
          border: '1px solid #dc2626',
          boxShadow:
            '0 20px 60px rgba(0,0,0,0.45)',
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
              width: 58,
              height: 58,
              objectFit: 'contain',
              marginBottom: 12,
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
            Admin Registration
          </h2>

          <p
            style={{
              color: '#ef4444',
              fontSize: 13,
              marginTop: 6,
              fontWeight: 600,
            }}
          >
            Restricted Access Only
          </p>

          <p
            style={{
              color: '#666',
              fontSize: 12,
              marginTop: 8,
              lineHeight: 1.5,
            }}
          >
            Create the initial administrator account
            using the authorized registration secret.
          </p>
        </div>

        {/* FORM */}

        <form onSubmit={handleSubmit}>
          {fields.map((field) => (
            <div
              key={field.name}
              style={{
                marginBottom: 16,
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
                required
                autoComplete={
                  field.name === 'password' ||
                  field.name === 'confirmPassword'
                    ? 'new-password'
                    : 'off'
                }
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

          {/* SECURITY NOTICE */}

          <div
            style={{
              padding: 12,
              marginBottom: 18,
              background: '#2a1717',
              border:
                '1px solid rgba(239,68,68,0.25)',
              borderRadius: 8,
            }}
          >
            <div
              style={{
                color: '#ef4444',
                fontSize: 12,
                fontWeight: 600,
                marginBottom: 4,
              }}
            >
              🔐 Authorized Access
            </div>

            <p
              style={{
                color: '#777',
                fontSize: 11,
                lineHeight: 1.5,
                margin: 0,
              }}
            >
              The administrator secret is verified
              securely on the backend. Do not share
              it publicly or commit it to GitHub.
            </p>
          </div>

          {/* SUBMIT */}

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
                'linear-gradient(135deg, #dc2626, #991b1b)',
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
              ? 'Creating Admin Account...'
              : 'Create Admin Account'}
          </motion.button>
        </form>

        {/* BACK TO LOGIN */}

        <p
          style={{
            textAlign: 'center',
            color: '#666',
            fontSize: 12,
            marginTop: 24,
          }}
        >
          <Link
            to="/login"
            style={{
              color: '#888',
              textDecoration: 'none',
            }}
          >
            ← Back to Login
          </Link>
        </p>
      </motion.div>
    </div>
  );
}