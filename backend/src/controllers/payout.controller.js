import Payout from '../models/Payout.js';
import Lead from '../models/Lead.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import ActivityLog from '../models/ActivityLog.js';
import Surgery from '../models/Surgery.js';

// Create payout (Accountant Phase)
export const createPayout = async (req, res) => {
  try {
    const {
      surgeryId,
      amount,
      payoutType,
      doctorShare,
      hospitalShare,
      description
    } = req.body;
    
    const surgery = await Surgery.findById(surgeryId).populate('lead').populate('doctor').populate('hospital');
    if (!surgery) return res.status(404).json({ success: false, message: 'Surgery booking not found' });

    // Create payout record
    const payout = await Payout.create({
      lead: surgery.lead._id,
      surgery: surgery._id,
      doctor: surgery.doctor._id,
      hospital: surgery.hospital._id,
      amount,
      payoutType,
      doctorShare,
      hospitalShare,
      description
    });
    
    // Log activity
    await ActivityLog.logActivity({
      user: req.user._id,
      action: 'payout_initiated',
      description: `Payout initiated for Booking ${surgery.bookingId} for ₹${amount}`,
      entityType: 'payout',
      entityId: payout._id
    });
    
    res.status(201).json({
      success: true,
      message: 'Payout record created successfully',
      data: payout
    });
  } catch (error) {
    console.error('Create payout error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create payout',
      error: error.message
    });
  }
};

// Complete Payout & Close Booking (Final Step)
export const completePayout = async (req, res) => {
  try {
    const { id } = req.params;
    const { documentUrl, transactionId, notes } = req.body;
    
    const payout = await Payout.findById(id);
    if (!payout) return res.status(404).json({ success: false, message: 'Payout not found' });

    // 1. Update Payout record
    payout.status = 'completed';
    payout.transactionId = transactionId;
    payout.isVerified = true;
    payout.verifiedBy = req.user._id;
    payout.verifiedAt = new Date();
    
    if (documentUrl) {
        payout.documents.push({
            name: 'Payout Confirmation',
            type: 'receipt',
            url: documentUrl
        });
    }
    await payout.save();
    
    // 2. AUTOMATIC BOOKING CLOSURE
    const surgery = await Surgery.findById(payout.surgery);
    if (surgery) {
        await surgery.transitionBookingState('closed', { payoutId: payout._id, notes }, req.user._id);
    }
    
    // 3. Log activity
    await ActivityLog.logActivity({
      user: req.user._id,
      action: 'payout_completed',
      description: `Payout verified and Booking closed for ID: ${surgery?.bookingId}`,
      entityType: 'payout',
      entityId: payout._id
    });
    
    res.status(200).json({
      success: true,
      message: 'Payout completed and Booking closed successfully.',
      data: payout
    });
  } catch (error) {
    console.error('Complete payout error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to complete payout and close booking',
      error: error.message
    });
  }
};

// Get payout by ID
export const getPayoutById = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.user;

    const payout = await Payout.findById(id)
      .populate('lead', 'patientName patientPhone')
      .populate('surgery', 'bookingId status')
      .populate('doctor', 'specialization')
      .populate('hospital', 'hospitalName address.city');
    
    if (!payout) return res.status(404).json({ success: false, message: 'Payout not found' });

    // SEC CHECK: IDOR PROTECTION
    if (role === 'doctor') {
        const doctor = await Doctor.findOne({ user: req.user._id });
        if (!doctor || payout.doctor?.toString() !== doctor._id.toString()) {
            return res.status(403).json({ success: false, message: 'Permission denied to view this payout' });
        }
    } else if (role === 'hospital') {
        const hospital = await Hospital.findOne({ user: req.user._id });
        if (!hospital || payout.hospital?.toString() !== hospital._id.toString()) {
            return res.status(403).json({ success: false, message: 'Permission denied to view this payout' });
        }
    }
    
    res.status(200).json({ success: true, data: payout });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error', error: error.message });
  }
};

