
CREATE TABLE public.rooms (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT 'Worksite',
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.rooms TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rooms TO authenticated;
GRANT ALL ON public.rooms TO service_role;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rooms are public readable" ON public.rooms FOR SELECT USING (true);
CREATE POLICY "anyone can create a room" ON public.rooms FOR INSERT WITH CHECK (true);

CREATE TABLE public.translation_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  source_lang TEXT NOT NULL,
  target_lang TEXT NOT NULL,
  transcript_snippet TEXT,
  translation_snippet TEXT,
  latency_ms INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.translation_logs TO anon;
GRANT SELECT, INSERT ON public.translation_logs TO authenticated;
GRANT ALL ON public.translation_logs TO service_role;
ALTER TABLE public.translation_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "logs readable by all" ON public.translation_logs FOR SELECT USING (true);

CREATE INDEX idx_translation_logs_room ON public.translation_logs(room_id, created_at DESC);
