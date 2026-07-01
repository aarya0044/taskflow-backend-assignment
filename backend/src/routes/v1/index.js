const router = require('express').Router();
const authRoutes = require('./authRoutes');
const taskRoutes = require('./taskRoutes');
const { adminRouter } = require('./taskRoutes');

/**
 * @openapi
 * tags:
 *   - name: Auth
 *     description: Authentication & user management
 *   - name: Tasks
 *     description: Task CRUD operations
 *   - name: Admin
 *     description: Admin-only operations
 */

router.use('/auth', authRoutes);
router.use('/tasks', taskRoutes);
router.use('/admin', adminRouter);

// Health check
/**
 * @openapi
 * /api/v1/health:
 *   get:
 *     tags: [System]
 *     summary: API health check
 *     security: []
 *     responses:
 *       200:
 *         description: API is running
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API is healthy',
    data: {
      status: 'ok',
      version: 'v1',
      timestamp: new Date().toISOString(),
      uptime: `${Math.floor(process.uptime())}s`,
    },
  });
});

module.exports = router;
