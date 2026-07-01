const prisma = require('../config/db');
const { sendSuccess, sendCreated, sendNoContent, sendError } = require('../utils/apiResponse');

// GET /tasks — list tasks (paginated, filterable)
const getTasks = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      priority,
      search,
      sortBy = 'createdAt',
      order = 'desc',
    } = req.query;

    const skip = (Number(page) - 1) * Number(limit);
    const isAdmin = req.user.role === 'ADMIN';

    const where = {
      isDeleted: false,
      ...(isAdmin ? {} : { userId: req.user.id }), // Users see only their tasks
      ...(status && { status }),
      ...(priority && { priority }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [tasks, total] = await prisma.$transaction([
      prisma.task.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { [sortBy]: order },
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      }),
      prisma.task.count({ where }),
    ]);

    return sendSuccess(res, tasks, 'Tasks fetched', 200, {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (err) {
    next(err);
  }
};

// GET /tasks/:id
const getTask = async (req, res, next) => {
  try {
    const task = await prisma.task.findFirst({
      where: {
        id: req.params.id,
        isDeleted: false,
        ...(req.user.role !== 'ADMIN' && { userId: req.user.id }),
      },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    if (!task) return sendError(res, 'Task not found', 404);
    return sendSuccess(res, task, 'Task fetched');
  } catch (err) {
    next(err);
  }
};

// POST /tasks
const createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, dueDate } = req.body;

    const task = await prisma.task.create({
      data: {
        title,
        description,
        status,
        priority,
        dueDate: dueDate ? new Date(dueDate) : null,
        userId: req.user.id,
      },
    });

    return sendCreated(res, task, 'Task created successfully');
  } catch (err) {
    next(err);
  }
};

// PATCH /tasks/:id
const updateTask = async (req, res, next) => {
  try {
    const existing = await prisma.task.findFirst({
      where: {
        id: req.params.id,
        isDeleted: false,
        ...(req.user.role !== 'ADMIN' && { userId: req.user.id }),
      },
    });

    if (!existing) return sendError(res, 'Task not found', 404);

    const { title, description, status, priority, dueDate } = req.body;

    const updated = await prisma.task.update({
      where: { id: req.params.id },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(status !== undefined && { status }),
        ...(priority !== undefined && { priority }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
      },
    });

    return sendSuccess(res, updated, 'Task updated successfully');
  } catch (err) {
    next(err);
  }
};

// DELETE /tasks/:id — soft delete
const deleteTask = async (req, res, next) => {
  try {
    const existing = await prisma.task.findFirst({
      where: {
        id: req.params.id,
        isDeleted: false,
        ...(req.user.role !== 'ADMIN' && { userId: req.user.id }),
      },
    });

    if (!existing) return sendError(res, 'Task not found', 404);

    await prisma.task.update({
      where: { id: req.params.id },
      data: { isDeleted: true },
    });

    return sendNoContent(res);
  } catch (err) {
    next(err);
  }
};

// GET /admin/users — admin only: list all users
const getAllUsers = async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true, name: true, email: true, role: true,
        isActive: true, createdAt: true,
        _count: { select: { tasks: { where: { isDeleted: false } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, users, 'All users fetched');
  } catch (err) {
    next(err);
  }
};

// PATCH /admin/users/:id/toggle — admin only: toggle user active status
const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) return sendError(res, 'User not found', 404);

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: !user.isActive },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });

    return sendSuccess(res, updated, `User ${updated.isActive ? 'activated' : 'deactivated'}`);
  } catch (err) {
    next(err);
  }
};

module.exports = { getTasks, getTask, createTask, updateTask, deleteTask, getAllUsers, toggleUserStatus };
