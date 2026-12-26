import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../lib/api';
import logo from '../assets/unievent-logo.png';


// ============================================================
// EVENT IMAGES
// ============================================================

const eventImages = {
  Technical: [
    'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800',
    'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800',
  ],

  Hackathon: [
    'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800',
    'https://images.unsplash.com/photo-1556761175-b413da4baf72?w=800',
  ],

  Cultural: [
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800',
    'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800',
  ],

  Sports: [
    'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800',
    'https://images.unsplash.com/photo-1542652694-40abf526446e?w=800',
  ],

  Workshop: [
    'https://images.unsplash.com/photo-1552664730-d307ca884978?w=800',
    'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800',
  ],

  Seminar: [
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800',
  ],

  Webinar: [
    'https://images.unsplash.com/photo-1588196749597-9ff075ee6b5b?w=800',
  ],

  Competition: [
    'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=800',
  ],

  'Guest Lecture': [
    'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=800',
  ],

  'Club Activity': [
    'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800',
  ],

  Conference: [
    'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800',
  ],

  Training: [
    'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800',
  ],

  Academic: [
    'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800',
  ],
};


// ============================================================
// EVENT TYPES
// ============================================================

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
];


// ============================================================
// FLOATING HERO TAGS
// ============================================================

const floatingTags = [
  {
    label: '🎭 Cultural Events',
    color: '#ec4899',
    delay: 0,
    side: 'left',
    top: '25%',
  },
  {
    label: '💻 Tech Events',
    color: '#3b82f6',
    delay: 1,
    side: 'right',
    top: '30%',
  },
  {
    label: '🏆 Competitions',
    color: '#22c55e',
    delay: 2,
    side: 'left',
    top: '55%',
  },
  {
    label: '🎓 UE / EE Credits',
    color: '#8b5cf6',
    delay: 0.5,
    side: 'right',
    top: '55%',
  },
  {
    label: '📜 Certificates',
    color: '#f59e0b',
    delay: 1.5,
    side: 'left',
    top: '70%',
  },
  {
    label: '🏫 Club Activities',
    color: '#06b6d4',
    delay: 2.5,
    side: 'right',
    top: '70%',
  },
];


// ============================================================
// EVENT CARD
// ============================================================

