const mongoose = require('mongoose');
const Activity = require('../models/Activity');
const ClubMember = require('../models/ClubMember');

const MONTH_NAMES = [
  'Ocak',
  'Subat',
  'Mart',
  'Nisan',
  'Mayis',
  'Haziran',
  'Temmuz',
  'Agustos',
  'Eylul',
  'Ekim',
  'Kasim',
  'Aralik',
];

const buildEmptyMonthlySeries = (mapper) =>
  MONTH_NAMES.map((label, index) => ({
    month: index + 1,
    label,
    ...mapper(index + 1),
  }));

/**
 * Kulup, SKS ve Danisman dashboard'lari icin ortak MongoDB aggregation metrikleri.
 * @param {object} params
 * @param {Array|null} params.clubIds Null ise tum kulupler, dizi ise ilgili kulup ID'leri
 * @param {number} params.year Hesaplama yili
 */
const getDashboardMetrics = async ({
  clubIds = null,
  year = new Date().getFullYear(),
} = {}) => {
  const numericYear = Number(year) || new Date().getFullYear();
  const yearStart = new Date(Date.UTC(numericYear, 0, 1, 0, 0, 0));
  const yearEnd = new Date(Date.UTC(numericYear + 1, 0, 1, 0, 0, 0));

  if (Array.isArray(clubIds) && clubIds.length === 0) {
    return {
      year: numericYear,
      totalActivities: 0,
      yearlyAverageMonthlyActivities: 0,
      monthlyActivities: buildEmptyMonthlySeries(() => ({ count: 0 })),
      totalMembers: 0,
      yearlyAverageMonthlyMemberChange: 0,
      monthlyMemberChanges: buildEmptyMonthlySeries(() => ({
        joined: 0,
        left: 0,
        netChange: 0,
      })),
    };
  }

  const normalizedClubIds = Array.isArray(clubIds)
    ? clubIds.map((id) => new mongoose.Types.ObjectId(id))
    : null;

  const clubFilter = normalizedClubIds
    ? { club: { $in: normalizedClubIds } }
    : {};

  const [
    totalActivities,
    monthlyActivityRows,
    totalMembers,
    monthlyJoinRows,
    monthlyLeaveRows,
  ] = await Promise.all([
    Activity.countDocuments(clubFilter),
    Activity.aggregate([
      {
        $match: {
          isDeleted: false,
          ...clubFilter,
          startDate: { $gte: yearStart, $lt: yearEnd },
        },
      },
      {
        $group: {
          _id: { $month: '$startDate' },
          count: { $sum: 1 },
        },
      },
    ]),
    ClubMember.countDocuments({ ...clubFilter, isActive: true }),
    ClubMember.aggregate([
      {
        $match: {
          isDeleted: false,
          ...clubFilter,
          joinDate: { $gte: yearStart, $lt: yearEnd },
        },
      },
      {
        $group: {
          _id: { $month: '$joinDate' },
          count: { $sum: 1 },
        },
      },
    ]),
    ClubMember.aggregate([
      {
        $match: {
          isDeleted: false,
          isActive: false,
          ...clubFilter,
          leaveDate: { $gte: yearStart, $lt: yearEnd },
        },
      },
      {
        $group: {
          _id: { $month: '$leaveDate' },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const activityByMonth = new Map(
    monthlyActivityRows.map((row) => [row._id, row.count])
  );
  const joinedByMonth = new Map(
    monthlyJoinRows.map((row) => [row._id, row.count])
  );
  const leftByMonth = new Map(
    monthlyLeaveRows.map((row) => [row._id, row.count])
  );

  let yearlyActivitySum = 0;
  const monthlyActivities = buildEmptyMonthlySeries((m) => {
    const count = activityByMonth.get(m) || 0;
    yearlyActivitySum += count;
    return { count };
  });

  let yearlyMemberNetSum = 0;
  const monthlyMemberChanges = buildEmptyMonthlySeries((m) => {
    const joined = joinedByMonth.get(m) || 0;
    const left = leftByMonth.get(m) || 0;
    const netChange = joined - left;
    yearlyMemberNetSum += netChange;
    return { joined, left, netChange };
  });

  return {
    year: numericYear,
    totalActivities,
    yearlyAverageMonthlyActivities: Number((yearlyActivitySum / 12).toFixed(2)),
    monthlyActivities,
    totalMembers,
    yearlyAverageMonthlyMemberChange: Number(
      (yearlyMemberNetSum / 12).toFixed(2)
    ),
    monthlyMemberChanges,
  };
};

module.exports = {
  getDashboardMetrics,
};