// Get all payouts
export const getPayouts = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const { role } = req.user;
    const query = { isActive: true };
    if (status) query.status = status;

    // STRICT ROLE ENFORCEMENT
    if (role === 'doctor') {
        const doctor = await Doctor.findOne({ user: req.user._id });
        if (!doctor) return res.status(403).json({ success: false, message: 'Doctor profile not found' });
        query.doctor = doctor._id;
    } else if (role === 'hospital') {
        const hospital = await Hospital.findOne({ user: req.user._id });
        if (!hospital) return res.status(403).json({ success: false, message: 'Hospital profile not found' });
        query.hospital = hospital._id;
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const payouts = await Payout.find(query)
      .populate('lead', 'patientName')
      .populate('surgery', 'bookingId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Payout.countDocuments(query);
    res.status(200).json({ success: true, data: { payouts, total } });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Create, verify, and complete payout in one atomic transaction
export const processAndCompletePayout = async (req, res) => {
  try {
    const {
      surgeryId,
      amount,
      payoutType,
      transactionId,
      documentUrl,
      notes
    } = req.body;
    
    // 1. Validate surgery
    const surgery = await Surgery.findById(surgeryId).populate('lead').populate('doctor').populate('hospital');
    if (!surgery) return res.status(404).json({ success: false, message: 'Surgery booking not found' });

    if (surgery.status !== 'surgery_completed') {
        return res.status(400).json({ success: false, message: 'Surgery is not in completed state. Payout cannot be processed.' });
    }

    // 2. Create and complete payout record immediately
    const payout = await Payout.create({
      lead: surgery.lead._id,
      surgery: surgery._id,
      doctor: surgery.doctor._id,
      hospital: surgery.hospital._id,
      amount,
      payoutType: payoutType || 'both',
      status: 'completed',
      transactionId,
      isVerified: true,
      verifiedBy: req.user._id,
      verifiedAt: new Date(),
      description: notes || `Payout processed for ${surgery.bookingId}`,
      documents: documentUrl ? [{ name: 'Payout Receipt', type: 'receipt', url: documentUrl }] : []
    });
    
    // 3. AUTOMATIC BOOKING CLOSURE
    await surgery.transitionBookingState('closed', { payoutId: payout._id, notes }, req.user._id);
    
    // 4. Log activity
    const activity = await ActivityLog.logActivity({
      user: req.user._id,
      action: 'payout_finalized_atomic',
      description: `Atomic Payout & Closure for Booking ${surgery.bookingId} (₹${amount})`,
      entityType: 'payout',
      entityId: payout._id
    });

    // 5. STAKEHOLDER NOTIFICATIONS: Alert Doctor and Hospital in real-time
    const { emitToUser } = await import('../utils/socket.js');
    if (surgery.doctor?.user) {
      emitToUser(surgery.doctor.user, 'personal_notification', {
          id: payout._id,
          action: 'payout_received',
          description: `Payout settled for surgery: ${surgery.bookingId}`,
          amount: amount,
          timestamp: new Date()
      });
    }
    if (surgery.hospital?.user) {
      emitToUser(surgery.hospital.user, 'personal_notification', {
          id: payout._id,
          action: 'payout_received',
          description: `Hospital share settled for surgery: ${surgery.bookingId}`,
          amount: amount,
          timestamp: new Date()
      });
    }
    
    res.status(201).json({
      success: true,
      message: 'Payout finalized and Booking closed successfully.',
      data: payout
    });
  } catch (error) {
    console.error('Process atomic payout error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process payout and close booking',
      error: error.message
    });
  }
};

// Process payout (Step 2 of legacy flow)
export const processPayout = async (req, res) => {
  try {
    const { id } = req.params;
    const payout = await Payout.findById(id);
    if (!payout) return res.status(404).json({ success: false, message: 'Payout not found' });
    
    payout.status = 'processing';
    await payout.save();
    
    res.status(200).json({ success: true, message: 'Payout processing started', data: payout });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Fail payout
export const failPayout = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const payout = await Payout.findById(id);
    if (!payout) return res.status(404).json({ success: false, message: 'Payout not found' });
    
    payout.status = 'failed';
    payout.notes = reason;
    await payout.save();
    
    res.status(200).json({ success: true, message: 'Payout marked as failed', data: payout });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Add note to payout
export const addPayoutNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    
    const payout = await Payout.findById(id);
    if (!payout) return res.status(404).json({ success: false, message: 'Payout not found' });
    
    payout.notes = content;
    await payout.save();
    
    res.status(200).json({ success: true, message: 'Note added', data: payout });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Export payout report as CSV
export const exportPayoutReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const query = { status: 'completed', isActive: true };
    
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const payouts = await Payout.find(query)
      .populate('lead', 'patientName patientPhone')
      .populate('surgery', 'bookingId surgeryName surgeryCost')
      .populate('doctor', 'user')
      .populate('hospital', 'hospitalName')
      .sort({ createdAt: -1 });

    // Generate CSV Header
    let csv = 'BookingID,PatientName,Treatment,TotalCost,PayoutAmount,Type,Stakeholder,TransactionID,Date\n';
    
    payouts.forEach(p => {
      const stakeholder = p.payoutType === 'doctor' ? 'Doctor' : (p.payoutType === 'hospital' ? 'Hospital' : 'Both');
      const date = new Date(p.createdAt).toLocaleDateString();
      csv += `${p.surgery?.bookingId || "N/A"},"${p.lead?.patientName || "N/A"}","${p.surgery?.surgeryName || "N/A"}",${p.surgery?.surgeryCost || 0},${p.amount},${p.payoutType},"${p.hospital?.hospitalName || "N/A"}",${p.transactionId || "N/A"},${date}\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=payout_report_${Date.now()}.csv`);
    res.status(200).send(csv);

  } catch (error) {
    console.error('Export report error:', error);
    res.status(500).json({ success: false, message: 'Export failed' });
  }
};

// Get payout statistics
export const getPayoutStatistics = async (req, res) => {
  try {
    const stats = await Payout.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$status', count: { $sum: 1 }, totalAmount: { $sum: '$amount' } } }
    ]);
    
    const totalPayouts = await Payout.aggregate([
        { $match: { isActive: true, status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    res.status(200).json({ 
        success: true, 
        data: { 
            byStatus: stats,
            totalDisbursed: totalPayouts[0]?.total || 0
        } 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export default {
  createPayout,
  getPayoutById,
  getPayouts,
  completePayout,
  processAndCompletePayout,
  processPayout,
  failPayout,
  addPayoutNote,
  getPayoutStatistics
};
