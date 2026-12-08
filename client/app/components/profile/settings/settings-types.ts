export type SettingsProfile = {
  displayName: string;
  username: string;
  bio: string | null;
  school: string | null;
  region: string | null;
  subjects: string[] | null;
  level: string;
  avatarUrl: string | null;
  isPublic: boolean | null;
  showStats: boolean | null;
  showSubjects: boolean | null;
  showBadges: boolean | null;
  allowDirectMessages: boolean | null;
  allowFriendRequests: boolean | null;
};

export type ProfileCompletion = {
  score: number;
};
