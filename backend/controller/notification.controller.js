import prisma from "../db.js";

export const getNotifications = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 30),
    );
    const unreadOnly = req.query.unread === "true";
    const where = {
      userId: req.user.id,
      ...(unreadOnly ? { readAt: null } : {}),
    };
    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({
        where: { userId: req.user.id, readAt: null },
      }),
    ]);
    return res.json({
      success: true,
      notifications,
      unreadCount,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Get notifications failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to load notifications." });
  }
};

export const markNotificationRead = async (req, res) => {
  try {
    const updated = await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.user.id, readAt: null },
      data: { readAt: new Date() },
    });
    if (!updated.count) {
      const exists = await prisma.notification.findFirst({
        where: { id: req.params.id, userId: req.user.id },
        select: { id: true },
      });
      if (!exists)
        return res
          .status(404)
          .json({ success: false, message: "Notification not found." });
    }
    return res.json({ success: true, message: "Notification marked as read." });
  } catch (error) {
    console.error("Mark notification read failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update notification." });
  }
};

export const markAllNotificationsRead = async (req, res) => {
  try {
    const result = await prisma.notification.updateMany({
      where: { userId: req.user.id, readAt: null },
      data: { readAt: new Date() },
    });
    return res.json({ success: true, markedRead: result.count });
  } catch (error) {
    console.error("Mark notifications read failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update notifications." });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const result = await prisma.notification.deleteMany({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!result.count)
      return res
        .status(404)
        .json({ success: false, message: "Notification not found." });
    return res.json({ success: true, message: "Notification deleted." });
  } catch (error) {
    console.error("Delete notification failed:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to delete notification." });
  }
};