const EventCard = ({ event, navigate }) => {
  const [imgIndex, setImgIndex] = useState(0);

  const category = event.category || event.eventType || 'Technical';

  const images =
    eventImages[category] || eventImages.Technical;

  useEffect(() => {
    const interval = setInterval(() => {
      setImgIndex((index) => (index + 1) % images.length);
    }, 2500);

    return () => clearInterval(interval);
  }, [images.length]);

  const startDate =
    event.startDateTime ||
    event.date ||
    new Date().toISOString();

  const capacity =
    event.capacityLimit ||
    event.capacity ||
    event.seats ||
    0;

  const registrations =
    event.registrationCount ||
    event.registered ||
    0;

  const seatsLeft = Math.max(
    capacity - registrations,
    0
  );

  const ueCredits =
    event.ueCredits ||
    event.ue ||
    0;

  const eeCredits =
    event.eeCredits ||
    event.ee ||
    0;

  const certificateGroup =
    event.certificateGroup ||
    event.certificate ||
    'None';

  return (
    <motion.div
      whileHover={{
        scale: 1.03,
        y: -8,
      }}
      initial={{
        opacity: 0,
        y: 30,
      }}
      whileInView={{
        opacity: 1,
        y: 0,
      }}
      viewport={{
        once: true,
      }}
      transition={{
        duration: 0.4,
      }}
      onClick={() =>
        navigate(`/events/${event._id || event.id}`)
      }
      style={{
        background: '#111',
        borderRadius: 16,
        overflow: 'hidden',
        cursor: 'pointer',
        border: '1px solid #222',
        transition: 'border-color 0.3s',
      }}
    >
      {/* Image */}
      <div
        style={{
          height: 190,
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <motion.img
          src={images[imgIndex]}
          alt={event.title || 'University event'}
          animate={{
            opacity: [0.4, 1],
          }}
          transition={{
            duration: 0.5,
          }}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />

        {/* Category */}
        <div
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            background: '#3b82f6',
            padding: '5px 12px',
            borderRadius: 20,
            fontSize: 11,
            fontWeight: 600,
            color: '#fff',
          }}
        >
          {category}
        </div>
      </div>


      {/* Content */}
      <div
        style={{
          padding: 18,
        }}
      >
        <h3
          style={{
            fontSize: 17,
            marginBottom: 10,
            color: '#fff',
            lineHeight: 1.35,
          }}
        >
          {event.title || 'University Event'}
        </h3>

        <p
          style={{
            fontSize: 13,
            color: '#888',
            marginBottom: 7,
          }}
        >
          📅{' '}
          {new Date(startDate).toLocaleDateString(
            'en-IN',
            {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            }
          )}
        </p>

        <p
          style={{
            fontSize: 13,
            color: '#666',
            marginBottom: 10,
          }}
        >
          📍{' '}
          {event.venueName ||
            event.venue ||
            'University Campus'}
        </p>


        {/* Credit information */}
        <div
          style={{
            display: 'flex',
            gap: 6,
            flexWrap: 'wrap',
            marginBottom: 12,
          }}
        >
          {ueCredits > 0 && (
            <span
              style={{
                background: '#3b82f622',
                color: '#60a5fa',
                padding: '4px 8px',
                borderRadius: 12,
                fontSize: 10,
              }}
            >
              🎓 {ueCredits} UE
            </span>
          )}

          {eeCredits > 0 && (
            <span
              style={{
                background: '#8b5cf622',
                color: '#a78bfa',
                padding: '4px 8px',
                borderRadius: 12,
                fontSize: 10,
              }}
            >
              🎯 {eeCredits} EE
            </span>
          )}

          {certificateGroup !== 'None' && (
            <span
              style={{
                background: '#f59e0b22',
                color: '#fbbf24',
                padding: '4px 8px',
                borderRadius: 12,
                fontSize: 10,
              }}
            >
              📜 {certificateGroup}
            </span>
          )}
        </div>


        {/* Bottom information */}
        <div
          style={{
            borderTop: '1px solid #222',
            paddingTop: 12,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontSize: 11,
              color:
                seatsLeft > 0
                  ? '#22c55e'
                  : '#ef4444',
            }}
          >
            {seatsLeft > 0
              ? `🟢 ${seatsLeft} seats left`
              : '🔴 Event Full'}
          </span>

          <span
            style={{
              fontSize: 11,
              color: '#3b82f6',
            }}
          >
            View Event →
          </span>
        </div>
      </div>
    </motion.div>
  );
};


// ============================================================
// PARTICLES BACKGROUND
// ============================================================

