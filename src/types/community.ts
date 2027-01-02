export type CommunityRelation = "friend" | "pending_incoming" | "pending_outgoing" | "suggested";
export type CommunityAudience = "community" | "friends";
export type StoryKind = "urgent_search" | "reunion" | "moment";
export type PostCategory = "general" | "reunion" | "moment" | "playdate" | "tip";
export type PostMediaType = "image" | "video" | "gif" | "none";
export type ReactionType = "love" | "paw" | "joy" | "care";
export type StoryFilter = "original" | "warm" | "sunset" | "cine" | "bw" | "vivid" | "polaroid" | "neon";
/** "collage" is the two-column before/after; "rows" stacks two photos. */
export type StoryLayout = "single" | "collage" | "rows" | "trio" | "grid";
export type StickerPosition = "top" | "middle" | "bottom";
export type PollTheme = "pawfinds" | "sunset" | "forest" | "night";
export type PollBarStyle = "rounded" | "cards" | "glow";

export interface CaptionCue {
  /** Seconds from the start of the video. */
  start: number;
  end: number;
  text: string;
}

/** Shape shared with a Firestore document whose files live in Cloud Storage. */
export interface CommunityMediaAsset {
  id: string;
  authorId: string;
  createdAt: string;
  updatedAt: string;
  mediaUrl: string;
  /** Empty when there is no poster; the player then shows a video frame. */
  thumbnailUrl: string;
  durationSec: number;
}

export interface CommunityVideo extends CommunityMediaAsset {
  captions: CaptionCue[];
}

export interface CommunityShort extends CommunityVideo {
  title: string;
  caption: string;
  hashtags: string[];
  audience: CommunityAudience;
  petTag?: CommunityPetTag;
  aiGenerated?: boolean;
  views: number;
  shares: number;
  reactions: Record<ReactionType, number>;
  userReaction?: ReactionType;
  saved: boolean;
  hidden?: boolean;
  reportReason?: string;
  reportCount?: number;
  /** Hidden by Trust & Safety; unlike `hidden`, the reader cannot undo it. */
  moderationHidden?: boolean;
  comments: CommunityComment[];
  pinnedCommentId?: string;
}

export interface SponsoredAd extends CommunityMediaAsset {
  /** The verified ally paying for the ad; equals `authorId`. */
  organizationId: string;
  mediaType: "image" | "video";
  placement: "feed" | "rail";
  advertiser: string;
  neighborhood: string;
  distanceKm: number;
  title: string;
  body: string;
  benefit: string;
  cta: string;
}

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

/** Pet fields that are safe to publish; never contacts or medical data. */
export interface PublicCommunityPet {
  /** Only the user's own pets have a profile and a public passport. */
  id?: string;
  pawfindsId?: string;
  name: string;
  breed: string;
  photoUrl: string;
}

/** Public document `publicProfiles/{userId}`. Email and phone stay in the private `users/{userId}`. */
export interface PublicCommunityProfile {
  userId: string;
  displayName: string;
  handle: string;
  avatarUrl: string;
  coverUrl: string;
  /** Vertical framing of the cover, from 0 (top) to 100 (bottom). */
  coverPositionY: number;
  avatarRing: AvatarRing;
  links: ProfileLink[];
  /** Contact data of an organization's profile. */
  business?: BusinessInfo;
  bio: string;
  city: string;
  badge: string;
  verified: boolean;
  rescues: number;
  /** Public profiles of this person's Manada. */
  manadaIds: string[];
  pets: PublicCommunityPet[];
  accountType: "person" | "organization";
  organizationId?: string;
  /** Short pet-friendly status shown under the name. */
  liveStatus: string;
  visibility: ProfileVisibility;
  pinnedPostId?: string;
  medals: ProfileMedal[];
  testimonials: ProfileTestimonial[];
}

export type ProfileVisibility = "community" | "friends";

export type AvatarRing = "classic" | "pawfinds" | "emerald" | "sunset";

export type ProfileLinkKind = "instagram" | "tiktok" | "web" | "whatsapp";

export interface ProfileLink {
  kind: ProfileLinkKind;
  /** Always an http(s) address. */
  url: string;
}

export interface BusinessInfo {
  address: string;
  hoursText: string;
  phone: string;
  whatsapp: string;
}

/** A named collection of stories shown on the profile. */
export interface HighlightCollection {
  id: string;
  title: string;
  storyIds: string[];
  coverStoryId: string;
}

export type ProfileMedal = "Guardián del Barrio" | "Rescatista" | "Aliado Verificado";

export interface ProfileTestimonial {
  id: string;
  authorName: string;
  authorAvatar: string;
  text: string;
}

/** Edits of the Community profile only; the private account is never touched. */
export type PublicProfileEdits = Partial<
  Pick<PublicCommunityProfile, "coverUrl" | "avatarUrl" | "bio" | "city" | "liveStatus" | "visibility" | "pinnedPostId" | "coverPositionY" | "avatarRing" | "links"> & {
    /** Saved by earlier versions; `highlights` replaces it. */
    highlightedStoryIds: string[];
    highlights: HighlightCollection[];
  }
>;

export interface ProfileHighlight {
  id: string;
  title: string;
  cover: string;
  coverStory: CommunityStory;
  stories: CommunityStory[];
}

export interface CreatorAnalytics {
  shortViews: number;
  storyViews: number;
  promotedViews: number;
  weeklyReach: { day: string; value: number }[];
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
  /** Highlight collection this story belongs to. */
  album?: string;
  views?: number;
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
  /** Root comment of the thread this reply belongs to. */
  parentId?: string;
  authorBadge?: string;
  reactions?: Partial<Record<ReactionType, number>>;
  userReaction?: ReactionType;
}

export interface CommunityPetTag {
  /** Present only for the user's own pets, which have a profile page. */
  id?: string;
  name: string;
  breed: string;
  avatar: string;
}

export interface CommunitySharedPost {
  id: string;
  authorName: string;
  authorAvatar: string;
  text: string;
  image?: string;
  /** Set when the quoted publication is a Short. */
  isShort?: boolean;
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
  petTag?: CommunityPetTag;
  petTags?: CommunityPetTag[];
  text: string;
  /** Spanish version of a text written in another language. */
  translation?: string;
  mediaType: PostMediaType;
  /** Image or video source; for GIFs, the id of a catalog scene or an uploaded file. */
  mediaUrl?: string;
  /** Metadata of a video publication. */
  video?: CommunityVideo;
  updatedAt?: string;
  /** Two to six photos; `mediaUrl` keeps the first one. */
  mediaUrls?: string[];
  beforeAfter?: boolean;
  aiGenerated?: boolean;
  /** Town where it was published, for the nearby feed. */
  location?: string;
  sharedPost?: CommunitySharedPost;
  shares?: number;
  pinnedCommentId?: string;
  hidden?: boolean;
  reportReason?: string;
  reportCount?: number;
  /** Hidden by Trust & Safety; unlike `hidden`, the reader cannot undo it. */
  moderationHidden?: boolean;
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
