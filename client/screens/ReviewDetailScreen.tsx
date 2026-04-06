import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  TextInput,
  FlatList,
  ActivityIndicator,
  Alert,
  Platform,
  Share,
} from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { RatingStars } from "@/components/RatingStars";
import { Button } from "@/components/Button";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@/lib/query-client";
import { LogoLoader } from "@/components/LogoLoader";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type ReviewDetailRouteProp = RouteProp<RootStackParamList, "ReviewDetail">;

interface Comment {
  id: string;
  userId: string;
  reviewId: string;
  content: string;
  createdAt: string;
  user?: {
    id: string;
    username: string;
    displayName?: string;
    avatarUrl?: string;
  };
}

interface RatingRowProps {
  label: string;
  rating: number;
  delay?: number;
}

function RatingRow({ label, rating, delay = 0 }: RatingRowProps) {
  const displayRating = Number.isInteger(rating) ? rating : rating.toFixed(1);
  return (
    <Animated.View 
      entering={FadeInDown.delay(delay).springify()}
      style={styles.ratingRow}
    >
      <ThemedText style={styles.ratingLabel}>{label}</ThemedText>
      <View style={styles.ratingValueContainer}>
        <RatingStars rating={rating} size={18} />
        <ThemedText style={styles.ratingValue}>{displayRating}/5</ThemedText>
      </View>
    </Animated.View>
  );
}

