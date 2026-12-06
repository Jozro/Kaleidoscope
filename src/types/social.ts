export interface StudentProfile {
  id: string;
  fullName: string;
  username: string;
  schoolId: string;
  institution: string;
  avatarUrl: string;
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
