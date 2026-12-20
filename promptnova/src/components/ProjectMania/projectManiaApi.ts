import { API_BASE_URL } from '@/data/providersConfig';

export interface ProjectManiaRequest {
  intent: string;
  variables: string[];
  template_type: 'general' | 'crewai' | 'autogen';
  prompt_length: 'low' | 'medium' | 'high';
  api_key?: string | null;
  password?: string | null;
  selected_model?: string;
  selected_model_name?: string | null;
  selected_groq_model?: string | null;
  cloudflare_account_id?: string | null;
}

export interface ProjectManiaResponse {
  final_template: string;
  metadata: Record<string, unknown>;
}

export const generateProjectManiaTemplate = async (
  payload: ProjectManiaRequest
): Promise<ProjectManiaResponse> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 300000); // 5 minutes

  try {
    const response = await fetch(`${API_BASE_URL}/project-mania/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ detail: `HTTP error! status: ${response.status}` }));
      throw new Error(errorData.detail || 'Failed to generate template.');
    }

    return response.json();

  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
};
