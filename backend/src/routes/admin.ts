import { Router, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '../db';
import { validate } from '../middleware/validate';
import { protect, adminOnly, AuthRequest } from '../middleware/auth';
import fs from 'fs';
import path from 'path';

const router = Router();

// Protect all admin routes
router.use(protect);
router.use(adminOnly);

// Zod schemas for validation
const studentCreateSchema = z.object({
  body: z.object({
    fullName: z.string().min(2, 'Full name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    username: z.string().min(3, 'Username must be at least 3 characters'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    phone: z.string().optional().nullable(),
  })
});

const studentUpdateSchema = z.object({
  body: z.object({
    fullName: z.string().min(2, 'Full name must be at least 2 characters').optional(),
    email: z.string().email('Invalid email address').optional(),
    phone: z.string().optional().nullable(),
  })
});

const courseCreateSchema = z.object({
  body: z.object({
    title: z.string().min(2, 'Title is required'),
    description: z.string().min(5, 'Description is required'),
    image: z.string().optional().nullable(),
  })
});

const lessonCreateSchema = z.object({
  body: z.object({
    courseId: z.string().uuid('Invalid course ID'),
    title: z.string().min(2, 'Title is required'),
    description: z.string().min(5, 'Description is required'),
    videoUrl: z.string().optional().nullable(),
    pdfUrl: z.string().optional().nullable(),
    lessonOrder: z.number().int().nonnegative('Order must be non-negative'),
  })
});

const lessonUpdateSchema = z.object({
  body: z.object({
    title: z.string().min(2, 'Title is required').optional(),
    description: z.string().min(5, 'Description is required').optional(),
    videoUrl: z.string().optional().nullable(),
    pdfUrl: z.string().optional().nullable(),
    lessonOrder: z.number().int().nonnegative('Order must be non-negative').optional(),
  })
});

const announcementCreateSchema = z.object({
  body: z.object({
    title: z.string().min(2, 'Title is required'),
    content: z.string().min(5, 'Content is required'),
  })
});

// Helper: recursive file counter
const countFiles = (dir: string): number => {
  let count = 0;
  if (!fs.existsSync(dir)) return 0;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      count += countFiles(filePath);
    } else {
      count++;
    }
  }
  return count;
};

// ==================== STATISTICS ====================
router.get('/stats', async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const totalStudents = await prisma.user.count({ where: { role: 'STUDENT' } });
    const totalCourses = await prisma.course.count();
    const totalLessons = await prisma.lesson.count();
    
    // Count files in local upload directory
    const uploadDir = process.env.UPLOAD_DIR || 'uploads';
    const totalFiles = countFiles(uploadDir);

    const latestStudents = await prisma.user.findMany({
      where: { role: 'STUDENT' },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        fullName: true,
        email: true,
        username: true,
        createdAt: true,
        profilePicture: true
      }
    });

    res.status(200).json({
      status: 'success',
      data: {
        totalStudents,
        totalCourses,
        totalLessons,
        totalFiles,
        latestStudents
      }
    });
  } catch (error) {
    next(error);
  }
});

