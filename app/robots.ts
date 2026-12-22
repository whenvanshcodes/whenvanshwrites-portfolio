import type {MetadataRoute} from 'next';import {site} from '../lib/public-seo';
export default function robots():MetadataRoute.Robots{return {rules:{userAgent:'*',allow:['/','/api/photo/'],disallow:['/adminvansh','/api/auth/','/api/session','/local-owner']},sitemap:site+'/sitemap.xml'};}
