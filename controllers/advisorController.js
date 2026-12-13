const mongoose = require('mongoose');
const Club = require('../models/Club');
const { getDashboardMetrics } = require('../utils/dashboardHelper');
const {
  listClubsWithStats,
  getClubDetailById,
} = require('../utils/clubQueryHelper');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// --- 6.1 Dashboard ---

const getDashboard = async (req, res, next) => {
  try {
    const advisorClubs = await Club.find({ advisor: req.user._id }).select(
      '_id'
    );
    const clubIds = advisorClubs.map((club) => club._id);

    const metrics = await getDashboardMetrics({
      clubIds,
      year: req.query.year,
    });

    return res.status(200).json({
      success: true,
      data: metrics,
      message: 'Danismanin sorumlu oldugu kuluplerin dashboard verileri getirildi.',
    });
  } catch (err) {
    return next(err);
  }
};

// --- 6.2 Danismanin Sorumlu Oldugu Kulupler ---

const getClubs = async (req, res, next) => {
  try {
    const clubs = await listClubsWithStats({ advisorId: req.user._id });

    return res.status(200).json({
      success: true,
      data: clubs,
      message: 'Danismanin sorumlu oldugu kulupler listelendi.',
    });
  } catch (err) {
    return next(err);
  }
};

// --- 6.2 Kulup Detayi ---

const getClubDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Gecersiz kulup ID.',
      });
    }

    const club = await Club.findById(id).select('advisor');
    if (!club) {
      return res.status(404).json({
        success: false,
        message: 'Kulup bulunamadi.',
      });
    }

    if (
      !club.advisor ||
      club.advisor.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Bu kulube erisim yetkiniz bulunmamaktadir.',
      });
    }

    const detail = await getClubDetailById({
      clubId: id,
      advisorId: req.user._id,
    });

    if (!detail) {
      return res.status(404).json({
        success: false,
        message: 'Kulup bulunamadi.',
      });
    }

    return res.status(200).json({
      success: true,
      data: detail,
      message: 'Kulup detaylari getirildi.',
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getDashboard,
  getClubs,
  getClubDetail,
};
