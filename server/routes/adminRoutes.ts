import { Router, type NextFunction, type Request, type Response } from 'express';
import { body } from 'express-validator';
import * as adminController from '../controllers/adminController';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { handleValidationErrors } from '../middleware/errorHandler';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/overview', (req, res, next) => adminController.getAdminOverview(req, res).catch(next));

router.post(
  '/locations',
  [
    body('name').isString().trim().notEmpty().withMessage('Location name is required.'),
    body('city').isString().trim().notEmpty().withMessage('City is required.'),
    body('address').isString().trim().notEmpty().withMessage('Address is required.'),
    body('phone').isString().trim().notEmpty().withMessage('Phone is required.'),
    body('hours').isString().trim().notEmpty().withMessage('Operating hours are required.'),
  ],
  handleValidationErrors,
  (req: Request, res: Response, next: NextFunction) => adminController.addLocation(req, res).catch(next)
);
router.delete('/locations/:id', (req, res, next) => adminController.removeLocation(req, res).catch(next));

router.post(
  '/cars',
  [
    body('name').isString().trim().notEmpty().withMessage('Car name is required.'),
    body('brand').isString().trim().notEmpty().withMessage('Brand is required.'),
    body('category')
      .isIn(['Sedan', 'SUV', 'Hatchback', 'Luxury', 'Electric', 'Van'])
      .withMessage('Invalid car category.'),
    body('seats').isInt({ min: 2, max: 12 }).withMessage('Seats must be 2–12.'),
    body('transmission').isIn(['Automatic', 'Manual']).withMessage('Invalid transmission.'),
    body('fuelType').isIn(['Petrol', 'Diesel', 'Electric', 'Hybrid']).withMessage('Invalid fuel type.'),
    body('pricePerDay').isFloat({ min: 1 }).withMessage('Price per day must be positive.'),
    body('depositAmount').isFloat({ min: 0 }).withMessage('Deposit must be 0 or greater.'),
    body('availableCount').optional().isInt({ min: 0, max: 500 }).withMessage('Available count must be 0–500.'),
    body('locationId').isString().trim().notEmpty().withMessage('Location is required.'),
    body('imageUrl')
      .optional({ values: 'falsy' })
      .isString()
      .trim()
      .custom((val: string) => /^https:\/\/[^\s]+$/i.test(val) || val.startsWith('/src/assets/'))
      .withMessage('Image URL must use https:// or an app asset path.'),
  ],
  handleValidationErrors,
  (req: Request, res: Response, next: NextFunction) => adminController.addCar(req, res).catch(next)
);
router.delete('/cars/:id', (req, res, next) => adminController.removeCar(req, res).catch(next));

router.post(
  '/policies',
  [
    body('title').isString().trim().notEmpty().withMessage('Policy title is required.'),
    body('category')
      .isIn([
        'documents',
        'age',
        'insurance',
        'fuel_mileage',
        'cancellation',
        'late_return',
        'payment',
        'damage',
        'loyalty',
        'general',
      ])
      .withMessage('Invalid policy category.'),
    body('summary').isString().trim().notEmpty().withMessage('Summary is required.'),
    body('details').isString().trim().notEmpty().withMessage('Details are required.'),
  ],
  handleValidationErrors,
  (req: Request, res: Response, next: NextFunction) => adminController.addPolicy(req, res).catch(next)
);
router.delete('/policies/:id', (req, res, next) => adminController.removePolicy(req, res).catch(next));

router.post(
  '/faqs',
  [
    body('question').isString().trim().notEmpty().withMessage('Question is required.'),
    body('answer').isString().trim().notEmpty().withMessage('Answer is required.'),
    body('category').isString().trim().notEmpty().withMessage('Category is required.'),
  ],
  handleValidationErrors,
  (req: Request, res: Response, next: NextFunction) => adminController.addFAQ(req, res).catch(next)
);
router.delete('/faqs/:id', (req, res, next) => adminController.removeFAQ(req, res).catch(next));

router.patch(
  '/tickets/:id',
  [
    body('status')
      .optional()
      .isIn(['open', 'escalated_human', 'in_progress', 'resolved', 'closed'])
      .withMessage('Invalid ticket status.'),
    body('priority')
      .optional()
      .isIn(['low', 'medium', 'high', 'urgent'])
      .withMessage('Invalid ticket priority.'),
    body('adminNotes').optional().isString().isLength({ max: 2000 }).withMessage('Admin notes too long.'),
  ],
  handleValidationErrors,
  (req: Request, res: Response, next: NextFunction) => adminController.updateTicketStatus(req, res).catch(next)
);

export default router;
