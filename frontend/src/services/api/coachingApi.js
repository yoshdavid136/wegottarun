import { API_BASE_URL } from '../../constants/config';

export async function generateTrainingPlan(requestPayload) {
  const response = await fetch(`${API_BASE_URL}/api/v1/generate-plan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestPayload),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    throw new Error(errorBody?.detail || `Failed to generate plan (${response.status})`);
  }

  return response.json();
}
