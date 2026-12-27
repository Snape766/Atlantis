'use client';
import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
export default function SiteBranding() {
  useEffect(() => {
    let active = true;
    async function apply() {
      if (!supabase) return;
      const { data } = await supabase.from('site_settings').select('site_name,tagline,logo_url,favicon_url,primary_color,secondary_color').eq('id',true).maybeSingle();
      if (!active || !data) return;
      if (data.site_name) document.title = `${data.site_name} | ${data.tagline || 'Un mundo por descubrir'}`;
      if (data.favicon_url) {
        const icons = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]'));
        if (icons.length === 0) { const icon = document.createElement('link'); icon.rel = 'icon'; document.head.appendChild(icon); icons.push(icon); }
        const favicon = data.favicon_url.toLowerCase();
        const type = favicon.includes('.ico') ? 'image/x-icon' : favicon.includes('.webp') ? 'image/webp' : (favicon.includes('.jpg') || favicon.includes('.jpeg')) ? 'image/jpeg' : 'image/png';
        icons.forEach(icon => { icon.href = data.favicon_url!; icon.type = type; });
      }
      if (data.primary_color) { document.documentElement.style.setProperty('--blue', data.primary_color); document.documentElement.style.setProperty('--cyan', data.primary_color); document.documentElement.style.setProperty('--brand-primary', data.primary_color); }
      if (data.secondary_color) { document.documentElement.style.setProperty('--navy', data.secondary_color); document.documentElement.style.setProperty('--brand-secondary', data.secondary_color); }
    }
    void apply(); return () => { active = false; };
  }, []);
  return null;
}
