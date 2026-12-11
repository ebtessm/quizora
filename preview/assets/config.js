/* كويزورا — الإعداد الوحيد المطلوب تعديله.
   نسخة سيرفر العمل: mode = 'iis'، ولا حاجة إلى supabaseUrl ولا supabaseAnonKey.
   الخيار أ (GitHub Pages + Supabase) في حزمة أخرى.

   apiBase: مسار ملفات ASP. يبدأ بشرطة مائلة واحدة عشان يكون من جذر الموقع،
   فصفحات المجموعات g1 … g5 تطلب /server/api.asp وليس /g1/server/api.asp.
   لو ركّبتي الموقع داخل مجلد فرعي (Application) مثل http://localhost/quizora/
   اكتب هنا '/quizora/server/' بدلا من '/server/'. */
window.QUIZORA_CONFIG = {
  mode: 'iis',
  supabaseUrl: '',
  supabaseAnonKey: '',
  apiBase: '/server/'
};
