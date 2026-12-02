# TablePe — Production App & Website Setup

## १. Supabase Database Setup (५ मिनिटे)
1. [Supabase](https://supabase.com) वर मोफत अकाउंट तयार करा आणि नवीन Project बनवा.
2. **SQL Editor** मध्ये जाऊन `supabase/schema.sql` मधील संपूर्ण कोड पेस्ट करून **Run** करा.
3. **Project Settings > API** मधून `Project URL` आणि `anon public key` कॉपी करा.

## २. Website & PWA Deploy (Vercel — मोफत)
1. हा फोल्डर GitHub वर अपलोड करा आणि [Vercel](https://vercel.com) वर Import करा.
2. **Environment Variables** मध्ये `.env.example` प्रमाणे:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_HQ_MASTER_CODE` (तुमचा गुप्त पासवर्ड)
   टाकून **Deploy** दाबा.

## ३. महत्त्वाच्या लिंक्स
- **Order Menu (ग्राहक):** `https://tumchisite.com/menu/<hotel-id>/Table%205`
- **Hotel Dashboard (मालक PWA):** `https://tumchisite.com/dashboard`
- **HQ Control (फक्त तुमच्यासाठी — कुठेही लिंक नाही):** `https://tumchisite.com/hq-control`
