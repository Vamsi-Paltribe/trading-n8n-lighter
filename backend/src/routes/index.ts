import { Hono } from 'hono';
import jwt from 'jsonwebtoken';

import { ApiResponse } from '../utils/api/ApiResponse';
import { SigninSchema, SignupSchema, WorkflowSchema } from '../db/types';
import { UserModel, WorkflowModel, ExecutionsModel, NodesModel } from '../db/models';
import { zJsonValidator } from '../utils/validators/zValidators';
import { mongoIdZod } from '../utils/validators/common-schemas';

export const routes = new Hono();

const JWT_SECRET = process.env.JWT_SECRET!;

const authMiddleware = async (c: any, next: any) => {
  const auth = c.req.header('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';

  console.log('token', token);

  if (!token) return c.json({ message: 'Unauthorized' }, 401);

  try {
    const payload = jwt.verify(token, JWT_SECRET) as any;
    const userId = String(payload.userId ?? payload.id ?? '');
    if (!userId) return c.json({ message: 'Unauthorized' }, 401);

    c.set('userId', userId);
    return next();
  } catch {
    return c.json({ message: 'Unauthorized' }, 401);
  }
};

// --------------------
// Health check
// --------------------
routes.get('/health-check', (c) => {
  console.log('health check');
  return c.json(
    new ApiResponse(200, {
      status: 'api working, live and kicking!',
    })
  );
});

// ==========================================================
// 1. SIGNUP (POST /signup)
// ==========================================================
routes.post('/signup', zJsonValidator(SignupSchema), async (c) => {
  const body = await c.req.json();

  const existingUser = await UserModel.findOne({ username: body.username });
  if (existingUser) return c.json({ message: 'Username already exists' }, 409);

  // TODO: hash password
  const user = await UserModel.create({
    username: body.username,
    password: body.password,
  });

  const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '1h' });

  return c.json({
    message: 'User created successfully',
    token,
    id: user._id,
  });
});

// ==========================================================
// 2. SIGNIN (POST /signin)
// ==========================================================
routes.post('/signin', zJsonValidator(SigninSchema), async (c) => {
  const body = await c.req.json();

  const user = await UserModel.findOne({ username: body.username });
  if (!user || user.password !== body.password) {
    return c.json({ message: 'Incorrect username or password' }, 401);
  }

  const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '1h' });

  return c.json({
    message: 'Signed in successfully',
    token,
    id: user._id,
  });
});

// ==========================================================
// CREATE WORKFLOW (POST /workflow) [auth]
// ==========================================================
routes.post('/workflow', authMiddleware, zJsonValidator(WorkflowSchema), async (c) => {
  const userId = c.get('userId');
  const body = await c.req.json();

  const workflow = await WorkflowModel.create({
    userId,
    nodes: body.nodes,
    edges: body.edges,
  });

  return c.json({ id: workflow._id });
});

// ==========================================================
// UPDATE WORKFLOW (PUT /workflow) [auth]
// Expecting: { workflowId, nodes, edges }
// ==========================================================
const UpdateWorkflowSchema = WorkflowSchema.extend({
  workflowId: mongoIdZod,
});

routes.put('/workflow', authMiddleware, zJsonValidator(UpdateWorkflowSchema), async (c) => {
  const userId = c.get('userId');
  const body = await c.req.json();

  const updated = await WorkflowModel.findOneAndUpdate(
    { _id: body.workflowId, userId },
    { $set: { nodes: body.nodes, edges: body.edges } },
    { new: true }
  );

  if (!updated) return c.json({ message: 'Workflow not found or access denied.' }, 404);

  return c.json({ message: 'Workflow updated successfully', id: updated._id });
});

// ==========================================================
// GET SINGLE WORKFLOW (GET /workflow/:workflowId) [auth]
// ==========================================================
routes.get('/workflow/:workflowId', authMiddleware, async (c) => {
  const userId = c.get('userId');
  const workflowId = c.req.param('workflowId');

  const workflow = await WorkflowModel.findOne({ _id: workflowId, userId }).lean();

  if (!workflow) return c.json({ message: 'Workflow not found or access denied.' }, 404);

  return c.json({ workflow });
});

// ==========================================================
// GET WORKFLOWS (GET /workflows) [auth]
// ==========================================================
routes.get('/workflows', authMiddleware, async (c) => {
  const userId = c.get('userId');
  const workflows = await WorkflowModel.find({ userId }).lean();
  return c.json({ workflows });
});

// ==========================================================
// GET WORKFLOW EXECUTIONS (GET /workflow/executions/:workflowId) [auth]
// ==========================================================
routes.get('/workflow/executions/:workflowId', authMiddleware, async (c) => {
  const userId = c.get('userId');
  const workflowId = c.req.param('workflowId');

  const workflowExists = await WorkflowModel.exists({ _id: workflowId, userId });
  if (!workflowExists) return c.json({ message: 'Workflow not found or access denied.' }, 404);

  const executions = await ExecutionsModel.find({ workflowId }).sort({ startTime: -1 }).limit(100).lean();

  return c.json({ executions });
});

// ==========================================================
// GET ALL NODE DEFINITIONS (GET /nodes)
// ==========================================================
routes.get('/nodes', async (c) => {
  const nodes = await NodesModel.find({}).lean();
  return c.json({ nodes });
});

export type AppType = typeof routes;
