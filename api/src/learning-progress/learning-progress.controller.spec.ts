import { Test, TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';
import { LearningProgressController } from './learning-progress.controller.js';
import { LearningProgressService } from './learning-progress.service.js';
import type { UserSession } from '@thallesp/nestjs-better-auth';

describe('LearningProgressController', () => {
  let controller: LearningProgressController;
  const learningProgressService = {
    findUserProgressPerCourse: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LearningProgressController],
      providers: [{ provide: LearningProgressService, useValue: learningProgressService }],
    }).compile();

    controller = module.get<LearningProgressController>(LearningProgressController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('uses the authenticated session instead of accepting one from the request body', () => {
    const courses = [{
      id: 'course-1',
      slug: 'course-1',
      description: null,
      level: 'olevel' as const,
      title: 'Course 1',
      thumbnailUrl: null,
      subject: 'Mathematics',
    }];
    const session = { user: { id: 'student-1' } } as UserSession;

    controller.findUserProgressPerCourse({ courses }, session);

    expect(learningProgressService.findUserProgressPerCourse).toHaveBeenCalledWith(
      courses,
      session,
    );
  });
});
