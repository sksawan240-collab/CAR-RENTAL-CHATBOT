import type { Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler';
import type { IAttachment } from '../models';
import { generateSupportReplyStream } from '../services/chatService';
import { dataStore } from '../services/dataStore';

export async function listConversations(req: Request, res: Response): Promise<void> {
  const userId = req.authUser!.id;
  const search = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;
  const conversations = await dataStore.listConversations(userId, search);
  res.json({ conversations });
}

export async function createConversation(req: Request, res: Response): Promise<void> {
  const userId = req.authUser!.id;
  const title =
    typeof req.body?.title === 'string' && req.body.title.trim()
      ? req.body.title.trim().slice(0, 80)
      : 'New Support Chat';
  const conversation = await dataStore.createConversation(userId, title);
  res.status(201).json({ conversation });
}

export async function renameConversation(req: Request, res: Response): Promise<void> {
  const userId = req.authUser!.id;
  const id = String(req.params.id);
  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 80) : '';
  if (!title) {
    throw new AppError('Conversation title is required.', 400);
  }
  const conversation = await dataStore.updateConversation(id, userId, { title });
  if (!conversation) {
    throw new AppError('Conversation not found.', 404);
  }
  res.json({ conversation });
}

export async function deleteConversation(req: Request, res: Response): Promise<void> {
  const userId = req.authUser!.id;
  const id = String(req.params.id);
  const ok = await dataStore.deleteConversation(id, userId);
  if (!ok) {
    throw new AppError('Conversation not found.', 404);
  }
  res.json({ message: 'Conversation deleted.' });
}

export async function clearConversation(req: Request, res: Response): Promise<void> {
  const userId = req.authUser!.id;
  const id = String(req.params.id);
  const ok = await dataStore.clearConversationMessages(id, userId);
  if (!ok) {
    throw new AppError('Conversation not found.', 404);
  }
  res.json({ message: 'Conversation cleared.' });
}

export async function listMessages(req: Request, res: Response): Promise<void> {
  const userId = req.authUser!.id;
  const conversationId = String(req.params.id);
  const conv = await dataStore.findConversation(conversationId, userId);
  if (!conv) {
    throw new AppError('Conversation not found.', 404);
  }
  const [messages, feedback] = await Promise.all([
    dataStore.listMessages(conversationId, userId),
    dataStore.listConversationFeedback(conversationId, userId),
  ]);
  res.json({ conversation: conv, messages, feedback });
}

