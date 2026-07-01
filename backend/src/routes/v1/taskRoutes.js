const router = require('express').Router();
const {
  getTasks, getTask, createTask, updateTask, deleteTask,
  getAllUsers, toggleUserStatus,
} = require('../../controllers/taskController');
const { authenticate } = require('../../middleware/auth');
const { authorize } = require('../../middleware/role');
const { validate } = require('../../middleware/validate');
const { createTaskSchema, updateTaskSchema, taskQuerySchema } = require('../../utils/schemas');

// All task routes require authentication
router.use(authenticate);

/**
 * @openapi
 * /api/v1/tasks:
 *   get:
 *     tags: [Tasks]
 *     summary: Get all tasks (paginated, filterable). Admins see all tasks.
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [TODO, IN_PROGRESS, DONE] }
 *       - in: query
 *         name: priority
 *         schema: { type: string, enum: [LOW, MEDIUM, HIGH] }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Paginated list of tasks
 */
router.get('/', validate(taskQuerySchema, 'query'), getTasks);

/**
 * @openapi
 * /api/v1/tasks/{id}:
 *   get:
 *     tags: [Tasks]
 *     summary: Get a single task by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Task data }
 *       404: { description: Task not found }
 */
router.get('/:id', getTask);

/**
 * @openapi
 * /api/v1/tasks:
 *   post:
 *     tags: [Tasks]
 *     summary: Create a new task
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title]
 *             properties:
 *               title: { type: string, example: Implement login API }
 *               description: { type: string }
 *               status: { type: string, enum: [TODO, IN_PROGRESS, DONE] }
 *               priority: { type: string, enum: [LOW, MEDIUM, HIGH] }
 *               dueDate: { type: string, format: date-time }
 *     responses:
 *       201: { description: Task created }
 *       422: { description: Validation error }
 */
router.post('/', validate(createTaskSchema), createTask);

/**
 * @openapi
 * /api/v1/tasks/{id}:
 *   patch:
 *     tags: [Tasks]
 *     summary: Update a task (partial update)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string }
 *               status: { type: string, enum: [TODO, IN_PROGRESS, DONE] }
 *               priority: { type: string, enum: [LOW, MEDIUM, HIGH] }
 *     responses:
 *       200: { description: Task updated }
 *       404: { description: Not found }
 */
router.patch('/:id', validate(updateTaskSchema), updateTask);

/**
 * @openapi
 * /api/v1/tasks/{id}:
 *   delete:
 *     tags: [Tasks]
 *     summary: Soft-delete a task
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       204: { description: Task deleted }
 *       404: { description: Not found }
 */
router.delete('/:id', deleteTask);

// ── Admin-only routes ──────────────────────────────────────────
/**
 * @openapi
 * /api/v1/admin/users:
 *   get:
 *     tags: [Admin]
 *     summary: Get all users (Admin only)
 *     responses:
 *       200: { description: List of all users }
 *       403: { description: Forbidden }
 */

module.exports = router;

// Separate admin router export
const adminRouter = require('express').Router();
adminRouter.use(authenticate, authorize('ADMIN'));
adminRouter.get('/users', getAllUsers);
adminRouter.patch('/users/:id/toggle', toggleUserStatus);

module.exports.adminRouter = adminRouter;
