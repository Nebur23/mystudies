export type Course = {
    slug: string;
    id: string;
    description: string | null;
    level: "olevel" | "alevel";
    title: string;
    thumbnailUrl: string | null;
    subject: string;
}

export type CourseProgressEntry = {
    lessonId: string;
    watchedSeconds: number;
    completed: boolean;
    lastWatchedAt: string | Date | null;
}

export type CourseProgressMap = Record<string, CourseProgressEntry>;

export type CourseLesson = {
    id: string;
    title: string;
    youtubeVideoId: string;
    duration: number | null;
    order: number;
    resources: { pdfUrl?: string; practiceQuizId?: string } | null;
}

export type CourseModule = {
    id: string;
    title: string;
    order: number;
    lessons: CourseLesson[];
}

export type CourseDetails = Pick<Course, "id" | "slug" | "title" | "description" | "level" | "subject"> & {
    modules: CourseModule[];
}

export type CourseDetailsResponse = {
    course: CourseDetails;
    progressMap: CourseProgressMap;
    nextLessonId: string | null;
    progressPercent: number;
    totalLessons: number;
    completedCount: number;
    currentUserId: string;
}