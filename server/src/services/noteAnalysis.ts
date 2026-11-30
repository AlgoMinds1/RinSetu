// Extension point for Phase 2 AI/FastAPI note analysis.
// Returns null in Phase 1; UI hides the AI suggestion slot behind VITE_ENABLE_AI_SUGGESTIONS.

export interface NoteAnalysisResult {
  reason: string | null;
  promiseDate: string | null;
  sentiment: 'positive' | 'neutral' | 'negative' | null;
}

export interface NoteAnalysisService {
  analyzeNote(noteText: string): Promise<NoteAnalysisResult | null>;
}

export class StubNoteAnalysisService implements NoteAnalysisService {
  async analyzeNote(_noteText: string): Promise<NoteAnalysisResult | null> {
    void _noteText;
    return null;
  }
}

export const noteAnalysisService: NoteAnalysisService = new StubNoteAnalysisService();