export default function ReviewDetailScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<ReviewDetailRouteProp>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const routeReview = route.params?.review;
  const routeReviewId = (route.params as any)?.reviewId;

  const [review, setReview] = useState(routeReview);
  const [isLoadingReview, setIsLoadingReview] = useState(!routeReview);
  const [isLiked, setIsLiked] = useState(routeReview?.isLiked || false);
  const [likesCount, setLikesCount] = useState(routeReview?.likesCount || 0);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsCount, setCommentsCount] = useState(routeReview?.commentsCount || 0);
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [isPostingComment, setIsPostingComment] = useState(false);

  useEffect(() => {
    if (!routeReview && routeReviewId) {
      (async () => {
        try {
          const response = await fetch(`${getApiUrl()}/api/reviews/${routeReviewId}`);
          if (response.ok) {
            const data = await response.json();
            const r = data.review;
            if (r) {
              const mapped = {
                id: r.id,
                userId: r.userId,
                artistName: r.artistName,
                venueName: r.venueName,
                venueId: r.venueId,
                concertDate: r.concertDate,
                rating: r.rating,
                ratings: r.ratings,
                content: r.content || "",
                photos: r.photos || [],
                createdAt: r.createdAt,
                likesCount: r.likesCount || 0,
                commentsCount: r.commentsCount || 0,
                isLiked: false,
                user: r.user,
              };
              setReview(mapped as any);
              setLikesCount(mapped.likesCount);
              setCommentsCount(mapped.commentsCount);
            }
          }
        } catch (error) {
          console.error("Failed to load review:", error);
        } finally {
          setIsLoadingReview(false);
        }
      })();
    }
  }, [routeReview, routeReviewId]);

  if (isLoadingReview || !review) {
    return (
      <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
        <LogoLoader fullScreen />
      </View>
    );
  }

  const handleLike = async () => {
    if (!user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    try {
      const method = isLiked ? "DELETE" : "POST";
      await fetch(`${getApiUrl()}/api/reviews/${review.id}/like`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      });
      
      setIsLiked(!isLiked);
      setLikesCount(isLiked ? likesCount - 1 : likesCount + 1);
    } catch (error) {
      console.error("Failed to toggle like:", error);
    }
  };

  const loadComments = async () => {
    setIsLoadingComments(true);
    try {
      const response = await fetch(`${getApiUrl()}/api/reviews/${review.id}/comments`);
      const data = await response.json();
      setComments(data.comments || []);
    } catch (error) {
      console.error("Failed to load comments:", error);
    } finally {
      setIsLoadingComments(false);
    }
  };

  const handleToggleComments = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!showComments) {
      loadComments();
    }
    setShowComments(!showComments);
  };

  const handlePostComment = async () => {
    if (!user || !newComment.trim()) return;
    
    setIsPostingComment(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    try {
      const response = await fetch(`${getApiUrl()}/api/reviews/${review.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, content: newComment.trim() }),
      });
      
      const data = await response.json();
      if (data.comment) {
        setComments([data.comment, ...comments]);
        setCommentsCount(commentsCount + 1);
        setNewComment("");
      }
    } catch (error) {
      console.error("Failed to post comment:", error);
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await fetch(`${getApiUrl()}/api/comments/${commentId}`, {
        method: "DELETE",
      });
      setComments(comments.filter(c => c.id !== commentId));
      setCommentsCount(Math.max(0, commentsCount - 1));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Failed to delete comment:", error);
    }
  };

  const handleShare = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    const shareText = `Check out this concert review of ${review.artistName} at ${review.venueName} on ConcertCritic!\n\nRating: ${ratings.overall}/5 stars\n\n"${review.content || 'Great show!'}"\n\nconcertcritic://review/${review.id}`;
    
    if (Platform.OS === "web") {
      if (navigator.share) {
        try {
          await navigator.share({
            title: `${review.artistName} Concert Review`,
            text: shareText,
          });
        } catch (error) {
          console.log("Share cancelled");
        }
      } else {
        await navigator.clipboard.writeText(shareText);
        Alert.alert("Copied!", "Review copied to clipboard");
      }
    } else {
      try {
        await Share.share({
          message: shareText,
          title: `${review.artistName} Concert Review`,
        });
      } catch (error) {
        console.error("Share error:", error);
      }
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatCommentDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const ratings = review.ratings || {
    overall: review.rating,
    performance: review.rating,
    soundQuality: review.rating,
    venue: review.rating,
    valueForMoney: review.rating,
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: insets.bottom + Spacing["3xl"],
        paddingHorizontal: Spacing.lg,
      }}
    >
      <Animated.View entering={FadeInUp.springify()} style={styles.header}>
        <Pressable 
          style={styles.userInfo}
          onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
        >
          <View style={styles.avatar}>
            <Feather name="user" size={24} color={Colors.dark.textSecondary} />
          </View>
          <View>
            <ThemedText style={styles.displayName}>
              {review.user?.displayName || "Anonymous"}
            </ThemedText>
            <ThemedText style={styles.username}>
              @{review.user?.username || "user"}
            </ThemedText>
          </View>
        </Pressable>
      </Animated.View>

      <Animated.View 
        entering={FadeInDown.delay(100).springify()} 
        style={styles.concertCard}
      >
        <View style={styles.concertHeader}>
          <Feather name="music" size={24} color={Colors.dark.primary} />
          <ThemedText style={styles.artistName}>{review.artistName}</ThemedText>
        </View>
        <View style={styles.concertDetails}>
          <View style={styles.detailRow}>
            <Feather name="map-pin" size={16} color={Colors.dark.textSecondary} />
            <ThemedText style={styles.detailText}>{review.venueName}</ThemedText>
          </View>
          <View style={styles.detailRow}>
            <Feather name="calendar" size={16} color={Colors.dark.textSecondary} />
            <ThemedText style={styles.detailText}>
              {formatDate(review.concertDate)}
            </ThemedText>
          </View>
        </View>
      </Animated.View>

      <Animated.View 
        entering={FadeInDown.delay(200).springify()} 
        style={styles.ratingsSection}
      >
        <ThemedText style={styles.sectionTitle}>Rating Breakdown</ThemedText>
        <View style={styles.ratingsCard}>
          <RatingRow label="Overall Rating" rating={ratings.overall} delay={250} />
          <RatingRow label="Performance" rating={ratings.performance} delay={300} />
          <RatingRow label="Sound Quality" rating={ratings.soundQuality} delay={350} />
          <RatingRow label="Venue" rating={ratings.venue} delay={400} />
          <RatingRow label="Value for Money" rating={ratings.valueForMoney} delay={450} />
        </View>
      </Animated.View>

      {review.content ? (
        <Animated.View 
          entering={FadeInDown.delay(500).springify()} 
          style={styles.reviewSection}
        >
          <ThemedText style={styles.sectionTitle}>Review</ThemedText>
          <View style={styles.reviewCard}>
            <ThemedText style={styles.reviewContent}>{review.content}</ThemedText>
          </View>
        </Animated.View>
      ) : null}

      <Animated.View 
        entering={FadeInDown.delay(600).springify()} 
        style={styles.actionsSection}
      >
        <Pressable
          onPress={handleLike}
          style={[styles.actionButton, isLiked && styles.actionButtonActive]}
          testID="button-like"
        >
          <Feather
            name="heart"
            size={20}
            color={isLiked ? "#E84855" : Colors.dark.text}
          />
          <ThemedText style={[styles.actionText, isLiked && styles.actionTextActive]}>
            {likesCount} {likesCount === 1 ? "like" : "likes"}
          </ThemedText>
        </Pressable>

        <Pressable 
          style={[styles.actionButton, showComments && styles.actionButtonActive]}
          onPress={handleToggleComments}
          testID="button-comments"
        >
          <Feather name="message-circle" size={20} color={showComments ? Colors.dark.primary : Colors.dark.text} />
          <ThemedText style={[styles.actionText, showComments && { color: Colors.dark.primary }]}>
            {commentsCount} comments
          </ThemedText>
        </Pressable>

        <Pressable style={styles.actionButton} onPress={handleShare} testID="button-share">
          <Feather name="share" size={20} color={Colors.dark.text} />
          <ThemedText style={styles.actionText}>Share</ThemedText>
        </Pressable>

        {user && user.id === review.userId ? (
          <Pressable 
            style={styles.actionButton} 
            onPress={() => navigation.navigate("EditReview", { review })} 
            testID="button-edit"
          >
            <Feather name="edit-2" size={20} color={Colors.dark.text} />
            <ThemedText style={styles.actionText}>Edit</ThemedText>
          </Pressable>
        ) : null}
      </Animated.View>

      {showComments ? (
        <Animated.View 
          entering={FadeInDown.springify()} 
          style={styles.commentsSection}
        >
          <View style={styles.commentInputContainer}>
            <TextInput
              style={styles.commentInput}
              placeholder="Write a comment..."
              placeholderTextColor={Colors.dark.textSecondary}
              value={newComment}
              onChangeText={setNewComment}
              multiline
              testID="input-comment"
            />
            <Pressable
              style={[
                styles.postCommentButton,
                (!newComment.trim() || isPostingComment) && styles.postCommentButtonDisabled,
              ]}
              onPress={handlePostComment}
              disabled={!newComment.trim() || isPostingComment}
              testID="button-post-comment"
            >
              {isPostingComment ? (
                <ActivityIndicator size="small" color={Colors.dark.text} />
              ) : (
                <Feather name="send" size={18} color={Colors.dark.text} />
              )}
            </Pressable>
          </View>

          {isLoadingComments ? (
            <ActivityIndicator size="small" color={Colors.dark.primary} style={styles.loadingComments} />
          ) : comments.length > 0 ? (
            <View style={styles.commentsList}>
              {comments.map((comment) => (
                <View key={comment.id} style={styles.commentItem}>
                  <View style={styles.commentHeader}>
                    <View style={styles.commentAvatar}>
                      <Feather name="user" size={14} color={Colors.dark.textSecondary} />
                    </View>
                    <View style={styles.commentMeta}>
                      <ThemedText style={styles.commentUsername}>
                        {comment.user?.displayName || comment.user?.username || "User"}
                      </ThemedText>
                      <ThemedText style={styles.commentTime}>
                        {formatCommentDate(comment.createdAt)}
                      </ThemedText>
                    </View>
                    {user && comment.userId === user.id ? (
                      <Pressable
                        onPress={() => handleDeleteComment(comment.id)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Feather name="trash-2" size={14} color={Colors.dark.error} />
                      </Pressable>
                    ) : null}
                  </View>
                  <ThemedText style={styles.commentContent}>{comment.content}</ThemedText>
                </View>
              ))}
            </View>
          ) : (
            <ThemedText style={styles.noComments}>No comments yet. Be the first!</ThemedText>
          )}
        </Animated.View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    marginBottom: Spacing.xl,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.dark.backgroundSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  displayName: {
    fontSize: 17,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  username: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
  concertCard: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
    borderLeftWidth: 4,
    borderLeftColor: Colors.dark.primary,
  },
  concertHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  artistName: {
    fontSize: 22,
    fontWeight: "700",
    color: Colors.dark.text,
  },
  concertDetails: {
    gap: Spacing.sm,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  detailText: {
    fontSize: 15,
    color: Colors.dark.textSecondary,
  },
  ratingsSection: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.dark.text,
    marginBottom: Spacing.md,
  },
  ratingsCard: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
  },
  ratingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  ratingLabel: {
    fontSize: 15,
    color: Colors.dark.text,
  },
  ratingValueContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  ratingValue: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.dark.textSecondary,
    minWidth: 35,
    textAlign: "right",
  },
  reviewSection: {
    marginBottom: Spacing.xl,
  },
  reviewCard: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
  },
  reviewContent: {
    fontSize: 16,
    color: Colors.dark.text,
    lineHeight: 24,
  },
  actionsSection: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  actionButtonActive: {
    backgroundColor: "rgba(232, 72, 85, 0.1)",
  },
  actionText: {
    fontSize: 14,
    color: Colors.dark.text,
  },
  actionTextActive: {
    color: "#E84855",
  },
  commentsSection: {
    marginTop: Spacing.xl,
  },
  commentInputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  commentInput: {
    flex: 1,
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    color: Colors.dark.text,
    fontSize: 15,
    minHeight: 44,
    maxHeight: 100,
  },
  postCommentButton: {
    backgroundColor: Colors.dark.primary,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  postCommentButtonDisabled: {
    opacity: 0.5,
  },
  loadingComments: {
    marginVertical: Spacing.lg,
  },
  commentsList: {
    gap: Spacing.md,
  },
  commentItem: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  commentHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  commentAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.dark.border,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.sm,
  },
  commentMeta: {
    flex: 1,
  },
  commentUsername: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  commentTime: {
    fontSize: 12,
    color: Colors.dark.textSecondary,
  },
  commentContent: {
    fontSize: 14,
    color: Colors.dark.text,
    lineHeight: 20,
  },
  noComments: {
    textAlign: "center",
    color: Colors.dark.textSecondary,
    marginVertical: Spacing.lg,
  },
});
