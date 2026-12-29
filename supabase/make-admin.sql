-- بعد ما تسجل في الموقع بإيميلك، غيّر الإيميل هنا وشغّله مرة وحدة
insert into public.admins (user_id)
select id from auth.users where email = 'YOUR_EMAIL@example.com';