const ParticlesBackground = ({ mousePos }) => {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const animationRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resizeCanvas();


    // Create particles
    particlesRef.current = Array.from(
      { length: 80 },
      () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        radius: Math.random() * 2 + 0.5,

        color: [
          '#3b82f6',
          '#8b5cf6',
          '#ec4899',
          '#06b6d4',
        ][Math.floor(Math.random() * 4)],

        speedX:
          (Math.random() - 0.5) * 0.4,

        speedY:
          (Math.random() - 0.5) * 0.4,

        opacity:
          Math.random() * 0.6 + 0.2,
      })
    );


    const animate = () => {
      ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
      );

      const particles =
        particlesRef.current;


      // Connect nearby particles
      for (let i = 0; i < particles.length; i++) {
        for (
          let j = i + 1;
          j < particles.length;
          j++
        ) {
          const dx =
            particles[i].x -
            particles[j].x;

          const dy =
            particles[i].y -
            particles[j].y;

          const distance = Math.sqrt(
            dx * dx + dy * dy
          );

          if (distance < 120) {
            ctx.beginPath();

            ctx.strokeStyle = `rgba(59,130,246,${
              0.1 * (1 - distance / 120)
            })`;

            ctx.lineWidth = 0.5;

            ctx.moveTo(
              particles[i].x,
              particles[i].y
            );

            ctx.lineTo(
              particles[j].x,
              particles[j].y
            );

            ctx.stroke();
          }
        }
      }


      // Draw particles
      particles.forEach((particle) => {
        if (mousePos.current) {
          const dx =
            mousePos.current.x -
            particle.x;

          const dy =
            mousePos.current.y -
            particle.y;

          const distance = Math.sqrt(
            dx * dx + dy * dy
          );

          if (distance < 150) {
            particle.x += dx * 0.003;
            particle.y += dy * 0.003;
          }
        }


        particle.x += particle.speedX;
        particle.y += particle.speedY;


        if (
          particle.x < 0 ||
          particle.x > canvas.width
        ) {
          particle.speedX *= -1;
        }

        if (
          particle.y < 0 ||
          particle.y > canvas.height
        ) {
          particle.speedY *= -1;
        }


        ctx.beginPath();

        ctx.arc(
          particle.x,
          particle.y,
          particle.radius,
          0,
          Math.PI * 2
        );

        ctx.fillStyle = particle.color;
        ctx.globalAlpha = particle.opacity;

        ctx.fill();

        ctx.globalAlpha = 1;
      });


      animationRef.current =
        requestAnimationFrame(animate);
    };


    animate();

    window.addEventListener(
      'resize',
      resizeCanvas
    );


    return () => {
      cancelAnimationFrame(
        animationRef.current
      );

      window.removeEventListener(
        'resize',
        resizeCanvas
      );
    };
  }, [mousePos]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: 1,
      }}
    />
  );
};


// ============================================================
// LANDING PAGE
// ============================================================

