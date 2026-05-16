const express = require('express');
const jwt = require('jsonwebtoken');
const Patient = require('../models/Patient');
const User = require('../models/User');

const router = express.Router();

// Middleware to verify JWT token
const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// @route   GET /api/patients
// @desc    Get all patients (for doctors) or user's own data (for patients)
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    let patients;

    if (req.user.role === 'doctor') {
      patients = await Patient.find({ assignedDoctor: req.user._id })
        .populate('assignedDoctor', 'name email')
        .sort({ createdAt: -1 });
    } else {
      // For patients, return their own data (assuming they have a patient record)
      patients = await Patient.find({ email: req.user.email });
    }

    res.json({ patients });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/patients/:id
// @desc    Get patient by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id)
      .populate('assignedDoctor', 'name email specialty')
      .populate('analyses');

    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    // Check if user has access to this patient
    if (req.user.role === 'doctor' && patient.assignedDoctor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ patient });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/patients
// @desc    Create new patient
// @access  Private (Doctors only)
router.post('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'doctor') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const patient = new Patient({
      ...req.body,
      assignedDoctor: req.user._id
    });

    await patient.save();

    // Add patient to doctor's patients array
    await User.findByIdAndUpdate(req.user._id, {
      $push: { patients: patient._id }
    });

    res.status(201).json({ patient });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/patients/:id
// @desc    Update patient
// @access  Private
router.put('/:id', auth, async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id);

    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    // Check permissions
    if (req.user.role === 'doctor' && patient.assignedDoctor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const updatedPatient = await Patient.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.json({ patient: updatedPatient });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/patients/:id
// @desc    Delete patient
// @access  Private (Doctors only)
router.delete('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'doctor') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const patient = await Patient.findById(req.params.id);

    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    if (patient.assignedDoctor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await Patient.findByIdAndDelete(req.params.id);

    // Remove patient from doctor's patients array
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { patients: req.params.id }
    });

    res.json({ message: 'Patient deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;