const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  formId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Form',
    required: true
  },
  formVersion: {
    type: Number,
    default: 1
  },
  data: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    required: true
  },
  submittedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for faster queries
submissionSchema.index({ formId: 1, submittedAt: -1 });

module.exports = mongoose.model('Submission', submissionSchema);
