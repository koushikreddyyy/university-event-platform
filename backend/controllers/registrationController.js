const Registration = require('../models/Registration');
const Event = require('../models/Event');
const User = require('../models/User');
const Feedback = require('../models/Feedback');


// ============================================================
// REGISTER STUDENT FOR EVENT
// ============================================================

const registerForEvent = async (req, res) => {
  try {
    const studentId = req.user.userId;
    const eventId = req.params.eventId;

    // --------------------------------------------------------
    // 1. Verify student account
    // --------------------------------------------------------

    const student = await User.findById(studentId);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student account not found',
      });
    }

    if (student.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can register for events',
      });
    }


    // --------------------------------------------------------
    // 2. Find event
    // --------------------------------------------------------

    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found',
      });
    }


    // --------------------------------------------------------
    // 3. Event must be approved
    // --------------------------------------------------------

    if (event.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'This event is not available for registration',
      });
    }


    // --------------------------------------------------------
    // 4. Check registration deadline
    // --------------------------------------------------------

    if (
      event.registrationDeadline &&
      new Date() > new Date(event.registrationDeadline)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Registration deadline has passed',
      });
    }


    // --------------------------------------------------------
    // 5. Check available seats
    // --------------------------------------------------------

    if (event.vacancies <= 0) {
      return res.status(400).json({
        success: false,
        message: 'No vacancies available for this event',
      });
    }


    // --------------------------------------------------------
    // 6. Check duplicate registration
    // --------------------------------------------------------

    const existingRegistration =
      await Registration.findOne({
        student: studentId,
        event: eventId,
      });

    if (existingRegistration) {

      if (
        existingRegistration.status === 'registered'
      ) {
        return res.status(400).json({
          success: false,
          message: 'You have already registered for this event',
        });
      }

      // If the student previously cancelled,
      // allow them to register again.
      existingRegistration.status = 'registered';
      existingRegistration.registeredAt = new Date();
      existingRegistration.cancelledAt = null;

      await existingRegistration.save();

      // Reduce vacancy
      const updatedEvent =
        await Event.findOneAndUpdate(
          {
            _id: eventId,
            status: 'approved',
            vacancies: { $gt: 0 },
          },
          {
            $inc: { vacancies: -1 },
          },
          {
            new: true,
          }
        );

      if (!updatedEvent) {
        return res.status(400).json({
          success: false,
          message: 'No vacancies available for this event',
        });
      }

      return res.status(201).json({
        success: true,
        message: 'Successfully registered for the event',
        registration: existingRegistration,
        vacancies: updatedEvent.vacancies,
      });
    }


    // --------------------------------------------------------
    // 7. Atomically reserve one seat
    // --------------------------------------------------------

    const updatedEvent =
      await Event.findOneAndUpdate(
        {
          _id: eventId,
          status: 'approved',
          vacancies: { $gt: 0 },
        },
        {
          $inc: { vacancies: -1 },
        },
        {
          new: true,
        }
      );

    if (!updatedEvent) {
      return res.status(400).json({
        success: false,
        message: 'No vacancies available for this event',
      });
    }


    // --------------------------------------------------------
    // 8. Create registration
    // --------------------------------------------------------

    try {
      const registration =
        await Registration.create({
          student: studentId,
          event: eventId,
          status: 'registered',
          registeredAt: new Date(),
        });

      return res.status(201).json({
        success: true,
        message: 'Successfully registered for the event',
        registration,
        vacancies: updatedEvent.vacancies,
      });

    } catch (error) {

      // If registration creation fails after
      // vacancy was reduced, restore the seat.
      await Event.findByIdAndUpdate(
        eventId,
        {
          $inc: { vacancies: 1 },
        }
      );

      // Duplicate key from database
      if (error.code === 11000) {
        return res.status(400).json({
          success: false,
          message: 'You have already registered for this event',
        });
      }

      throw error;
    }

  } catch (error) {

    console.error(
      'Register for event error:',
      error
    );

    return res.status(500).json({
      success: false,
      message:
        'Server error while registering for event',
    });
  }
};


