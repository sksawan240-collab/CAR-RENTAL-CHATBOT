import { Router, type NextFunction, type Request, type Response } from 'express';
import { body } from 'express-validator';
import * as chatController from '../controllers/chatController';
import { requireAuth } from '../middleware/auth';
import { handleValidationErrors } from '../middleware/errorHandler';
import { chatRateLimiter } from '../middleware/rateLimit';

const router = Router();

router.use(requireAuth);

router.get('/conversations', (req, res, next) => chatController.listConversations(req, res).catch(next));

router.post('/conversations', (req, res, next) => chatController.createConversation(req, res).catch(next));

router.patch(
  '/conversations/:id',
  [body('title').isString().trim().isLength({ min: 1, max: 80 }).withMessage('Title must be 1–80 characters.')],
  handleValidationErrors,
  (req: Request, res: Response, next: NextFunction) => chatController.renameConversation(req, res).catch(next)
);

router.delete('/conversations/:id', (req, res, next) => chatController.deleteConversation(req, res).catch(next));

router.delete('/conversations/:id/messages', (req, res, next) => chatController.clearConversation(req, res).catch(next));

router.get('/conversations/:id/messages', (req, res, next) => chatController.listMessages(req, res).catch(next));

router.post('/conversations/:id/messages/stream', chatRateLimiter, (req, res, next) =>
  chatController.streamMessage(req, res).catch(next)
);

router.post('/conversations/:id/regenerate', chatRateLimiter, (req, res, next) =>
  chatController.regenerateLastResponse(req, res).catch(next)
);

router.post(
  '/messages/:messageId/feedback',
  [
    body('conversationId').isString().notEmpty().withMessage('conversationId is required.'),
    body('rating').isIn(['up', 'down']).withMessage('Rating must be up or down.'),
  ],
  handleValidationErrors,
  (req: Request, res: Response, next: NextFunction) => chatController.submitFeedback(req, res).catch(next)
);

export default router;
