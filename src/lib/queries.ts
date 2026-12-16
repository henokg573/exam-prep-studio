import { queryOptions } from "@tanstack/react-query";
import { getBookmarks, getDashboard, getExam } from "./exam.functions";

export function dashboardQueryOptions() {
  return queryOptions({
    queryKey: ["dashboard"],
    queryFn: () => getDashboard(),
    staleTime: 15_000,
  });
}

export function examQueryOptions(attemptId: string) {
  return queryOptions({
    queryKey: ["exam", attemptId],
    queryFn: () => getExam({ data: { attemptId } }),
    staleTime: 0,
  });
}

export function bookmarksQueryOptions() {
  return queryOptions({
    queryKey: ["bookmarks"],
    queryFn: () => getBookmarks(),
    staleTime: 15_000,
  });
}
