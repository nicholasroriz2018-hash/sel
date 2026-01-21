from http.server import BaseHTTPRequestHandler
import json
import asyncio
import os
from urllib.parse import urlparse, parse_qs
import aiohttp
from bs4 import BeautifulSoup
from supabase import create_client, Client
import google.generativeai as genai

# --- SCRAPER LOGIC COPIED & ADAPTED FROM ORIGINAL ---

async def fetch_html(session, url):
    HEADER = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
    }
    try:
        async with session.get(url, timeout=30, headers=HEADER) as resp:
            if resp.status == 200:
                return await resp.text()
    except Exception as e:
        print(f"[ERRO] Fetch: {e}")
    return None

def extract_images(soup, base_url):
    images = []
    for img in soup.find_all("img"):
        found_src = None
        for attr in ["data-origin-src", "data-src", "src"]:
            src = img.get(attr)
            if src:
                found_src = src
                break
        
        if not found_src: continue
        lower_src = found_src.lower()
        if any(x in lower_src for x in ['/small/', '/thumb/', 'icon', 'logo', 'loader']): continue
        if not ('.jpg' in lower_src or '.jpeg' in lower_src or '.png' in lower_src or '.webp' in lower_src): continue

        full_url = found_src if found_src.startswith('http') else f"{base_url.rstrip('/')}/{found_src.lstrip('/')}"
        if full_url not in images:
            images.append(full_url)
    return images

def estimate_freight(title):
    title_lower = title.lower()
    weight = 0.7 
    if any(x in title_lower for x in ['puffer', 'jacket', 'jaqueta']): weight = 1.6
    elif any(x in title_lower for x in ['moletom', 'hoodie']): weight = 1.1
    elif any(x in title_lower for x in ['boot', 'bota']): weight = 1.8
    elif any(x in title_lower for x in ['tênis', 'shoe', 'sneaker']): weight = 1.4
    elif any(x in title_lower for x in ['jeans', 'calça']): weight = 0.85
    elif any(x in title_lower for x in ['shorts', 'bermuda']): weight = 0.5
    elif any(x in title_lower for x in ['camiseta', 't-shirt']): weight = 0.4
    elif any(x in title_lower for x in ['bolsa', 'bag']): weight = 1.5
    elif any(x in title_lower for x in ['meia', 'sock']): weight = 0.2

    freight_cost = (weight * 28.0) + 5.0
    return f"US$ {freight_cost:.2f}", weight

def generate_ai_content(title, api_key):
    if not api_key:
        f_cost, f_weight = estimate_freight(title)
        return title, "Descrição indisponível (Sem Key).", f_cost, f_weight

    try:
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel('gemini-flash-latest')
        
        prompt = f"""
        Act as an E-commerce Expert.
        Input Title: "{title}"
        Rules:
        1. Clean Title (Max 60 chars). No "Yupoo" or Chinese.
        2. Description: Persuasive (2-3 sentences).
        3. Output JSON: {{"title": "...", "description": "..."}}
        """
        
        response = model.generate_content(prompt)
        text = response.text.strip().replace("```json", "").replace("```", "")
        data = json.loads(text)
        
        f_cost, f_weight = estimate_freight(data.get("title", title))
        return data.get("title", title), data.get("description", ""), f_cost, f_weight
    except Exception as e:
        print(f"AI Error: {e}")
        f_cost, f_weight = estimate_freight(title)
        return title, "Descrição indisponível (Erro IA).", f_cost, f_weight

# --- VERCEL SERVERLESS HANDLER ---

class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        content_length = int(self.headers['Content-Length'])
        post_data = self.rfile.read(content_length)
        body = json.loads(post_data.decode('utf-8'))

        url = body.get('url')
        user_id = body.get('userId') # Passed from frontend
        auth_token = self.headers.get('Authorization') # User's access token

        if not url:
            self.send_response(400)
            self.end_headers()
            self.wfile.write(json.dumps({'error': 'URL required'}).encode('utf-8'))
            return

        # Vercel Environment Variables
        supabase_url = os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
        anon_key = os.environ.get("NEXT_PUBLIC_SUPABASE_ANON_KEY")
        gemini_key = os.environ.get("GEMINI_API_KEY")

        if not supabase_url or not anon_key:
             self.send_response(500)
             self.end_headers()
             self.wfile.write(json.dumps({'error': 'Server Env Configuration Error'}).encode('utf-8'))
             return

        # Execute Logic
        try:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            result = loop.run_until_complete(self.run_scraper(url, user_id, auth_token, supabase_url, anon_key, gemini_key))
            
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps(result).encode('utf-8'))
        except Exception as e:
            self.send_response(500)
            self.end_headers()
            self.wfile.write(json.dumps({'error': str(e)}).encode('utf-8'))

    async def run_scraper(self, url, user_id, auth_token, sb_url, sb_key, gemini_key):
        supabase = create_client(sb_url, sb_key)
        
        # Impersonate user if token provided
        if auth_token:
            token = auth_token.replace('Bearer ', '')
            supabase.postgrest.auth(token)
        
        async with aiohttp.ClientSession() as session:
            html = await fetch_html(session, url)
            if not html: return {"status": "error", "message": "Failed to fetch URL"}

            soup = BeautifulSoup(html, "html.parser")
            
            # Extract basic info
            original_title = "Produto Novo"
            title_tag = soup.find('title')
            if title_tag: original_title = title_tag.get_text(strip=True)

            images = extract_images(soup, url)

            # AI Processing
            final_title, final_desc, freight, weight = generate_ai_content(original_title, gemini_key)

            # Database Insert
            # First, ensure supplier
            domain = urlparse(url).netloc
            
            # Simple Supplier Get/Create logic
            supplier_res = supabase.table('suppliers').select('id').eq('url', url).execute()
            supplier_id = None
            
            if supplier_res.data:
                supplier_id = supplier_res.data[0]['id']
            else:
                new_supp = supabase.table('suppliers').insert({
                    'user_id': user_id,
                    'name': domain,
                    'url': url
                }).execute()
                if new_supp.data: supplier_id = new_supp.data[0]['id']

            if not supplier_id: return {"status": "error", "message": "Failed to create supplier"}

            # Save Product
            product_data = {
                'supplier_id': supplier_id,
                'user_id': user_id,
                'name': final_title,
                'images': images,
                'ai_description': final_desc,
                'freight_cost': freight,
                'estimated_weight': weight
            }
            
            supabase.table('products').insert(product_data).execute()
            
            return {"status": "success", "title": final_title}