// ============================================================
// CANCEL REGISTRATION
// ============================================================

const cancelRegistration = async (req, res) => {
  try {
    const studentId = req.user.userId;
    const eventId = req.params.eventId;


    // --------------------------------------------------------
    // Find active registration
    // --------------------------------------------------------

    const registration =
      await Registration.findOne({
        student: studentId,
        event: eventId,
        status: 'registered',
      });

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Active registration not found',
      });
    }


    // --------------------------------------------------------
    // Cancel registration
    // --------------------------------------------------------

    registration.status = 'cancelled';
    registration.cancelledAt = new Date();

    await registration.save();


    // --------------------------------------------------------
    // Return the seat to the event
    // --------------------------------------------------------

    const event =
      await Event.findByIdAndUpdate(
        eventId,
        {
          $inc: { vacancies: 1 },
        },
        {
          new: true,
        }
      );

    return res.status(200).json({
      success: true,
      message: 'Registration cancelled successfully',
      vacancies: event?.vacancies ?? null,
    });

  } catch (error) {

    console.error(
      'Cancel registration error:',
      error
    );

    return res.status(500).json({
      success: false,
      message:
        'Server error while cancelling registration',
    });
  }
};


// ============================================================
// GET MY REGISTRATIONS
// ============================================================

const getMyRegistrations = async (req, res) => {
  try {
    const studentId = req.user.userId;

    const registrations =
      await Registration.find({
        student: studentId,
        status: 'registered',
      })
        .populate(
          'event',
          'title description eventType organization date venue capacity vacancies registrationDeadline fee paymentRequired upiId paymentInstructions ueCredits eeCredits certificateGroup eligibility contact brochureUrl rulesUrl status'
        )
        .sort({ createdAt: -1 });

    const feedbacks = await Feedback.find({ student: studentId }).select(
      'registration event overallRating contentRating organizationRating likedMost improvements suggestions createdAt'
    );
    const feedbackByReg = new Map(
      feedbacks.map((fb) => [String(fb.registration), fb])
    );

    const enrichedRegistrations = registrations.map((reg) => {
      const fb = feedbackByReg.get(String(reg._id)) || null;
      return {
        ...reg.toObject(),
        feedbackSubmitted: Boolean(fb),
        feedback: fb,
      };
    });

    return res.status(200).json({
      success: true,
      count: enrichedRegistrations.length,
      registrations: enrichedRegistrations,
    });

  } catch (error) {

    console.error(
      'Get my registrations error:',
      error
    );

    return res.status(500).json({
      success: false,
      message:
        'Server error while fetching registrations',
    });
  }
};


// ============================================================
// GET EVENT REGISTRATIONS
// Used by organizer/admin
// ============================================================

const getEventRegistrations = async (req, res) => {
  try {
    const requesterId = req.user.userId;
    const requesterRole = req.user.role;
    const eventId = req.params.eventId;


    // --------------------------------------------------------
    // Find event
    // --------------------------------------------------------

    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found',
      });
    }


    // --------------------------------------------------------
    // Organizer can see only their own event registrations
    // Admin can see all event registrations
    // --------------------------------------------------------

    if (
      requesterRole !== 'admin' &&
      String(event.organizer) !== String(requesterId)
    ) {
      return res.status(403).json({
        success: false,
        message:
          'You are not authorized to view these registrations',
      });
    }


    // --------------------------------------------------------
    // Get registrations
    // --------------------------------------------------------

    const registrations =
      await Registration.find({
        event: eventId,
        status: 'registered',
      })
        .populate(
          'student',
          'name email universityId department phone'
        )
        .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: registrations.length,
      registrations,
    });

  } catch (error) {

    console.error(
      'Get event registrations error:',
      error
    );

    return res.status(500).json({
      success: false,
      message:
        'Server error while fetching event registrations',
    });
  }
};


module.exports = {
  registerForEvent,
  cancelRegistration,
  getMyRegistrations,
  getEventRegistrations,
};