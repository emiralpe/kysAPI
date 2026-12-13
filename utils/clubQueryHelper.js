const Club = require('../models/Club');
const ClubMember = require('../models/ClubMember');
const Activity = require('../models/Activity');

/**
 * Kulupleri uye sayisi ve faaliyet sayisi ile birlikte getirir (SKS ve Advisor icin ortak).
 */
const listClubsWithStats = async ({ advisorId = null } = {}) => {
  const filter = advisorId ? { advisor: advisorId } : {};

  const clubs = await Club.find(filter)
    .populate({
      path: 'advisor',
      select: 'firstName lastName title email',
      options: { withDeleted: true },
    })
    .sort({ name: 1 });

  if (clubs.length === 0) return [];

  const clubIds = clubs.map((club) => club._id);

  const [memberCounts, activityCounts] = await Promise.all([
    ClubMember.aggregate([
      {
        $match: {
          isDeleted: false,
          isActive: true,
          club: { $in: clubIds },
        },
      },
      {
        $group: {
          _id: '$club',
          count: { $sum: 1 },
        },
      },
    ]),
    Activity.aggregate([
      {
        $match: {
          isDeleted: false,
          club: { $in: clubIds },
        },
      },
      {
        $group: {
          _id: '$club',
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const memberCountMap = new Map(
    memberCounts.map((row) => [row._id.toString(), row.count])
  );
  const activityCountMap = new Map(
    activityCounts.map((row) => [row._id.toString(), row.count])
  );

  return clubs.map((club) => {
    const json = club.toJSON();
    const idStr = club._id.toString();
    return {
      ...json,
      memberCount: memberCountMap.get(idStr) || 0,
      activityCount: activityCountMap.get(idStr) || 0,
    };
  });
};

/**
 * Belirli bir kulubun detayini, aktif uyelerini ve gerceklestirdigi faaliyetleri getirir.
 */
const getClubDetailById = async ({ clubId, advisorId = null }) => {
  const filter = advisorId
    ? { _id: clubId, advisor: advisorId }
    : { _id: clubId };

  const club = await Club.findOne(filter).populate({
    path: 'advisor',
    select: 'firstName lastName title email',
    options: { withDeleted: true },
  });

  if (!club) return null;

  const [members, activities] = await Promise.all([
    ClubMember.find({ club: club._id, isActive: true })
      .populate({
        path: 'student',
        select:
          'firstName lastName studentNumber phone email classYear faculty department',
        options: { withDeleted: true },
        populate: [
          { path: 'faculty', select: 'name', options: { withDeleted: true } },
          { path: 'department', select: 'name', options: { withDeleted: true } },
        ],
      })
      .sort({ joinDate: -1 }),
    Activity.find({ club: club._id })
      .populate({ path: 'eventTypes', select: 'name', options: { withDeleted: true } })
      .populate({ path: 'venue', select: 'name', options: { withDeleted: true } })
      .sort({ startDate: -1, createdAt: -1 }),
  ]);

  return {
    club,
    memberCount: members.length,
    activityCount: activities.length,
    members,
    activities,
  };
};

module.exports = {
  listClubsWithStats,
  getClubDetailById,
};
