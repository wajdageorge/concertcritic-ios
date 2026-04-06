import React, { useState, useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  Pressable,
  Image,
  RefreshControl,
} from "react-native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as WebBrowser from "expo-web-browser";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ThemedText } from "@/components/ThemedText";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { getApiUrl } from "@/lib/query-client";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";

interface NewsArticle {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  imageUrl: string | null;
}

function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours < 1) return "Just now";
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

async function fetchNews(): Promise<NewsArticle[]> {
  const url = new URL("/api/news", getApiUrl());
  const response = await fetch(url.toString());
  if (!response.ok) throw new Error("Failed to fetch news");
  const data = await response.json();
  return data.articles || [];
}

export default function NewsScreen() {
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { data: articles = [], isLoading } = useQuery<NewsArticle[]>({
    queryKey: ["/api/news"],
    queryFn: fetchNews,
    staleTime: 5 * 60 * 1000,
  });

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ["/api/news"] });
    setIsRefreshing(false);
  }, [queryClient]);

  const handleArticlePress = async (article: NewsArticle) => {
    if (!article.url) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await WebBrowser.openBrowserAsync(article.url, {
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.AUTOMATIC,
      toolbarColor: Colors.dark.backgroundDefault,
    });
  };

  const renderItem = ({ item, index }: { item: NewsArticle; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 30).springify()}>
      <Pressable
        style={styles.articleCard}
        onPress={() => handleArticlePress(item)}
        testID={`news-article-${index}`}
      >
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.articleImage} />
        ) : (
          <View style={[styles.articleImage, styles.imagePlaceholder]} />
        )}
        <View style={styles.articleContent}>
          <View style={styles.articleMeta}>
            <ThemedText style={styles.sourceLabel}>{item.source}</ThemedText>
            <ThemedText style={styles.dateLabel}>{formatDate(item.publishedAt)}</ThemedText>
          </View>
          <ThemedText style={styles.articleTitle} numberOfLines={3}>{item.title}</ThemedText>
        </View>
      </Pressable>
    </Animated.View>
  );

  if (isLoading && !isRefreshing) {
    return (
      <View
        style={[
          styles.skeletonContainer,
          {
            paddingTop: headerHeight + Spacing.xl,
            paddingBottom: tabBarHeight + Spacing.xl,
            backgroundColor: Colors.dark.backgroundRoot,
          },
        ]}
      >
        <SkeletonLoader type="concert" count={6} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
      <FlatList
        data={articles}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: tabBarHeight + Spacing.xl,
          paddingHorizontal: Spacing.lg,
          flexGrow: 1,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.dark.primary}
            progressViewOffset={headerHeight + 20}
          />
        }
        ListEmptyComponent={
          <EmptyState
            image={require("../../assets/images/empty-feed.png")}
            title="No news right now"
            message="Pull down to refresh and check for the latest music news"
          />
        }
        testID="news-list"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  skeletonContainer: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  articleCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    overflow: "hidden",
  },
  articleImage: {
    width: 100,
    height: 100,
    backgroundColor: Colors.dark.backgroundTertiary,
    flexShrink: 0,
  },
  imagePlaceholder: {
    backgroundColor: Colors.dark.backgroundTertiary,
  },
  articleContent: {
    flex: 1,
    padding: Spacing.md,
    justifyContent: "space-between",
    minHeight: 100,
  },
  articleMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xs,
  },
  sourceLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.dark.primary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  dateLabel: {
    fontSize: 12,
    color: Colors.dark.textSecondary,
  },
  articleTitle: {
    fontSize: 15,
    fontWeight: "500",
    color: Colors.dark.text,
    lineHeight: 20,
  },
});