export default function Landing() {
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [filter, setFilter] = useState('All');

  const mousePos = useRef(null);

  const [orbPos, setOrbPos] = useState({
    x: 0,
    y: 0,
  });


  // ==========================================================
  // LOAD EVENTS
  // ==========================================================

  useEffect(() => {
    api
      .get('/events')
      .then((response) => {
        const eventData =
          response.data?.events;

        setEvents(
          Array.isArray(eventData)
            ? eventData
            : []
        );
      })
      .catch(() => {
        setEvents([]);
      });
  }, []);


  // ==========================================================
  // MOUSE MOVEMENT
  // ==========================================================

  const handleMouseMove = (event) => {
    mousePos.current = {
      x: event.clientX,
      y: event.clientY,
    };


    setOrbPos({
      x:
        (event.clientX /
          window.innerWidth -
          0.5) *
        30,

      y:
        (event.clientY /
          window.innerHeight -
          0.5) *
        30,
    });
  };


  // ==========================================================
  // FILTER EVENTS
  // ==========================================================

  const filteredEvents =
    filter === 'All'
      ? events
      : events.filter(
          (event) =>
            (
              event.category ||
              event.eventType
            ) === filter
        );


  const publishedEvents =
    events.filter(
      (event) =>
        !event.status ||
        event.status === 'Published'
    ).length;


  const totalRegistrations =
    events.reduce(
      (total, event) =>
        total +
        (
          event.registrationCount ||
          event.registered ||
          0
        ),
      0
    );


  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0a0a0a',
      }}
    >

      {/* =====================================================
          NAVBAR
      ====================================================== */}

      <motion.nav
        initial={{
          opacity: 0,
          y: -20,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '16px 60px',

          borderBottom:
            '1px solid #1a1a1a',

          position: 'sticky',
          top: 0,

          background:
            'rgba(10,10,10,0.95)',

          backdropFilter:
            'blur(10px)',

          zIndex: 100,
        }}
      >

        {/* Logo */}
        <div
          onClick={() => navigate('/')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            cursor: 'pointer',
          }}
        >
          <img
            src={logo}
            alt="UniEvent Hub"
            style={{
              width: 44,
              height: 44,
              objectFit: 'contain',
            }}
          />

          <div
            style={{
              fontSize: 22,
              fontWeight: 800,
              background:
                'linear-gradient(135deg, #3b82f6, #8b5cf6, #ec4899)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            UniEvent Hub
          </div>
        </div>


        {/* Buttons */}
        <div
          style={{
            display: 'flex',
            gap: 12,
          }}
        >

          <motion.button
            whileHover={{
              scale: 1.05,
            }}
            whileTap={{
              scale: 0.95,
            }}
            onClick={() =>
              navigate('/login')
            }
            style={{
              padding: '10px 24px',
              background: 'transparent',
              border:
                '1px solid #3b82f6',
              color: '#3b82f6',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            Login
          </motion.button>


          <motion.button
            whileHover={{
              scale: 1.05,
            }}
            whileTap={{
              scale: 0.95,
            }}
            onClick={() =>
              navigate('/register')
            }
            style={{
              padding: '10px 24px',
              background:
                'linear-gradient(135deg, #3b82f6, #8b5cf6)',
              border: 'none',
              color: '#fff',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 14,
            }}
          >
            Register
          </motion.button>

        </div>
      </motion.nav>


      {/* =====================================================
          HERO
      ====================================================== */}

      <section
        onMouseMove={handleMouseMove}
        style={{
          position: 'relative',
          padding: '100px 60px',

          textAlign: 'center',

          overflow: 'hidden',

          minHeight: '88vh',

          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >

        <ParticlesBackground
          mousePos={mousePos}
        />


        {/* Grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,

            backgroundImage:
              'linear-gradient(rgba(59,130,246,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.03) 1px, transparent 1px)',

            backgroundSize: '50px 50px',

            zIndex: 1,
          }}
        />


        {/* Blue Orb */}
        <motion.div
          animate={{
            x: orbPos.x * 1.5,
            y: orbPos.y * 1.5,
          }}
          transition={{
            type: 'spring',
            stiffness: 50,
            damping: 20,
          }}
          style={{
            position: 'absolute',
            width: 600,
            height: 600,
            borderRadius: '50%',

            background:
              'radial-gradient(circle, rgba(59,130,246,0.15), transparent)',

            filter: 'blur(60px)',

            top: '-100px',
            left: '-100px',

            zIndex: 1,
          }}
        />


        {/* Purple Orb */}
        <motion.div
          animate={{
            x: -orbPos.x,
            y: -orbPos.y,
          }}
          transition={{
            type: 'spring',
            stiffness: 40,
            damping: 20,
          }}
          style={{
            position: 'absolute',
            width: 500,
            height: 500,
            borderRadius: '50%',

            background:
              'radial-gradient(circle, rgba(139,92,246,0.15), transparent)',

            filter: 'blur(60px)',

            bottom: '-100px',
            right: '-50px',

            zIndex: 1,
          }}
        />


        {/* Pink Orb */}
        <motion.div
          animate={{
            x: orbPos.x * 0.5,
            y: -orbPos.y * 0.5,
          }}
          transition={{
            type: 'spring',
            stiffness: 30,
            damping: 20,
          }}
          style={{
            position: 'absolute',
            width: 400,
            height: 400,
            borderRadius: '50%',

            background:
              'radial-gradient(circle, rgba(236,72,153,0.1), transparent)',

            filter: 'blur(60px)',

            top: '30%',
            right: '20%',

            zIndex: 1,
          }}
        />


        {/* Floating Tags */}
        {floatingTags.map(
          (tag, index) => (
            <motion.div
              key={index}
              initial={{
                opacity: 0,
                x:
                  tag.side === 'left'
                    ? -50
                    : 50,
              }}
              animate={{
                opacity: 1,
                x: 0,
                y: [0, -10, 0],
              }}
              transition={{
                delay: tag.delay,
                duration: 0.6,

                y: {
                  duration: 3 + index,
                  repeat: Infinity,
                  ease: 'easeInOut',
                },
              }}
              style={{
                position: 'absolute',

                [tag.side]: '3%',
                top: tag.top,

                padding:
                  '10px 16px',

                background:
                  'rgba(0,0,0,0.6)',

                border:
                  `1px solid ${tag.color}66`,

                borderRadius: 24,

                color: '#fff',

                fontSize: 12,

                backdropFilter:
                  'blur(10px)',

                zIndex: 5,

                boxShadow:
                  `0 0 20px ${tag.color}33`,

                whiteSpace: 'nowrap',
              }}
            >
              {tag.label}
            </motion.div>
          )
        )}


        {/* Hero Content */}
        <div
          style={{
            position: 'relative',
            zIndex: 10,
            maxWidth: 850,
          }}
        >

          <motion.div
            initial={{
              opacity: 0,
              y: 20,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.6,
            }}
            style={{
              display: 'inline-block',
              padding: '7px 14px',
              borderRadius: 20,
              border:
                '1px solid #3b82f633',
              background:
                '#3b82f611',
              color: '#60a5fa',
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: 2,
              marginBottom: 20,
            }}
          >
            UNIVERSITY EVENT PLATFORM
          </motion.div>


          <motion.h1
            initial={{
              opacity: 0,
              y: 30,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.8,
              delay: 0.2,
            }}
            style={{
              fontSize:
                'clamp(52px, 8vw, 78px)',

              fontWeight: 900,

              lineHeight: 1.05,

              letterSpacing: -3,

              marginBottom: 24,

              color: '#fff',
            }}
          >
            Discover & Join
            <br />

            <span
              style={{
                background:
                  'linear-gradient(135deg, #3b82f6, #8b5cf6, #ec4899)',

                WebkitBackgroundClip:
                  'text',

                WebkitTextFillColor:
                  'transparent',
              }}
            >
              University Events
            </span>
          </motion.h1>


          <motion.p
            initial={{
              opacity: 0,
              y: 20,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              delay: 0.4,
            }}
            style={{
              fontSize: 19,
              color: '#888',
              marginBottom: 38,
              lineHeight: 1.7,
            }}
          >
            Your one-stop platform for
            every university event.

            <br />

            Discover, participate, earn
            credits, collect certificates,
            and track your achievements.
          </motion.p>


          {/* Hero Buttons */}
          <motion.div
            initial={{
              opacity: 0,
              y: 20,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              delay: 0.6,
            }}
            style={{
              display: 'flex',
              gap: 16,
              justifyContent: 'center',
              flexWrap: 'wrap',
            }}
          >

            <motion.button
              whileHover={{
                scale: 1.05,
                boxShadow:
                  '0 0 40px rgba(59,130,246,0.5)',
              }}
              whileTap={{
                scale: 0.95,
              }}
              onClick={() =>
                navigate('/register')
              }
              style={{
                padding: '16px 40px',

                background:
                  'linear-gradient(135deg, #3b82f6, #8b5cf6)',

                border: 'none',

                color: '#fff',

                borderRadius: 12,

                cursor: 'pointer',

                fontSize: 17,

                fontWeight: 600,
              }}
            >
              Get Started 🚀
            </motion.button>


            <motion.button
              whileHover={{
                scale: 1.05,
              }}
              whileTap={{
                scale: 0.95,
              }}
              onClick={() =>
                navigate('/login')
              }
              style={{
                padding: '16px 40px',

                background:
                  'transparent',

                border:
                  '2px solid #333',

                color: '#fff',

                borderRadius: 12,

                cursor: 'pointer',

                fontSize: 17,
              }}
            >
              Sign In
            </motion.button>

          </motion.div>


          {/* Hero Highlights */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: 10,
              flexWrap: 'wrap',
              marginTop: 30,
            }}
          >

            {[
              '🎓 UE Credits',
              '🎯 EE Credits',
              '📜 Certificates',
              '🏆 Achievements',
            ].map((item) => (
              <span
                key={item}
                style={{
                  padding:
                    '8px 13px',

                  border:
                    '1px solid #ffffff12',

                  background:
                    '#ffffff05',

                  borderRadius: 20,

                  color: '#aaa',

                  fontSize: 11,
                }}
              >
                {item}
              </span>
            ))}

          </div>

        </div>
      </section>


      {/* =====================================================
          STATS
      ====================================================== */}

      <section
        style={{
          display: 'grid',
          gridTemplateColumns:
            'repeat(4, 1fr)',

          gap: 1,

          background: '#222',

          borderTop:
            '1px solid #222',

          borderBottom:
            '1px solid #222',
        }}
      >

        {[
          {
            label: 'Published Events',
            value: publishedEvents,
            icon: '🎭',
            color: '#3b82f6',
          },

          {
            label: 'Registrations',
            value:
              totalRegistrations,
            icon: '🎫',
            color: '#8b5cf6',
          },

          {
            label: 'Event Types',
            value:
              categories.length - 1,
            icon: '🏆',
            color: '#ec4899',
          },

          {
            label: 'Credit Categories',
            value: '2 + 3',
            icon: '🎓',
            color: '#22c55e',
          },
        ].map((stat, index) => (
          <motion.div
            key={index}
            initial={{
              opacity: 0,
              y: 25,
            }}
            whileInView={{
              opacity: 1,
              y: 0,
            }}
            viewport={{
              once: true,
            }}
            transition={{
              delay: index * 0.1,
            }}
            style={{
              textAlign: 'center',
              padding: '30px 15px',
              background: '#0d0d0d',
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
                fontSize: 38,
                fontWeight: 800,
                color: stat.color,
              }}
            >
              {stat.value}
            </div>

            <div
              style={{
                color: '#fff',
                marginTop: 5,
                fontWeight: 600,
                fontSize: 13,
              }}
            >
              {stat.label}
            </div>

          </motion.div>
        ))}

      </section>


      {/* =====================================================
          UPCOMING EVENTS
      ====================================================== */}

      <section
        style={{
          padding: '70px 60px',
        }}
      >

        <motion.div
          initial={{
            opacity: 0,
            y: 20,
          }}
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{
            once: true,
          }}
        >

          <div
            style={{
              fontSize: 11,
              letterSpacing: 2,
              color: '#3b82f6',
              fontWeight: 700,
              marginBottom: 8,
            }}
          >
            DISCOVER WHAT'S HAPPENING
          </div>

          <h2
            style={{
              fontSize: 36,
              fontWeight: 800,
              marginBottom: 8,
              color: '#fff',
            }}
          >
            Upcoming Events
          </h2>

          <p
            style={{
              color: '#888',
              marginBottom: 30,
            }}
          >
            Explore events happening across
            the university.
          </p>

        </motion.div>


        {/* Categories */}
        <div
          style={{
            display: 'flex',
            gap: 10,
            marginBottom: 30,
            flexWrap: 'wrap',
          }}
        >

          {categories.map(
            (category, index) => (
              <motion.button
                key={category}
                initial={{
                  opacity: 0,
                  x: -15,
                }}
                whileInView={{
                  opacity: 1,
                  x: 0,
                }}
                viewport={{
                  once: true,
                }}
                transition={{
                  delay: index * 0.03,
                }}
                whileHover={{
                  scale: 1.04,
                }}
                whileTap={{
                  scale: 0.96,
                }}
                onClick={() =>
                  setFilter(category)
                }
                style={{
                  padding:
                    '8px 16px',

                  background:
                    filter === category
                      ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)'
                      : '#111',

                  border:
                    filter === category
                      ? 'none'
                      : '1px solid #222',

                  color: '#fff',

                  borderRadius: 20,

                  cursor: 'pointer',

                  fontSize: 12,
                }}
              >
                {category}
              </motion.button>
            )
          )}

        </div>


        {/* Event cards */}
        {filteredEvents.length === 0 ? (

          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            style={{
              textAlign: 'center',
              padding: 70,
              color: '#888',
              border:
                '1px dashed #222',
              borderRadius: 16,
            }}
          >
            <div
              style={{
                fontSize: 48,
                marginBottom: 12,
              }}
            >
              🎭
            </div>

            <p>
              No events available
              in this category.
            </p>

          </motion.div>

        ) : (

          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 24,
            }}
          >

            {filteredEvents
              .slice(0, 8)
              .map((event) => (
                <EventCard
                  key={
                    event._id ||
                    event.id
                  }
                  event={event}
                  navigate={navigate}
                />
              ))}

          </div>
        )}

      </section>


      {/* =====================================================
          FEATURES
      ====================================================== */}

      <section
        style={{
          padding: '70px 60px',
          background: '#0d0d0d',
          borderTop:
            '1px solid #1a1a1a',
        }}
      >

        <div
          style={{
            textAlign: 'center',
            marginBottom: 45,
          }}
        >

          <div
            style={{
              fontSize: 11,
              letterSpacing: 2,
              color: '#8b5cf6',
              fontWeight: 700,
              marginBottom: 8,
            }}
          >
            BUILT FOR UNIVERSITY LIFE
          </div>

          <h2
            style={{
              fontSize: 36,
              fontWeight: 800,
              marginBottom: 8,
            }}
          >
            Everything in one hub.
          </h2>

          <p
            style={{
              color: '#888',
            }}
          >
            From discovering events to
            building your academic profile.
          </p>

        </div>


        <div
          style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit, minmax(250px, 1fr))',
            gap: 20,
          }}
        >

          {[
            {
              icon: '🔎',
              title: 'Discover Every Event',
              description:
                'Find hackathons, workshops, seminars, cultural events, sports and more in one platform.',
              color: '#3b82f6',
            },

            {
              icon: '🎟️',
              title: 'Easy Registration',
              description:
                'Register for events and always know the current number of available seats.',
              color: '#8b5cf6',
            },

            {
              icon: '🎓',
              title: 'UE & EE Credits',
              description:
                'Track your University Elective and Extra Elective credits earned through events.',
              color: '#22c55e',
            },

            {
              icon: '📜',
              title: 'Certificate Groups',
              description:
                'Keep your Group 1, Group 2 and Group 3 certificates organized in one place.',
              color: '#f59e0b',
            },

            {
              icon: '🗂️',
              title: 'Legacy Achievements',
              description:
                'Submit achievements from events completed before UniEvent Hub and get them verified.',
              color: '#ec4899',
            },

            {
              icon: '📊',
              title: 'Student Performance',
              description:
                'View your credits, certificates, registrations and overall participation progress.',
              color: '#06b6d4',
            },

            {
              icon: '🏫',
              title: 'Club Event Management',
              description:
                'Organizers can create events, manage registrations and maintain their club payment details.',
              color: '#6366f1',
            },

            {
              icon: '🔐',
              title: 'Role-Based Access',
              description:
                'Separate access and capabilities for students, organizers and university administrators.',
              color: '#ef4444',
            },
          ].map(
            (feature, index) => (
              <motion.div
                key={index}
                initial={{
                  opacity: 0,
                  y: 25,
                }}
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{
                  once: true,
                }}
                transition={{
                  delay: index * 0.07,
                }}
                whileHover={{
                  y: -6,
                  boxShadow:
                    `0 15px 40px ${feature.color}22`,
                }}
                style={{
                  background: '#111',
                  borderRadius: 16,
                  padding: 26,
                  border:
                    `1px solid ${feature.color}22`,
                }}
              >

                <div
                  style={{
                    fontSize: 34,
                    marginBottom: 15,
                  }}
                >
                  {feature.icon}
                </div>

                <h3
                  style={{
                    fontSize: 17,
                    fontWeight: 600,
                    marginBottom: 8,
                    color: '#fff',
                  }}
                >
                  {feature.title}
                </h3>

                <p
                  style={{
                    fontSize: 13,
                    color: '#888',
                    lineHeight: 1.6,
                  }}
                >
                  {feature.description}
                </p>

              </motion.div>
            )
          )}

        </div>
      </section>


      {/* =====================================================
          FOOTER
      ====================================================== */}

      <footer
        style={{
          padding: '45px 60px',
          borderTop:
            '1px solid #1a1a1a',
          textAlign: 'center',
          color: '#555',
        }}
      >

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            marginBottom: 10,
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

          <span
            style={{
              fontSize: 20,
              fontWeight: 800,

              background:
                'linear-gradient(135deg, #3b82f6, #8b5cf6, #ec4899)',

              WebkitBackgroundClip:
                'text',

              WebkitTextFillColor:
                'transparent',
            }}
          >
            UniEvent Hub
          </span>

        </div>

        <p
          style={{
            marginBottom: 8,
            color: '#666',
          }}
        >
          One Campus. Every Event.
        </p>

        <small>
          © 2026 UniEvent Hub. All rights reserved.
        </small>

      </footer>

    </div>
  );
}