export type Friends = {
  id: string;
  title: string;
  subtitle?: string;
  lastActiveAt: string;
  avatar: string;
  isOnline: boolean;
  unreadCount?: number;
  isPinned?: boolean;
  lastMessage?: string;
};

export type FriendshipStatus = "pending" | "accepted" | "rejected" | "blocked";
