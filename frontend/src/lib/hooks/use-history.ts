import { listConversations } from "@/lib/api/conversations";
import { listPlans } from "@/lib/api/plans";
import { queryKeys } from "@/lib/query/keys";
import { mergeHistory } from "@/lib/utils/history";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

async function fetchHistory() {
  const [conversations, plans] = await Promise.all([
    listConversations(),
    listPlans(),
  ]);
  return mergeHistory(conversations, plans);
}

export function useHistory() {
  const query = useQuery({
    queryKey: queryKeys.history,
    queryFn: fetchHistory,
  });

  return {
    items: query.data ?? [],
    loading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error instanceof Error ? query.error.message : null,
    refresh: query.refetch,
  };
}

export function useInvalidateHistory() {
  const queryClient = useQueryClient();
  return useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.history });
  }, [queryClient]);
}
