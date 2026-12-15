export type Row = {
  id: string; firstName: string; lastName: string; title: string; seniority: string; department: string;
  city: string; state: string | null; country: string; email: string | null; emailStatus: string; phone: string | null; phoneStatus: string;
  prospectScore: number; recommendationScore: number; quality: string; source: string; intentLevel: string; signals: string[];
  linkedinUrl: string | null; savedStage: string | null; createdAt: string;
  company: { id: string; name: string; domain: string | null; industry: string; employees: number; revenue: number; quality: string };
};
export type Selection = { mode: "ids"; ids: Set<string> } | { mode: "all"; excluded: Set<string> };
