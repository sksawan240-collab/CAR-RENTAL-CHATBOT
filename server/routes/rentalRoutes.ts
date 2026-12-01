import { Router, type NextFunction, type Request, type Response } from 'express';
import { body } from 'express-validator';
import * as rentalController from '../controllers/rentalController';
import { requireAuth } from '../middleware/auth';
import { handleValidationErrors } from '../middleware/errorHandler';

const router = Router();

router.use(requireAuth);

router.get('/cars', (req, res, next) => rentalController.listCars(req, res).catch(next));
router.get('/locations', (req, res, next) => rentalController.listLocations(req, res).catch(next));
router.get('/policies', (req, res, next) => rentalController.listPoliciesAndFAQs(req, res).catch(next));

router.get('/bookings', (req, res, next) => rentalController.listMyBookings(req, res).catch(next));
router.post(
  '/bookings',
  [
    body('carId').isString().trim().notEmpty().withMessage('carId is required.'),
    body('pickupDate').isISO8601().withMessage('Valid pickupDate is required.'),
    body('returnDate').isISO8601().withMessage('Valid returnDate is required.'),
    body('insurancePlan').optional().isIn(['Basic', 'Comprehensive']).withMessage('Invalid insurance plan.'),
    body('notes').optional().isString().isLength({ max: 500 }).withMessage('Notes must be under 500 characters.'),
  ],
  handleValidationErrors,
  (req: Request, res: Response, next: NextFunction) => rentalController.createBooking(req, res).catch(next)
);
router.patch('/bookings/:bookingCode/cancel', (req, res, next) =>
  rentalController.cancelMyBooking(req, res).catch(next)
);

router.get('/tickets', (req, res, next) => rentalController.listMyTickets(req, res).catch(next));
router.post(
  '/tickets',
  [
    body('subject').isString().trim().isLength({ min: 3, max: 140 }).withMessage('Subject must be 3–140 characters.'),
    body('description').isString().trim().isLength({ min: 5, max: 2000 }).withMessage('Description must be 5–2000 characters.'),
    body('category')
      .optional()
      .isIn(['booking', 'payment', 'damage', 'accident', 'policy', 'human_handoff', 'other'])
      .withMessage('Invalid ticket category.'),
    body('priority')
      .optional()
      .isIn(['low', 'medium', 'high', 'urgent'])
      .withMessage('Invalid ticket priority.'),
  ],
  handleValidationErrors,
  (req: Request, res: Response, next: NextFunction) => rentalController.createTicket(req, res).catch(next)
);

export default router;
