const { validationResult } = require('express-validator');

const Event = require('../models/Event');
const User = require('../models/User');
const Registration = require('../models/Registration');

// ============================================================
// CREATE EVENT
// ============================================================

const createEvent = async (req, res) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Please check the event details',
        errors: errors.array(),
      });
    }

    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Organizer account not found',
      });
    }

    if (user.role !== 'organizer') {
      return res.status(403).json({
        success: false,
        message: 'Only organizers can create events',
      });
    }

    if (user.verificationStatus !== 'approved') {
      return res.status(403).json({
        success: false,
        message:
          'Your organizer account must be approved before creating events',
      });
    }

    const {
      title,
      description,
      eventType,
      organization,
      date,
      semester,
      venue,
      capacity,
      registrationDeadline,
      fee,
      paymentRequired,
      upiId,
      paymentInstructions,
      ueCredits,
      eeCredits,
      certificateGroup,
      eligibility,
      contact,
      brochureUrl,
      rulesUrl,
    } = req.body;
    if (
  typeof semester !== 'string' ||
  !semester.trim()
) {
  return res.status(400).json({
    success: false,
    message: 'Please select the semester for this event',
  });
}

    const event = await Event.create({
      title,
      description,
      eventType,
      organizer: user._id,
      organization,
      date,
      semester: semester.trim(),
      venue,
      capacity,
      vacancies: capacity,
      registrationDeadline,
      fee: fee || 0,
      paymentRequired: Boolean(paymentRequired),
      upiId: paymentRequired ? upiId || '' : '',
      paymentInstructions: paymentRequired
        ? paymentInstructions || ''
        : '',
      ueCredits: Number(ueCredits) || 0,
      eeCredits: Number(eeCredits) || 0,
      certificateGroup: certificateGroup || 'None',
      eligibility: eligibility || '',
      contact: contact || '',
      brochureUrl: brochureUrl || '',
      rulesUrl: rulesUrl || '',
      status: 'pending',
    });

    return res.status(201).json({
      success: true,
      message: 'Event submitted for admin approval',
      event,
    });
  } catch (error) {
    console.error('Create event error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while creating event',
    });
  }
};

// ============================================================
// GET APPROVED EVENTS
// ============================================================

const getApprovedEvents = async (req, res) => {
  try {
    const events = await Event.find({
      status: 'approved',
    })
      .populate('organizer', 'name organization email universityId')
      .sort({ date: 1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error('Get approved events error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while fetching approved events',
    });
  }
};

// ============================================================
// GET MY EVENTS
// ============================================================

const getMyEvents = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found',
      });
    }

    if (user.role !== 'organizer') {
      return res.status(403).json({
        success: false,
        message: 'Only organizers can access their events',
      });
    }

    const events = await Event.find({
      organizer: req.user.userId,
    })
      .populate('organizer', 'name organization email universityId')
      .sort({ createdAt: -1 });

    const eventsWithRegistrationCount = events.map((event) => {
      const eventObject = event.toObject();

      eventObject.registrationCount = Math.max(
        0,
        Number(event.capacity || 0) - Number(event.vacancies || 0)
      );

      return eventObject;
    });

    return res.status(200).json({
      success: true,
      count: eventsWithRegistrationCount.length,
      events: eventsWithRegistrationCount,
    });
  } catch (error) {
    console.error('Get my events error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while fetching organizer events',
    });
  }
};

// ============================================================
// UPDATE EVENT
// Organizers may update their own events.
// Admins may update events as authorized.
// ============================================================

const updateEvent = async (req, res) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Please check the event details',
        errors: errors.array(),
      });
    }

    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found',
      });
    }

    if (!['organizer', 'admin'].includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update events',
      });
    }

    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found',
      });
    }

    if (
      user.role === 'organizer' &&
      event.organizer.toString() !== user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'You can update only your own events',
      });
    }

    if (
      user.role === 'organizer' &&
      user.verificationStatus !== 'approved'
    ) {
      return res.status(403).json({
        success: false,
        message: 'Your organizer account must be approved',
      });
    }

    const {
      title,
      description,
      eventType,
      organization,
      date,
      semester,
      venue,
      capacity,
      registrationDeadline,
      fee,
      paymentRequired,
      upiId,
      paymentInstructions,
      ueCredits,
      eeCredits,
      certificateGroup,
      eligibility,
      contact,
      brochureUrl,
      rulesUrl,
    } = req.body;

    // Update only fields supplied by the frontend.
    // Do not replace the event's organizer or registration data.
    const editableFields = {
      title,
      description,
      eventType,
      organization,
      date,
      venue,
      registrationDeadline,
      fee,
      paymentRequired,
      upiId,
      paymentInstructions,
      ueCredits,
      eeCredits,
      certificateGroup,
      eligibility,
      contact,
      brochureUrl,
      rulesUrl,
    };
    if (
  semester !== undefined &&
  (
    typeof semester !== 'string' ||
    !semester.trim()
  )
) {
  return res.status(400).json({
    success: false,
    message: 'Please provide a valid semester',
  });
}

if (semester !== undefined) {
  event.semester = semester.trim();
}

    for (const [key, value] of Object.entries(editableFields)) {
      if (value !== undefined) {
        event[key] = value;
      }
    }

    // Capacity cannot be reduced below the number of active registrations.
    if (capacity !== undefined) {
      const requestedCapacity = Number(capacity);

      if (
        !Number.isInteger(requestedCapacity) ||
        requestedCapacity < 1
      ) {
        return res.status(400).json({
          success: false,
          message: 'Capacity must be at least 1',
        });
      }

      const currentCapacity = Number(event.capacity || 0);
      const currentVacancies = Number(event.vacancies || 0);
      const registeredCount = Math.max(
        0,
        currentCapacity - currentVacancies
      );

      if (requestedCapacity < registeredCount) {
  return res.status(400).json({
    success: false,
    message:
      'Capacity cannot be less than the number of existing registrations',
  });
}

      event.capacity = requestedCapacity;
      event.vacancies = requestedCapacity - registeredCount;
    }

    // Editing an approved event sends it back for admin review.
    // This prevents changed details from bypassing the approval process.
    if (event.status === 'approved') {
      event.status = 'pending';
    }

    await event.save();

    return res.status(200).json({
      success: true,
      message: 'Event updated and submitted for approval',
      event,
    });
  } catch (error) {
    console.error('Update event error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while updating event',
    });
  }
};

// ============================================================
// DELETE EVENT
// ============================================================

const deleteEvent = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found',
      });
    }

    if (!['organizer', 'admin'].includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete events',
      });
    }

    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found',
      });
    }

    if (
      user.role === 'organizer' &&
      event.organizer.toString() !== user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'You can delete only your own events',
      });
    }

    // Avoid deleting an event that has active registrations.
    const activeRegistrations = await Registration.countDocuments({
      event: event._id,
      status: 'registered',
    });

    if (activeRegistrations > 0) {
      return res.status(400).json({
        success: false,
        message:
          'This event has active registrations. Cancel those registrations before deleting the event.',
      });
    }

    await event.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Event deleted successfully',
    });
  } catch (error) {
    console.error('Delete event error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while deleting event',
    });
  }
};

module.exports = {
  createEvent,
  getApprovedEvents,
  getMyEvents,
  updateEvent,
  deleteEvent,
};
