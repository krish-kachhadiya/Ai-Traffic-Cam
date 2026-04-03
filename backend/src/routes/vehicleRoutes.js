import express from 'express';
import { Vehicle, User } from '../models/index.js';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { authenticate, isPolice } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication and police/admin role
router.use(authenticate, isPolice);

/**
 * @route   GET /api/v1/vehicles/search
 * @desc    Search for vehicles by various criteria
 * @access  Private (Police/Admin)
 */
router.get('/search', asyncHandler(async (req, res) => {
  const { query, type = 'vehicle_number' } = req.query;
  const { Op } = await import('sequelize');

  if (!query) {
    throw new AppError('Search query is required.', 400, 'QUERY_REQUIRED');
  }

  let whereClause = {};
  let includeUser = [];

  switch (type) {
    case 'vehicle_number':
      whereClause = { registrationNumber: { [Op.iLike]: `%${query}%` } };
      break;
    case 'owner_name':
      includeUser = [{
        model: User,
        as: 'owner',
        where: {
          [Op.or]: [
            { firstName: { [Op.iLike]: `%${query}%` } },
            { lastName: { [Op.iLike]: `%${query}%` } }
          ]
        }
      }];
      break;
    case 'phone':
      includeUser = [{
        model: User,
        as: 'owner',
        where: { phone: { [Op.iLike]: `%${query}%` } }
      }];
      break;
    case 'dl_number':
      includeUser = [{
        model: User,
        as: 'owner',
        where: { licenseNumber: { [Op.iLike]: `%${query}%` } }
      }];
      break;
    default:
      whereClause = { registrationNumber: { [Op.iLike]: `%${query}%` } };
  }

  // Find vehicle with owner
  const vehicle = await Vehicle.findOne({
    where: type === 'vehicle_number' ? whereClause : {},
    include: includeUser.length > 0 ? includeUser : [{
      model: User,
      as: 'owner',
      attributes: ['id', 'firstName', 'lastName', 'email', 'phone', 'address', 'licenseNumber']
    }],
    order: [['createdAt', 'DESC']]
  });

  if (!vehicle) {
    return res.status(200).json({
      success: true,
      data: null
    });
  }

  // Format response
  res.status(200).json({
    success: true,
    data: {
      vehicle: {
        id: vehicle.id,
        vehicleNumber: vehicle.registrationNumber,
        vehicleType: vehicle.vehicleType,
        make: vehicle.make,
        model: vehicle.model,
        year: vehicle.year,
        color: vehicle.color,
        registrationDate: vehicle.registrationDate,
        insuranceValid: vehicle.insuranceExpiry ? new Date(vehicle.insuranceExpiry) > new Date() : false
      },
      owner: vehicle.owner ? {
        id: vehicle.owner.id,
        firstName: vehicle.owner.firstName,
        lastName: vehicle.owner.lastName,
        email: vehicle.owner.email,
        phone: vehicle.owner.phone,
        address: vehicle.owner.address,
        licenseNumber: vehicle.owner.licenseNumber
      } : null
    }
  });
}));

export default router;
