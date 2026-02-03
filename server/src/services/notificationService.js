const sendNotification = (userId, message, type = 'PUSH') => {
    // In a real app, integrate with Firebase (FCM) or Twilio
    // For now, we simulate success
    console.log(`[NOTIFICATION_SERVICE] Sending ${type} to User ${userId}: "${message}"`);
    return true;
};

module.exports = { sendNotification };
