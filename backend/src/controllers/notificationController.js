const Notification = require('../models/Notification');
const asyncHandler = require('../utils/asyncHandler');

// Notifications are scoped by BOTH organization and the requesting user,
// so one employee never sees another employee's notifications.
const getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ organization: req.tenantId, user: req.user._id }).sort({ createdAt: -1 }).limit(100);
  const unreadCount = await Notification.countDocuments({ organization: req.tenantId, user: req.user._id, read: false });
  res.json({ notifications, unreadCount });
});

const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({ _id: req.params.id, organization: req.tenantId, user: req.user._id });
  if (!notification) return res.status(404).json({ message: 'Notification not found' });
  notification.read = true;
  await notification.save();
  res.json(notification);
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ organization: req.tenantId, user: req.user._id, read: false }, { read: true });
  res.json({ message: 'All notifications marked as read' });
});

module.exports = { getNotifications, markAsRead, markAllAsRead };
