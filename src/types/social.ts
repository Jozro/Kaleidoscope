export const PROFILE_ROLES = [
  "student",
  "teacher",
  "admin",
  "father",
  "mother",
  "legal_representative",
  "family_member",
  "other",
] as const;

export type ProfileRole = (typeof PROFILE_ROLES)[number];
export type VerificationStatus = "pending" | "approved" | "rejected" | "suspended";

export interface StudentProfile {
  id: string;
  fullName: string;
  username: string;
  schoolId: string;
  institution: string;
  avatarUrl: string;
  profileType: ProfileRole;
  relationWithStudent: string | null;
}

export interface PostComment {
  id: string;
  authorId?: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string;
  content: string;
  imageUrl?: string;
  createdAt: string;
  likesCount: number;
  likedByCurrentUser: boolean;
  comments: PostComment[];
}
