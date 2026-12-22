import { useMutation, useQueryClient } from '@tanstack/react-query';

import { generateTrainingPlan } from '../../../services/api/coachingApi';

export const trainingPlanQueryKey = (userId) => ['trainingPlan', userId];

// /api/v1/generate-plan triggers a real OpenAI call on every hit — it costs
// tokens and isn't idempotent, so this is modeled as a mutation (an explicit
// action the user takes) rather than a useQuery (which assumes a cheap,
// repeatable fetch it's free to refire on remount/refocus).
//
// On success the plan is written into the query cache under
// trainingPlanQueryKey(userId), so once a persisted GET /plans/:userId
// endpoint exists, other screens can read the same data with useQuery and
// get instant cached reads without re-generating anything.
export function useGenerateTrainingPlan(userId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: generateTrainingPlan,
    onSuccess: (plan) => {
      queryClient.setQueryData(trainingPlanQueryKey(userId), plan);
    },
  });
}
