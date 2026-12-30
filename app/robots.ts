import type { MetadataRoute } from 'next';
import { absolute } from '../lib/archive-seo';
export default function robots():MetadataRoute.Robots {
  return {rules:{userAgent:'*',allow:'/',disallow:['/adminvansh','/local-owner','/api/auth/','/api/session','/api/writings?manage=1']},sitemap:absolute('/sitemap.xml')};
}