function writeSseEvent(res: Response, event: string, data: unknown): void {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export async function streamMessage(req: Request, res: Response): Promise<void> {
  const user = req.authUser!;
  const conversationId = String(req.params.id);
  const conv = await dataStore.findConversation(conversationId, user.id);
  if (!conv) {
    throw new AppError('Conversation not found.', 404);
  }

  const content = typeof req.body?.content === 'string' ? req.body.content.trim().slice(0, 4000) : '';
  const allowedImageMimes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
  const safeDataUrlRegex = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;

  const attachments: IAttachment[] = [];
  if (Array.isArray(req.body?.attachments)) {
    for (const rawAtt of req.body.attachments.slice(0, 3)) {
      const a = rawAtt as Partial<IAttachment>;
      const mimeType = typeof a?.mimeType === 'string' ? a.mimeType.trim() : '';
      const dataUrl = typeof a?.dataUrl === 'string' ? a.dataUrl.trim() : '';
      if (!allowedImageMimes.has(mimeType) || !safeDataUrlRegex.test(dataUrl) || dataUrl.length > 3_000_000) {
        throw new AppError('Only valid JPG, PNG, WEBP, or GIF images under 2 MB are allowed.', 400);
      }
      attachments.push({
        name: String(a?.name || 'attachment').slice(0, 120),
        mimeType,
        size: Math.min(Math.max(0, Number(a?.size || 0)), 2 * 1024 * 1024),
        dataUrl,
      });
    }
  }

  if (!content && attachments.length === 0) {
    throw new AppError('Please enter a message or attach a photo.', 400);
  }

  const userText = content || 'Please review the attached vehicle image.';
  const priorHistory = await dataStore.listMessages(conversationId, user.id);

  // Save user message immediately
  const savedUserMsg = await dataStore.createMessage({
    conversation: conversationId,
    user: user.id,
    sender: 'user',
    content: userText,
    attachments,
    deliveryStatus: 'read',
    isError: false,
  });

  // Auto-title conversation on first user message
  let updatedConv = conv;
  if (priorHistory.length === 0 && conv.title === 'New Support Chat') {
    const cleanTitle = userText.replace(/\s+/g, ' ').slice(0, 44) + (userText.length > 44 ? '…' : '');
    const renamed = await dataStore.updateConversation(conversationId, user.id, { title: cleanTitle });
    if (renamed) updatedConv = renamed;
  }

  // Switch to SSE stream
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  writeSseEvent(res, 'userMessage', { message: savedUserMsg, conversation: updatedConv });
  writeSseEvent(res, 'status', { message: 'DriveNest Assistant is thinking…' });

  try {
    const reply = await generateSupportReplyStream({
      userId: user.id,
      userName: user.fullName,
      conversation: updatedConv,
      history: priorHistory,
      userText,
      attachments,
      onStatus: (statusText) => writeSseEvent(res, 'status', { message: statusText }),
      onDelta: (chunk) => writeSseEvent(res, 'delta', { text: chunk }),
    });

    const savedAssistantMsg = await dataStore.createMessage({
      conversation: conversationId,
      user: user.id,
      sender: 'assistant',
      content: reply.content,
      attachments: [],
      richData: reply.richData,
      deliveryStatus: 'delivered',
      isError: false,
    });

    writeSseEvent(res, 'done', { message: savedAssistantMsg });
    res.end();
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Unable to reach AI assistant.';
    const savedErrMsg = await dataStore.createMessage({
      conversation: conversationId,
      user: user.id,
      sender: 'assistant',
      content: `Sorry, I ran into an issue generating a reply: ${errMsg}`,
      attachments: [],
      deliveryStatus: 'delivered',
      isError: true,
    });
    writeSseEvent(res, 'error', { error: errMsg, message: savedErrMsg });
    res.end();
  }
}

export async function regenerateLastResponse(req: Request, res: Response): Promise<void> {
  const user = req.authUser!;
  const conversationId = String(req.params.id);
  const conv = await dataStore.findConversation(conversationId, user.id);
  if (!conv) {
    throw new AppError('Conversation not found.', 404);
  }

  const messages = await dataStore.listMessages(conversationId, user.id);
  if (messages.length === 0) {
    throw new AppError('No messages to regenerate.', 400);
  }

  const lastMsg = messages[messages.length - 1];
  let history = messages;
  let lastUserMsg = [...messages].reverse().find((m) => m.sender === 'user');

  if (lastMsg.sender === 'assistant') {
    await dataStore.deleteMessage(lastMsg._id, user.id);
    history = messages.slice(0, -1);
    lastUserMsg = [...history].reverse().find((m) => m.sender === 'user');
  }

  if (!lastUserMsg) {
    throw new AppError('No user message found to regenerate from.', 400);
  }

  const priorBeforeLastUser = history.filter((m) => m._id !== lastUserMsg!._id);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  writeSseEvent(res, 'status', { message: 'Regenerating response…' });

  try {
    const reply = await generateSupportReplyStream({
      userId: user.id,
      userName: user.fullName,
      conversation: conv,
      history: priorBeforeLastUser,
      userText: lastUserMsg.content,
      attachments: lastUserMsg.attachments || [],
      onStatus: (statusText) => writeSseEvent(res, 'status', { message: statusText }),
      onDelta: (chunk) => writeSseEvent(res, 'delta', { text: chunk }),
    });

    const savedAssistantMsg = await dataStore.createMessage({
      conversation: conversationId,
      user: user.id,
      sender: 'assistant',
      content: reply.content,
      attachments: [],
      richData: reply.richData,
      deliveryStatus: 'delivered',
      isError: false,
    });

    writeSseEvent(res, 'done', { message: savedAssistantMsg });
    res.end();
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Unable to regenerate reply.';
    writeSseEvent(res, 'error', { error: errMsg });
    res.end();
  }
}

export async function submitFeedback(req: Request, res: Response): Promise<void> {
  const userId = req.authUser!.id;
  const messageId = String(req.params.messageId);
  const { conversationId, rating, comment } = req.body as {
    conversationId: string;
    rating: 'up' | 'down';
    comment?: string;
  };

  const conv = await dataStore.findConversation(conversationId, userId);
  if (!conv) {
    throw new AppError('Conversation not found.', 404);
  }

  const feedback = await dataStore.upsertFeedback({
    user: userId,
    conversation: conversationId,
    message: messageId,
    rating,
    comment,
  });

  res.json({ feedback });
}
