const otpGenerator = require('otp-generator');
const db = require('../config/database');
const emailService = require('./emailService');

const OTP_EXPIRY_MINUTES = parseInt(process.env.OTP_EXPIRY_MINUTES) || 10;

const generateOTP = () => {
    return otpGenerator.generate(6, {
        upperCaseAlphabets: false,
        lowerCaseAlphabets: false,
        specialChars: false
    });
};

const sendOTP = async (userId, otpType, email) => {
    try {
        const otpCode = generateOTP();
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + OTP_EXPIRY_MINUTES);

        // Invalidate previous OTPs
        await db.query(
            'UPDATE otp_verifications SET is_used = TRUE WHERE user_id = ? AND otp_type = ? AND is_used = FALSE',
            [userId, otpType]
        );

        // Insert new OTP
        await db.query(
            'INSERT INTO otp_verifications (user_id, otp_code, otp_type, expires_at) VALUES (?, ?, ?, ?)',
            [userId, otpCode, otpType, expiresAt]
        );

        // Send email
        if (otpType === 'password_reset') {
            await emailService.sendPasswordResetOTP(email, otpCode);
        }

        return otpCode;
    } catch (error) {
        console.error('Send OTP error:', error);
        throw error;
    }
};

const verifyOTP = async (userId, otpCode, otpType) => {
    try {
        const [otps] = await db.query(
            `SELECT id, expires_at, is_used 
       FROM otp_verifications 
       WHERE user_id = ? AND otp_code = ? AND otp_type = ? 
       ORDER BY created_at DESC 
       LIMIT 1`,
            [userId, otpCode, otpType]
        );

        if (otps.length === 0) {
            return false;
        }

        const otp = otps[0];

        if (otp.is_used) {
            return false;
        }

        if (new Date() > new Date(otp.expires_at)) {
            return false;
        }

        // Mark as used
        await db.query('UPDATE otp_verifications SET is_used = TRUE WHERE id = ?', [otp.id]);

        return true;
    } catch (error) {
        console.error('Verify OTP error:', error);
        return false;
    }
};

module.exports = {
    generateOTP,
    sendOTP,
    verifyOTP
};

