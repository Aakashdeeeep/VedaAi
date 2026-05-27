const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.error || 'Request failed');
  return data.data as T;
}

export const api = {
  assignments: {
    list: () => request<any[]>('/api/assignments'),
    get: (id: string) => request<any>(`/api/assignments/${id}`),
    create: (formData: FormData) =>
      fetch(`${API_URL}/api/assignments`, { method: 'POST', body: formData })
        .then((r) => r.json())
        .then((d) => { if (!d.success) throw new Error(d.error); return d.data; }),
    delete: (id: string) => request<void>(`/api/assignments/${id}`, { method: 'DELETE' }),
    regenerate: (id: string) =>
      request<{ jobId: string }>(`/api/assignments/${id}/regenerate`, { method: 'POST' }),
  },
  papers: {
    get: (id: string) => request<any>(`/api/papers/${id}`),
    byAssignment: (assignmentId: string) => request<any>(`/api/papers/by-assignment/${assignmentId}`),
  },
  jobs: {
    get: (jobId: string) => request<any>(`/api/jobs/${jobId}`),
  },
};
