const mongoose = require('mongoose');

const adminConfigSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true },
    value: { type: String, required: true },
    envHash: { type: String },
    updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.models.AdminConfig || mongoose.model('AdminConfig', adminConfigSchema);
