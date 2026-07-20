import { Router, Response, NextFunction } from 'express';
import prisma from '../db';
import { protect, AuthRequest } from '../middleware/auth';

const router = Router();

// Protect all student routes
router.use(protect);

// 1. GET MY ASSIGNED COURSES
router.get('/courses', async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Not authenticated.' });
      return;
    }

    // Find all courses assigned to this student
    const assigned = await prisma.studentCourse.findMany({
      where: { studentId: req.user.id },
      include: {
        course: {
          include: {
            lessons: {
              select: { id: true }
            }
          }
        }
      }
    });

    const courses = await Promise.all(assigned.map(async (item) => {
      const course = item.course;
      const lessonIds = course.lessons.map(l => l.id);

      // Get count of completed lessons
      const completedCount = await prisma.lessonProgress.count({
        where: {
          studentId: req.user!.id,
          lessonId: { in: lessonIds },
          completed: true
        }
      });

      const totalLessons = lessonIds.length;
      const progressPercent = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

      return {
        id: course.id,
        title: course.title,
        description: course.description,
        image: course.image,
        assignedAt: item.createdAt,
        totalLessons,
        completedCount,
        progressPercent
      };
    }));

    res.status(200).json({ status: 'success', data: courses });
  } catch (error) {
    next(error);
  }
});

// 2. GET COURSE DETAILS AND LESSONS LIST
router.get('/courses/:id', async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Not authenticated.' });
      return;
    }

    const { id } = req.params;

    // Check if course is assigned to this student
    const isAssigned = await prisma.studentCourse.findUnique({
      where: {
        studentId_courseId: {
          studentId: req.user.id,
          courseId: id
        }
      }
    });

    if (!isAssigned) {
      res.status(403).json({ status: 'error', message: 'Access denied. Course not assigned to you.' });
      return;
    }

    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        lessons: {
          orderBy: { lessonOrder: 'asc' }
        }
      }
    });

    if (!course) {
      res.status(404).json({ status: 'error', message: 'Course not found.' });
      return;
    }

    // Get progress details for each lesson
    const lessonsWithProgress = await Promise.all(course.lessons.map(async (lesson) => {
      const progress = await prisma.lessonProgress.findUnique({
        where: {
          studentId_lessonId: {
            studentId: req.user!.id,
            lessonId: lesson.id
          }
        }
      });

      return {
        ...lesson,
        completed: progress ? progress.completed : false,
        watchedAt: progress ? progress.watchedAt : null
      };
    }));

    res.status(200).json({
      status: 'success',
      data: {
        course: {
          id: course.id,
          title: course.title,
          description: course.description,
          image: course.image
        },
        lessons: lessonsWithProgress
      }
    });
  } catch (error) {
    next(error);
  }
});

// 3. GET SINGLE LESSON DETAILS
router.get('/lessons/:id', async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Not authenticated.' });
      return;
    }

    const { id } = req.params;

    // Fetch lesson
    const lesson = await prisma.lesson.findUnique({
      where: { id },
      include: { course: true }
    });

    if (!lesson) {
      res.status(404).json({ status: 'error', message: 'Lesson not found.' });
      return;
    }

    // Check if the parent course is assigned to this student
    const isAssigned = await prisma.studentCourse.findUnique({
      where: {
        studentId_courseId: {
          studentId: req.user.id,
          courseId: lesson.courseId
        }
      }
    });

    if (!isAssigned) {
      res.status(403).json({ status: 'error', message: 'Access denied. This lesson belongs to a course not assigned to you.' });
      return;
    }

    // Get or initialize progress
    let progress = await prisma.lessonProgress.findUnique({
      where: {
        studentId_lessonId: {
          studentId: req.user.id,
          lessonId: lesson.id
        }
      }
    });

    if (!progress) {
      progress = await prisma.lessonProgress.create({
        data: {
          studentId: req.user.id,
          lessonId: lesson.id,
          completed: false
        }
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        lesson: {
          id: lesson.id,
          courseId: lesson.courseId,
          title: lesson.title,
          description: lesson.description,
          videoUrl: lesson.videoUrl,
          pdfUrl: lesson.pdfUrl,
          lessonOrder: lesson.lessonOrder,
          courseTitle: lesson.course.title
        },
        progress: {
          completed: progress.completed,
          watchedAt: progress.watchedAt
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// 4. TOGGLE/UPDATE LESSON PROGRESS STATUS
router.post('/lessons/:id/progress', async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Not authenticated.' });
      return;
    }

    const { id } = req.params;
    const { completed } = req.body; // boolean

    const lesson = await prisma.lesson.findUnique({
      where: { id }
    });

    if (!lesson) {
      res.status(404).json({ status: 'error', message: 'Lesson not found.' });
      return;
    }

    // Check course assignment
    const isAssigned = await prisma.studentCourse.findUnique({
      where: {
        studentId_courseId: {
          studentId: req.user.id,
          courseId: lesson.courseId
        }
      }
    });

    if (!isAssigned) {
      res.status(403).json({ status: 'error', message: 'Access denied.' });
      return;
    }

    // Upsert completion progress log
    const progress = await prisma.lessonProgress.upsert({
      where: {
        studentId_lessonId: {
          studentId: req.user.id,
          lessonId: lesson.id
        }
      },
      update: {
        completed: completed ?? true,
        watchedAt: new Date()
      },
      create: {
        studentId: req.user.id,
        lessonId: lesson.id,
        completed: completed ?? true,
        watchedAt: new Date()
      }
    });

    res.status(200).json({
      status: 'success',
      message: progress.completed ? 'Lesson marked as completed' : 'Lesson completion removed',
      data: {
        completed: progress.completed,
        watchedAt: progress.watchedAt
      }
    });
  } catch (error) {
    next(error);
  }
});

// 5. GET LATEST ANNOUNCEMENTS
router.get('/announcements', async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const announcements = await prisma.announcement.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.status(200).json({ status: 'success', data: announcements });
  } catch (error) {
    next(error);
  }
});

export default router;
