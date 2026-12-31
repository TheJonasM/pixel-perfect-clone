export type CommunityRelation = "friend" | "pending_incoming" | "pending_outgoing" | "suggested";
export type CommunityAudience = "community" | "friends";
export type StoryKind = "urgent_search" | "reunion" | "moment";
export type PostCategory = "general" | "reunion" | "moment" | "playdate" | "tip";
export type PostMediaType = "image" | "video" | "gif" | "none";
export type ReactionType = "love" | "paw" | "joy" | "support";
export type StoryFilter = "original" | "warm" | "sunset" | "cine" | "bw" | "vivid" | "polaroid" | "neon";
/** "collage" is the two-column before/after; "rows" stacks two photos. */
export type StoryLayout = "single" | "collage" | "rows" | "trio" | "grid";
export type StickerPosition = "top" | "middle" | "bottom";
export type PollTheme = "pawfinds" | "sunset" | "forest" | "night";
export type PollBarStyle = "rounded" | "cards" | "glow";

export interface CommunityMember {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  neighborhood: string;
  petName: string;
  petBreed: string;
  petAvatar: string;
  petTemperament: string;
  badge: string;
  relation: CommunityRelation;
  isTrustCircle: boolean;
  mutualFriends: number;
  verified: boolean;
  /** Favorite park, used to show pet affinity. */
  park: string;
  walkInviteSent?: boolean;
}

export interface CommunityStory {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  audience: CommunityAudience;
  kind: StoryKind;
  /** Empty for text-only stories. */
  image: string;
  caption: string;
  location: string;
  createdAtLabel: string;
  createdAt?: string;
  musicTrack?: { title: string; artist: string };
  viewed: boolean;
  /** Alert behind an urgent search. */
  alertId?: string;
  replies?: string[];
  layout?: StoryLayout;
  /** Second photo of a collage; `image` holds the first. */
  secondImage?: string;
  /** Third and fourth photos of the larger collages. */
  moreImages?: string[];
  filter?: StoryFilter;
  stickerAt?: StickerPosition;
  reaction?: ReactionType;
}

export interface CommunityComment {
  id: string;
  authorName: string;
  authorAvatar: string;
  text?: string;
  /** Spanish version of a text written in another language. */
  translation?: string;
  /** Id of a scene in the GIF catalog. */
  gifUrl?: string;
  imageUrl?: string;
  createdAtLabel: string;
  createdAt?: string;
}

export interface CommunityPoll {
  question: string;
  options: { id: string; label: string; votes: number }[];
  userVotedOptionId?: string;
  theme?: PollTheme;
  barStyle?: PollBarStyle;
}

export interface CommunityPlaydate {
  place: string;
  dateLabel: string;
  attendeesCount: number;
  joined: boolean;
  attendees?: { name: string; avatar: string }[];
}

export interface CommunityTrack {
  title: string;
  artist: string;
  duration: string;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  authorBadge: string;
  audience: CommunityAudience;
  category: PostCategory;
  petTag?: { name: string; breed: string; avatar: string };
  text: string;
  /** Spanish version of a text written in another language. */
  translation?: string;
  mediaType: PostMediaType;
  /** Image or video source; for GIFs, the id of a catalog scene or an uploaded file. */
  mediaUrl?: string;
  musicTrack?: CommunityTrack;
  reunionBadge?: string;
  poll?: CommunityPoll;
  playdate?: CommunityPlaydate;
  reactions: Record<ReactionType, number>;
  userReaction?: ReactionType;
  saved: boolean;
  reported?: boolean;
  comments: CommunityComment[];
  createdAtLabel: string;
  createdAt?: string;
}

export interface CommunityGif {
  id: string;
  title: string;
  image: string;
  motion: "bounce" | "wiggle" | "zoom" | "sway" | "pan" | "pulse";
}