// ==================== STUDENTS CRUD ====================
router.get('/students', async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const search = req.query.search as string || '';
    const courseId = req.query.courseId as string || '';
    
    // Pagination parameters
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const whereClause: any = {
      role: 'STUDENT',
      OR: [
        { fullName: { contains: search } },
        { email: { contains: search } },
        { username: { contains: search } }
      ]
    };

    // If filtering by course
    if (courseId) {
      whereClause.assignedCourses = {
        some: {
          courseId: courseId
        }
      };
    }

    const students = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        fullName: true,
        email: true,
        username: true,
        phone: true,
        profilePicture: true,
        createdAt: true,
        assignedCourses: {
          include: {
            course: true
          }
        }
      },
      orderBy: { fullName: 'asc' },
      skip,
      take: limit
    });

    const totalStudents = await prisma.user.count({ where: whereClause });

    res.status(200).json({
      status: 'success',
      data: {
        students,
        pagination: {
          total: totalStudents,
          page,
          limit,
          pages: Math.ceil(totalStudents / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

router.post('/students', validate(studentCreateSchema), async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { fullName, email, username, password, phone } = req.body;

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: email.toLowerCase() },
          { username: username.toLowerCase() }
        ]
      }
    });

    if (existingUser) {
      res.status(400).json({
        status: 'error',
        message: existingUser.email === email.toLowerCase() 
          ? 'Email address already exists' 
          : 'Username already exists'
      });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const student = await prisma.user.create({
      data: {
        fullName,
        email: email.toLowerCase(),
        username: username.toLowerCase(),
        passwordHash,
        phone,
        role: 'STUDENT'
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        username: true,
        phone: true,
        profilePicture: true,
        createdAt: true
      }
    });

    res.status(201).json({ status: 'success', message: 'Student created successfully', data: student });
  } catch (error) {
    next(error);
  }
});

router.put('/students/:id', validate(studentUpdateSchema), async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { fullName, email, phone } = req.body;

    const student = await prisma.user.findFirst({
      where: { id, role: 'STUDENT' }
    });

    if (!student) {
      res.status(404).json({ status: 'error', message: 'Student not found' });
      return;
    }

    if (email && email.toLowerCase() !== student.email.toLowerCase()) {
      const emailExists = await prisma.user.findFirst({
        where: { email: email.toLowerCase() }
      });
      if (emailExists) {
        res.status(400).json({ status: 'error', message: 'Email address already in use' });
        return;
      }
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        fullName,
        email: email ? email.toLowerCase() : undefined,
        phone
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        username: true,
        phone: true,
        profilePicture: true,
        createdAt: true
      }
    });

    res.status(200).json({ status: 'success', message: 'Student updated successfully', data: updated });
  } catch (error) {
    next(error);
  }
});

router.delete('/students/:id', async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const student = await prisma.user.findFirst({
      where: { id, role: 'STUDENT' }
    });

    if (!student) {
      res.status(404).json({ status: 'error', message: 'Student not found' });
      return;
    }

    await prisma.user.delete({ where: { id } });
    res.status(200).json({ status: 'success', message: 'Student deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// ==================== COURSE ASSIGNMENTS ====================
router.post('/students/:id/courses', async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { courseId } = req.body;

    const student = await prisma.user.findFirst({ where: { id, role: 'STUDENT' } });
    if (!student) {
      res.status(404).json({ status: 'error', message: 'Student not found' });
      return;
    }

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      res.status(404).json({ status: 'error', message: 'Course not found' });
      return;
    }

    // Check if already assigned
    const assigned = await prisma.studentCourse.findUnique({
      where: {
        studentId_courseId: {
          studentId: id,
          courseId: courseId
        }
      }
    });

    if (assigned) {
      res.status(400).json({ status: 'error', message: 'Course is already assigned to this student' });
      return;
    }

    await prisma.studentCourse.create({
      data: {
        studentId: id,
        courseId: courseId
      }
    });

    res.status(201).json({ status: 'success', message: 'Course assigned to student successfully' });
  } catch (error) {
    next(error);
  }
});

router.delete('/students/:id/courses/:courseId', async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id, courseId } = req.params;

    const assigned = await prisma.studentCourse.findUnique({
      where: {
        studentId_courseId: {
          studentId: id,
          courseId: courseId
        }
      }
    });

    if (!assigned) {
      res.status(404).json({ status: 'error', message: 'Course assignment not found for this student' });
      return;
    }

    await prisma.studentCourse.delete({
      where: {
        studentId_courseId: {
          studentId: id,
          courseId: courseId
        }
      }
    });

    res.status(200).json({ status: 'success', message: 'Course assignment removed successfully' });
  } catch (error) {
    next(error);
  }
});

