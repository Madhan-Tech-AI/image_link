-- ============================================================
-- STEP 1: Create the storage bucket
-- Run this in Supabase SQL Editor
-- ============================================================

-- Create a public 'images' bucket in Supabase Storage
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'images',
  'images',
  true,                              -- public bucket (no auth needed to view images)
  10485760,                          -- 10 MB max file size
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
  SET public = true,
      file_size_limit = 10485760,
      allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

-- Allow anyone to upload into the images bucket (anon role)
DROP POLICY IF EXISTS "Allow public uploads" ON storage.objects;
CREATE POLICY "Allow public uploads"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'images');

-- Allow anyone to read/view images
DROP POLICY IF EXISTS "Allow public reads" ON storage.objects;
CREATE POLICY "Allow public reads"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'images');

-- Allow deletion by authenticated users only (optional)
DROP POLICY IF EXISTS "Allow authenticated deletes" ON storage.objects;
CREATE POLICY "Allow authenticated deletes"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'images');


-- ============================================================
-- STEP 2: Create the image_links table (your exact schema)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.image_links (
  id           uuid        NOT NULL,
  image_url    text        NOT NULL,
  redirect_url text        NOT NULL,
  created_at   timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT image_links_pkey PRIMARY KEY (id)
) TABLESPACE pg_default;

-- Enable Row Level Security
ALTER TABLE public.image_links ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read rows (needed for /r/{id} redirect lookup)
DROP POLICY IF EXISTS "Public read" ON public.image_links;
CREATE POLICY "Public read"
  ON public.image_links
  FOR SELECT
  USING (true);

-- Allow anon/service to insert rows (needed for /upload)
DROP POLICY IF EXISTS "Anon insert" ON public.image_links;
CREATE POLICY "Anon insert"
  ON public.image_links
  FOR INSERT
  WITH CHECK (true);
