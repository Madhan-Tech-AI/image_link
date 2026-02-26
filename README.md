# Smart Clickable Image Generator

A full-stack application: React + Vite frontend, Python FastAPI backend, Supabase storage & database.

---

## 🗄️ 1. Supabase Setup

### A. Create the Database Table

Go to your Supabase project → **SQL Editor** → run:

```sql
create table image_links (
  id uuid primary key,
  image_url text not null,
  redirect_url text not null,
  created_at timestamptz default now()
);

-- Enable Row Level Security
alter table image_links enable row level security;

-- Allow public reads (for redirects)
create policy "Public read"
  on image_links for select
  using (true);

-- Allow anon inserts
create policy "Anon insert"
  on image_links for insert
  with check (true);
```

### B. Create a Storage Bucket

1. Go to **Storage** → **New Bucket**
2. Name: `images`
3. Check **Public bucket** (so image URLs are accessible)
4. Click **Save**

---

## ⚙️ 2. Backend Setup (Python FastAPI)

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
pip install -r requirements.txt

# Copy env template and fill in your Supabase values
copy .env.example .env
```

Edit `backend/.env`:
```
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_KEY=your-anon-key-here
SUPABASE_BUCKET=images
```

Start the server:
```bash
uvicorn main:app --reload
# Runs at http://localhost:8000
# Swagger docs at http://localhost:8000/docs
```

---

## 🖥️ 3. Frontend Setup (React + Vite)

```bash
# From project root
npm install
npm run dev
# Runs at http://localhost:5173
```

The `.env` file is pre-configured to point to `http://localhost:8000`.

---

## 🔁 How It Works

1. User uploads image + enters redirect URL in the UI
2. Frontend POSTs to `POST /upload` → image saved to Supabase Storage, mapping saved to DB
3. User sees preview + generated redirect link: `http://localhost:8000/r/{uuid}`
4. User downloads `clickable-image.html`
5. Anyone who opens the HTML file and clicks the image → redirected to the target URL

---

## 📂 Project Structure

```
img_link/
├── backend/
│   ├── main.py           # FastAPI app
│   ├── requirements.txt
│   └── .env.example
├── src/
│   ├── components/
│   │   ├── UploadForm.jsx
│   │   ├── ResultPreview.jsx
│   │   └── DownloadButton.jsx
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── index.html
├── .env
└── vite.config.js
```
# image_link