// ==================== COURSES CRUD ====================
router.post('/courses', validate(courseCreateSchema), async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { title, description, image } = req.body;

    const course = await prisma.course.create({
      data: { title, description, image }
    });

    res.status(201).json({ status: 'success', message: 'Course created successfully', data: course });
  } catch (error) {
    next(error);
  }
});

router.put('/courses/:id', validate(courseCreateSchema), async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, description, image } = req.body;

    const course = await prisma.course.findUnique({ where: { id } });
    if (!course) {
      res.status(404).json({ status: 'error', message: 'Course not found' });
      return;
    }

    const updated = await prisma.course.update({
      where: { id },
      data: { title, description, image }
    });

    res.status(200).json({ status: 'success', message: 'Course updated successfully', data: updated });
  } catch (error) {
    next(error);
  }
});

router.delete('/courses/:id', async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const course = await prisma.course.findUnique({ where: { id } });
    if (!course) {
      res.status(404).json({ status: 'error', message: 'Course not found' });
      return;
    }

    await prisma.course.delete({ where: { id } });
    res.status(200).json({ status: 'success', message: 'Course deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// ==================== LESSONS CRUD ====================
router.post('/lessons', validate(lessonCreateSchema), async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { courseId, title, description, videoUrl, pdfUrl, lessonOrder } = req.body;

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      res.status(404).json({ status: 'error', message: 'Course not found' });
      return;
    }

    const lesson = await prisma.lesson.create({
      data: {
        courseId,
        title,
        description,
        videoUrl,
        pdfUrl,
        lessonOrder
      }
    });

    res.status(201).json({ status: 'success', message: 'Lesson added successfully', data: lesson });
  } catch (error) {
    next(error);
  }
});

router.put('/lessons/:id', validate(lessonUpdateSchema), async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, description, videoUrl, pdfUrl, lessonOrder } = req.body;

    const lesson = await prisma.lesson.findUnique({ where: { id } });
    if (!lesson) {
      res.status(404).json({ status: 'error', message: 'Lesson not found' });
      return;
    }

    const updated = await prisma.lesson.update({
      where: { id },
      data: {
        title,
        description,
        videoUrl,
        pdfUrl,
        lessonOrder
      }
    });

    res.status(200).json({ status: 'success', message: 'Lesson updated successfully', data: updated });
  } catch (error) {
    next(error);
  }
});

router.delete('/lessons/:id', async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const lesson = await prisma.lesson.findUnique({ where: { id } });
    if (!lesson) {
      res.status(404).json({ status: 'error', message: 'Lesson not found' });
      return;
    }

    await prisma.lesson.delete({ where: { id } });
    res.status(200).json({ status: 'success', message: 'Lesson deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// ==================== ANNOUNCEMENTS CRUD ====================
router.post('/announcements', validate(announcementCreateSchema), async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { title, content } = req.body;

    const announcement = await prisma.announcement.create({
      data: { title, content }
    });

    res.status(201).json({ status: 'success', message: 'Announcement published successfully', data: announcement });
  } catch (error) {
    next(error);
  }
});

router.put('/announcements/:id', validate(announcementCreateSchema), async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, content } = req.body;

    const announcement = await prisma.announcement.findUnique({ where: { id } });
    if (!announcement) {
      res.status(404).json({ status: 'error', message: 'Announcement not found' });
      return;
    }

    const updated = await prisma.announcement.update({
      where: { id },
      data: { title, content }
    });

    res.status(200).json({ status: 'success', message: 'Announcement updated successfully', data: updated });
  } catch (error) {
    next(error);
  }
});

router.delete('/announcements/:id', async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const announcement = await prisma.announcement.findUnique({ where: { id } });
    if (!announcement) {
      res.status(404).json({ status: 'error', message: 'Announcement not found' });
      return;
    }

    await prisma.announcement.delete({ where: { id } });
    res.status(200).json({ status: 'success', message: 'Announcement deleted successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;
