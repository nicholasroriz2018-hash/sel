#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Simplified Yupoo scraper for Supabase integration
- Extracts product info without downloading images
- Uploads directly to Supabase in real-time
"""

import asyncio
import aiohttp
import json
import sys
import os
import time
from urllib.parse import urlparse, urljoin
from bs4 import BeautifulSoup
from typing import List, Dict, Optional, Any
from supabase import create_client, Client

# Handle Python 3.14 / Library incompatibility
try:
    import google.generativeai as genai
    HAS_GENAI = True
except ImportError:
    HAS_GENAI = False
except MemoryError:
    # Python 3.14 Alpha specific memory error on import
    print("[AVISO] Erro de Memória ao importar google.generativeai (Possível incompatibilidade Python 3.14). IA desativada.")
    HAS_GENAI = False
except Exception as e:
    print(f"[AVISO] Falha ao importar google.generativeai: {e}")
    HAS_GENAI = False

# Configure UTF-8 encoding for Windows
if sys.platform == 'win32':
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')


def log(msg):
    """Log to file and stdout"""
    try:
        with open("scraper.log", "a", encoding="utf-8") as f:
            f.write(f"{msg}\n")
    except:
        pass
    print(msg, flush=True)

# Load environment variables
try:
    from dotenv import load_dotenv
    # Load from .env.local in the parent directory (project root)
    env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.env.local')
    load_dotenv(env_path)
    log(f"[INFO] Carregando .env.local de: {env_path}")
    
    key = os.getenv("GEMINI_API_KEY")
    if key:
        log(f"[INFO] GEMINI_API_KEY encontrada: {key[:5]}...{key[-5:]}")
    else:
        log("[AVISO] GEMINI_API_KEY não encontrada no env!")

except ImportError:
    log("[AVISO] python-dotenv não instalado. As variáveis de ambiente devem ser configuradas manualmente.")

REQUEST_TIMEOUT = aiohttp.ClientTimeout(total=30)
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
}

async def fetch_html(session: aiohttp.ClientSession, url: str) -> Optional[str]:
    """Fetch HTML content"""
    try:
        async with session.get(url, timeout=REQUEST_TIMEOUT, headers=HEADERS) as resp:
            if resp.status == 200:
                return await resp.text()
    except Exception as e:
        log(f"[ERRO] Falha ao acessar {url}: {e}")
    return None

def extract_images(soup: BeautifulSoup, base_url: str) -> List[str]:
    """Extract image URLs, filtering out low quality ones"""
    images = []
    for img in soup.find_all("img"):
        found_src = None
        for attr in ["data-origin-src", "data-src", "src"]:
            src = img.get(attr)
            if src:
                found_src = src
                break
        
        if not found_src:
            continue
            
        # Filter low quality / icons / specific yupoo limitations
        lower_src = found_src.lower()
        if any(x in lower_src for x in ['/small/', '/thumb/', '/square/', '50x50', '60x60', 'cp_icon', 'icon', 'logo', 'loader', 'play.png']):
            continue
            
        if not ('.jpg' in lower_src or '.jpeg' in lower_src or '.png' in lower_src or '.webp' in lower_src):
            continue

        full_url = urljoin(base_url, found_src)
        if full_url not in images:
            images.append(full_url)
    return images

def extract_product_title(soup: BeautifulSoup) -> str:
    """Extract product title"""
    selectors = ['.showalbumheader__gallerytitle', 'h1', 'h2.title', '.title']
    for selector in selectors:
        element = soup.select_one(selector)
        if element:
            return element.get_text(strip=True)
    title_tag = soup.find('title')
    if title_tag:
        return title_tag.get_text(strip=True)
    return "Produto sem título"

def extract_album_links(soup: BeautifulSoup, base_url: str) -> List[str]:
    """Extract album links from category page"""
    links = []
    for a in soup.find_all('a', href=True):
        href = a['href']
        if '/albums/' in href or '/album/' in href:
            full_url = urljoin(base_url, href)
            if full_url not in links:
                links.append(full_url)
    return list(set(links))

class YupooSupabaseScraper:
    def __init__(self, url: str, user_id: str, supabase_url: str, supabase_key: str):
        self.url = url
        self.user_id = user_id
        self.supabase: Client = create_client(supabase_url, supabase_key)
        self.supplier_id = None
        self.session: Optional[aiohttp.ClientSession] = None
        self.language = "pt-br" # Default language
        
        # Stats tracking
        self.processed_count = 0
        self.ai_success = 0
        self.ai_failure = 0

    async def get_or_create_supplier(self, url: str, name: str):
        """Create or get supplier record"""
        data = None
        try:
            # print(f"[DEBUG] Buscando fornecedor: {name}...")
            
            response = self.supabase.table('suppliers').select('id').eq('url', url).eq('user_id', self.user_id).execute()
            if response.data:
                return response.data[0]['id']
            
            data = {'user_id': self.user_id, 'name': name, 'url': url}
            response = self.supabase.table('suppliers').insert(data).execute()
            if response.data:
                return response.data[0]['id']
        except Exception as e:
            log(f"[ERRO CRÍTICO] Falha ao criar fornecedor. Erro: {e}")
            if data:
                log(f"Tentou inserir: {data}")
            if hasattr(e, 'code'):
                print(f"Código erro: {e.code}, Detalhes: {e.details if hasattr(e, 'details') else 'N/A'}")
        return None

    def estimate_freight(self, title: str):
        """Estimate freight cost based on CSSBuy rates (Safe Margins)"""
        title_lower = title.lower()
        weight = 0.7 # Default safe weight

        # Precise Weight Estimation (with safety margin)
        if any(x in title_lower for x in ['puffer', 'jacket', 'jaqueta', 'casaco', 'coat', 'parka']):
            weight = 1.6 # Heavy jackets
        elif any(x in title_lower for x in ['moletom', 'hoodie', 'sweatshirt', 'fleece']):
            weight = 1.1 # Thick hoodies
        elif any(x in title_lower for x in ['boot', 'bota', 'high', 'jordan 4', 'jordan 1', 'dunk high']):
            weight = 1.8 # Heavy shoes/boots with box
        elif any(x in title_lower for x in ['tênis', 'shoe', 'sneaker', 'dunk', 'low', 'yeezy']):
            weight = 1.4 # Standard sneakers with box
        elif any(x in title_lower for x in ['jeans', 'calça', 'pants', 'trousers', 'denim']):
            weight = 0.85 # Heavy denim/pants
        elif any(x in title_lower for x in ['shorts', 'bermuda', 'swim']):
            weight = 0.5
        elif any(x in title_lower for x in ['camiseta', 't-shirt', 'shirt', 'tee', 'top']):
            weight = 0.4 # Premium heavy cotton tee
        elif any(x in title_lower for x in ['bolsa', 'bag', 'backpack', 'mochila']):
            weight = 1.5 # Bags vary, safe average
        elif any(x in title_lower for x in ['meia', 'sock', 'underwear', 'cueca']):
            weight = 0.2

        # Pricing Logic (CSSBuy / Global Shipping)
        # Base Rate: ~$28/kg (Safe estimate for fast lines to BR/Global)
        # Service Fee: ~$5 flat per item (Handling, photos, warehousing)
        freight_rate_per_kg = 28.0 
        service_fee = 5.0
        
        freight_cost = (weight * freight_rate_per_kg) + service_fee
        freight_cost_str = f"US$ {freight_cost:.2f}"
            
        return freight_cost_str, weight

    def clean_title(self, text: str) -> str:
        """Fallback cleanup for titles when AI fails"""
        try:
            import re
            # Remove chinese characters (Range 4E00-9FFF is common CJK)
            text = re.sub(r'[\u4e00-\u9fff]+', ' ', text)
            # Remove common yupoo terms
            text = re.sub(r'(?i)(yupoo|album|categories|collection)', '', text)
            # Clean up extra spaces
            text = ' '.join(text.split())
            if len(text) < 3: return "Produto sem título"
            return text
        except:
            return text

    def generate_ai_content(self, title: str, language: str = "pt-br"):
        """Generate optimized title/desc using Gemini with Safety Retry."""
        if not HAS_GENAI:
            return self.clean_title(title), "Descrição indisponível (Biblioteca IA não carregada).", *self.estimate_freight(self.clean_title(title))

        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            return self.clean_title(title), "Descrição indisponível (Sem Key).", *self.estimate_freight(self.clean_title(title))

        try:
            genai.configure(api_key=api_key)
            # Using 'gemini-flash-latest' which is verified as available in this environment
            model_name = 'gemini-flash-latest' 
            model = genai.GenerativeModel(model_name)
            
             # Safety Settings - Try to unblock everything
            safety_settings = [
                {"category": "HARM_CATEGORY_HARASSMENT", "threshold": "BLOCK_NONE"},
                {"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_NONE"},
                {"category": "HARM_CATEGORY_SEXUALLY_EXPLICIT", "threshold": "BLOCK_NONE"},
                {"category": "HARM_CATEGORY_DANGEROUS_CONTENT", "threshold": "BLOCK_NONE"},
            ]
            
            # Primary Prompt (Brand Aware)
            prompt = f"""
            Act as an E-commerce Expert.
            Task: Rename and describe this fashion item for a Global Store.
            Input Title: "{title}"
            Target Language: {language}

            Rules:
            1. Title: Clean, professional, SEO-friendly (Max 60 chars). Remove "Yupoo", codes, or Chinese chars.
            2. Description: Persuasive, highlighting material/comfort. (2-3 sentences).
            3. Output JSON: {{"title": "...", "description": "..."}}
            """

            # Safe Prompt (Fallback for Safety Blocks)
            safe_prompt = f"""
            Act as a Fashion Assistant.
            Task: Describe this item generically for a catalog.
            Input Title: "{title}"
            Target Language: {language}
            
            Rules:
            1. IGNORE BRAND NAMES. Focus ONLY on the type of item (e.g. "Cotton T-Shirt", "Leather Boots").
            2. Title: High Quality [Item Type] [Color/Style] (No Brands).
            3. Description: Describe the material and fit.
            4. Output JSON: {{"title": "...", "description": "..."}}
            """

            retries = 3
            
            for attempt in range(retries):
                try:
                    # First attempt: Normal Prompt
                    # Retry attempts: Safe Prompt if previous failed due to safety
                    current_prompt = prompt if attempt == 0 else safe_prompt
                    
                    response = model.generate_content(
                        current_prompt, 
                        safety_settings=safety_settings
                    )
                    
                    if not response.text:
                        raise ValueError("Empty response")

                    cleaned_text = response.text.strip()
                    if cleaned_text.startswith("```json"):
                        cleaned_text = cleaned_text.replace("```json", "").replace("```", "")
                    
                    data = json.loads(cleaned_text)
                    
                    # Success
                    if attempt > 0:
                        log(f"[AVISO] Item salvo usando prompt de segurança (Safety Bypass).")
                    
                    f_cost, f_weight = self.estimate_freight(data.get("title", title))
                    
                    # Log success (minimal)
                    if data.get("title") != title:
                        self.ai_success += 1
                    
                    return data.get("title", title), data.get("description", ""), f_cost, f_weight

                except Exception as e:
                    error_str = str(e).lower()
                    is_safety = "finish_reason" in error_str or "safety" in error_str
                    is_429 = "429" in error_str or "resourceexhausted" in error_str or "quota" in error_str
                    
                    # Intelligent Backoff
                    if is_429:
                        wait_time = 65 # Wait > 60s for quota reset
                        log(f"[AVISO] Cota da IA excedida (429). Aguardando {wait_time}s...")
                    else:
                        wait_time = (attempt + 1) * 2
                    
                    if is_safety and attempt < retries - 1:
                        log(f"[AVISO] Bloqueio de Segurança. Tentando prompt sanitizado em {wait_time}s...")
                    elif attempt < retries - 1:
                        if not is_429: # Already logged 429 above
                            log(f"[AVISO] Erro IA ({'Cota Excedida' if is_429 else type(e).__name__}). Tentando novamente em {wait_time}s...")
                    else:
                        self.ai_failure += 1
                        # Final failure log
                        log(f"[DIAGNOSTICO] Falha Final na IA: {e}")
                        
                    time.sleep(wait_time)

        except Exception as e:
            log(f"[ERRO IA] Falha Geral: {e}")
            self.ai_failure += 1

        # Fallback
        clean_fallback = self.clean_title(title)
        f_cost_fallback, f_weight_fallback = self.estimate_freight(clean_fallback)
        return clean_fallback, "Descrição indisponível (IA falhou).", f_cost_fallback, f_weight_fallback

    async def save_product(self, title: str, images: List[str]):
        """Save product to Supabase"""
        if not self.supplier_id:
            print("[ERRO] Tentativa de salvar produto sem supplier_id")
            return
        
        # Generate AI Content
        ai_title, ai_description, freight_cost, estimated_weight = self.generate_ai_content(title, self.language)

        try:
            data = {
                'supplier_id': self.supplier_id,
                'user_id': self.user_id,
                'name': ai_title, # Save optimized title
                'images': images,
                'ai_description': ai_description,
                'freight_cost': freight_cost,
                'estimated_weight': estimated_weight
            }
            self.supabase.table('products').insert(data).execute()
            log(f"[OK] Produto salvo: {ai_title[:50]}")
        except Exception as e:
            log(f"[ERRO CRÍTICO] Falha ao salvar produto: {e}")
            if hasattr(e, 'code'):
                print(f"Código erro: {e.code}, Detalhes: {e.details if hasattr(e, 'details') else 'N/A'}")
        
        # Global basic rate limit (Optimized speed: 2s)
        time.sleep(2)

    async def process_album(self, album_url: str):
        """Process a single album"""
        html = await fetch_html(self.session, album_url)
        if not html:
            return
        
        soup = BeautifulSoup(html, "html.parser")
        title = extract_product_title(soup)
        images = extract_images(soup, album_url)
        
        await self.save_product(title, images)
        self.processed_count += 1

    async def run(self):
        """Main execution"""
        async with aiohttp.ClientSession() as self.session:
            # Fetch main page
            html = await fetch_html(self.session, self.url)
            if not html:
                log("[ERRO] Não foi possível acessar a URL")
                return
            
            soup = BeautifulSoup(html, "html.parser")
            
            # Create supplier
            title = extract_product_title(soup)
            domain = urlparse(self.url).netloc.split('.')[0]
            supplier_name = title if title != "Produto sem título" else domain
            self.supplier_id = await self.get_or_create_supplier(self.url, supplier_name)
            
            if not self.supplier_id:
                print("[ERRO] Não foi possível criar fornecedor (ID nulo)")
                return
            
            print(f"[OK] Fornecedor criado: {supplier_name}")
            
            # Check if it's a category page
            album_links = extract_album_links(soup, self.url)
            
            if album_links:
                log(f"[INFO] Encontrados {len(album_links)} álbuns")
                for album_url in album_links:
                    await self.process_album(album_url)
            else:
                # Process as single product
                images = extract_images(soup, self.url)
                await self.save_product(title, images)
            
            print("[CONCLUÍDO] Scraping finalizado!", flush=True)
            log(f"\n[RELATÓRIO FINAL]")
            log(f"Processados: {self.processed_count}")
            log(f"Sucesso IA:  {self.ai_success}")
            log(f"Falha IA:    {self.ai_failure}")
            log(f"---------------------------------------------------\n")

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Uso: python scraper.py <url> <user_id> [lang] [supabase_url] [anon_key] [user_token]")
        sys.exit(1)
    
    url = sys.argv[1].strip().strip('"').strip("'")
    user_id = sys.argv[2].strip().strip('"').strip("'")
    
    # Optional Language Argument
    language = "pt-br"
    if len(sys.argv) >= 4:
        arg_3 = sys.argv[3].strip().strip('"').strip("'")
        if len(arg_3) < 10: # Simple heuristic check if it's a language code not a url
            language = arg_3
    
    if not url or len(url) < 5:
        print("\n[ERRO] URL inválida ou não fornecida!")
        print("Por favor, cole o link corretamente no script.")
        log("[ERRO] URL vazia detectada.")
        sys.exit(1)
    
    supabase_url = None
    anon_key = None

    # Fallback checking/Hardcoded overrides priority
    if len(sys.argv) >= 6:
        # If user passed explicit supabase args
        supabase_url = sys.argv[4].strip().strip('"').strip("'")
        anon_key = sys.argv[5].strip().strip('"').strip("'")
    else:
        # Fallback to env vars
        supabase_url = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
        
        service_role = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        anon = os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")
        
        # PRIORIDADE PARA SERVICE ROLE (ADMIN)
        if service_role:
            anon_key = service_role
        else:
            anon_key = anon
        
        if not supabase_url or not anon_key:
            print("[ERRO] Credenciais Supabase não encontradas (Args ou .env).")
            sys.exit(1)
    
    user_token = None
    if len(sys.argv) > 6:
        user_token = sys.argv[6].strip().strip('"').strip("'")
    
    # Initialize
    scraper = YupooSupabaseScraper(url, user_id, supabase_url, anon_key)
    scraper.language = language
    log(f"[INFO] Idioma selecionado: {language}")
    
    if user_token:
        print(f"[INFO] Autenticando scraper com TOKEN DE USUÁRIO...", flush=True)
        scraper.supabase.postgrest.auth(user_token)
        
    asyncio.run(scraper.run())