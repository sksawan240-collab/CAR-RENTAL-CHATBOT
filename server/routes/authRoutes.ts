import { Router, type NextFunction, type Request, type Response } from 'express';
import { body } from 'express-validator';
import * as authController from '../controllers/authController';
import { optionalAuth, requireAuth, requireSameOriginOnCookie } from '../middleware/auth';
import { handleValidationErrors } from '../middleware/errorHandler';
import {
  adminClaimRateLimiter,
  loginRateLimiter,
  registerRateLimiter,
} from '../middleware/rateLimit';

const router = Router();

router.post(
  '/register',
  registerRateLimiter,
  [
    body('fullName')
      .isString()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Full name must be 2–100 characters.'),
    body('email')
      .isString()
      .trim()
      .toLowerCase()
      .isEmail()
      .withMessage('Please provide a valid email address.'),
    body('phone')
      .isString()
      .trim()
      .matches(/^[+\d\s()-]{7,20}$/)
      .withMessage('Please provide a valid phone number.'),
    body('password')
      .isString()
      .isLength({ min: 8, max: 72 })
      .withMessage('Password must be 8–72 characters long.')
      .matches(/[A-Z]/)
      .withMessage('Password must include at least one uppercase letter.')
      .matches(/[a-z]/)
      .withMessage('Password must include at least one lowercase letter.')
      .matches(/[0-9]/)
      .withMessage('Password must include at least one number.'),
    body('confirmPassword')
      .isString()
      .custom((val, { req }) => val === req.body.password)
      .withMessage('Passwords do not match.'),
  ],
  handleValidationErrors,
  (req: Request, res: Response, next: NextFunction) => authController.register(req, res).catch(next)
);

router.post(
  '/login',
  loginRateLimiter,
  [
    body('email')
      .isString()
      .trim()
      .toLowerCase()
      .isEmail()
      .withMessage('Please provide a valid email address.'),
    body('password')
      .isString()
      .isLength({ min: 1, max: 128 })
      .withMessage('Password is required.'),
  ],
  handleValidationErrors,
  (req: Request, res: Response, next: NextFunction) => authController.login(req, res).catch(next)
);

router.post('/logout', requireSameOriginOnCookie, (req, res, next) =>
  authController.logout(req, res).catch(next)
);

router.get('/session', optionalAuth, (req, res, next) => authController.session(req, res).catch(next));

router.get('/me', requireAuth, (req, res, next) => authController.me(req, res).catch(next));

router.post('/claim-admin', adminClaimRateLimiter, requireAuth, (req, res, next) =>
  authController.claimAdmin(req, res).catch(next)
);

export default router;
